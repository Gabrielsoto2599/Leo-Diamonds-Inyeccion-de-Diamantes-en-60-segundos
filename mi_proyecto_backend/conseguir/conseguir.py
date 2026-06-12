# ==========================================================================
# CONSEGUIR / VIEWS.PY - PARTE 1: IMPORTACIONES Y MATRIZ FINANCIERA
# ==========================================================================
import json
import os
import requests
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_exempt
from .models import Jugador, PedidoDiamantes
from .utils import generar_factura_pdf

# Diccionario maestro de precios (Costo bruto del proveedor de diamantes)
PRECIOS_SERVIDOR = {
    'd1': {'diamonds': 100, 'base_cost': 2.30},
    'd2': {'diamonds': 200, 'base_cost': 3.84},
    'd3': {'diamonds': 310, 'base_cost': 5.38},
    'd4': {'diamonds': 520, 'base_cost': 7.68},
    'd5': {'diamonds': 1060, 'base_cost': 13.84},
    'd6': {'diamonds': 2190, 'base_cost': 24.60},
    'd7': {'diamonds': 5900, 'base_cost': 57.68},
    'p1': {'diamonds': 0, 'base_cost': 3.84},  # Pases/Suscripciones
    'p2': {'diamonds': 0, 'base_cost': 6.15},
    'p3': {'diamonds': 0, 'base_cost': 14.60},
    'p4': {'diamonds': 0, 'base_cost': 6.15},
    'p5': {'diamonds': 0, 'base_cost': 13.07},
}

# ==========================================================================
# CONSEGUIR / VIEWS.PY - PARTE 2: GESTIÓN DE ACCESO Y VALIDACIÓN DE JUGADOR
# ==========================================================================

@csrf_exempt
def registrar_gamer(request):
    """ Atiende la petición de registro del formulario Gamer vinculando el ID """
    if request.method != 'POST':
        return JsonResponse({'error': 'Método no permitido'}, status=405)
        
    try:
        data = json.loads(request.body)
        player_id = data.get('player_id')
        nombre_cuenta = data.get('nombre_cuenta')
        email = data.get('email')
        
        if not player_id or not nombre_cuenta or not email:
            return JsonResponse({'error': 'Todos los campos son obligatorios.'}, status=400)
            
        if Jugador.objects.filter(id_jugador=player_id).exists():
            return JsonResponse({'error': 'El ID de jugador ya está registrado.'}, status=400)
            
        if Jugador.objects.filter(correo=email).exists():
            return JsonResponse({'error': 'Este correo electrónico ya está en uso.'}, status=400)
            
        jugador = Jugador.objects.create(
            id_jugador=player_id,
            nombre_usuario=nombre_cuenta,
            correo=email
        )
        
        return JsonResponse({
            'mensaje': 'Gamer registrado exitosamente en el ORM',
            'player_id': jugador.id_jugador,
            'nombre_cuenta': jugador.nombre_usuario
        }, status=201, json_dumps_params={'ensure_ascii': False})
        
    except Exception as e:
        print(f"Error en registrar_gamer: {str(e)}")
        return JsonResponse({'error': 'Error interno al registrar el usuario.'}, status=500)


@csrf_exempt
def login_gamer(request):
    """ Autentica al jugador mediante verificación por correo electrónico """
    if request.method != 'POST':
        return JsonResponse({'error': 'Método no permitido'}, status=405)
        
    try:
        data = json.loads(request.body)
        email = data.get('email')
        
        jugador = Jugador.objects.get(correo=email)
        
        return JsonResponse({
            'mensaje': 'Login exitoso',
            'player_id': jugador.id_jugador,
            'nombre_cuenta': jugador.nombre_usuario
        }, status=200, json_dumps_params={'ensure_ascii': False})
        
    except Jugador.DoesNotExist:
        return JsonResponse({'error': 'El correo electrónico no está registrado.'}, status=404)
    except Exception as e:
        print(f"Error en login_gamer: {str(e)}")
        return JsonResponse({'error': 'Error interno en la autenticación.'}, status=500)


@ensure_csrf_cookie
def validar_jugador(request):
    """ Consulta el ORM de Django y retorna los datos reales del jugador """
    id_jugador = request.GET.get('id_jugador')
    if not id_jugador or len(id_jugador) < 6:
        return JsonResponse({'error': 'ID de jugador inválido.'}, status=400)
    
    try:
        jugador = Jugador.objects.get(id_jugador=id_jugador)
        return JsonResponse({
            'player_id': jugador.id_jugador,
            'nombre_cuenta': jugador.nombre_usuario
        }, status=200, json_dumps_params={'ensure_ascii': False})
        
    except Jugador.DoesNotExist:
        return JsonResponse({
            'error': 'El ID ingresado no está registrado. Por favor, crea una cuenta para asociarlo.'
        }, status=404)

# ==========================================================================
# CONSEGUIR / VIEWS.PY - PARTE 3: MOTORES TRANSACCIONALES Y ALERTAS TELEGRAM
# ==========================================================================

def obtener_precios_finales(request):
    """ Calcula la matriz de pasarelas al vuelo asegurando $1.00 neto de ganancia """
    tasa_bcv = float(os.getenv("TASA_BCV_FALLBACK", 577.55))
    precios_calculados = {}
    
    for prod_id, datos in PRECIOS_SERVIDOR.items():
        base_cost = datos['base_cost']
        monto_objetivo = base_cost + 1.00 # Costo + Ganancia fija garantizada
        
        # Aplicación estricta de ecuaciones financieras inversas (Comisiones Año 2026)
        precio_paypal = (monto_objetivo + 0.30) / 0.946
        precio_binance = monto_objetivo / 0.995
        precio_pagomovil = monto_objetivo # USD base local (el frontend multiplica por la tasa)
        
        precios_calculados[prod_id] = {
            'pm': round(precio_pagomovil, 2),
            'pp': round(precio_paypal, 2),
            'binance': round(precio_binance, 2)
        }
        
    return JsonResponse({
        'status': 'success',
        'tasa_bcv': tasa_bcv,
        'precios': precios_calculados
    }, json_dumps_params={'ensure_ascii': False})


@csrf_exempt
def crear_pedido(request):
    """ Registra el pedido en PostgreSQL, genera la factura y la envía al grupo """
    if request.method != 'POST':
        return JsonResponse({'error': 'Método no permitido'}, status=405)
        
    try:
        data = json.loads(request.body)
        producto_id = data.get('producto_id')
        canal_pago = data.get('canal_pago')
        referencia_pago = data.get('referencia_pago')
        id_jugador_raw = data.get('id_jugador')
        
        if not all([producto_id, canal_pago, referencia_pago, id_jugador_raw]):
            return JsonResponse({'error': 'Faltan parámetros obligatorios en el formulario.'}, status=400)
            
        if producto_id not in PRECIOS_SERVIDOR:
            return JsonResponse({'error': 'El paquete seleccionado no existe.'}, status=400)
            
        datos_producto = PRECIOS_SERVIDOR[producto_id]
        jugador = Jugador.objects.get(id_jugador=id_jugador_raw)
        
        # Sincronizamos las llaves de pasarela abreviadas provenientes del frontend
        canal_limpio = 'pagomovil' if canal_pago in ['pm', 'pagomovil'] else ('paypal' if canal_pago in ['pp', 'paypal'] else 'binance')
        
        base_cost = datos_producto['base_cost']
        monto_objetivo = base_cost + 1.00
        
        if canal_limpio == 'paypal':
            precio_calculado_usd = (monto_objetivo + 0.30) / 0.946
        elif canal_limpio == 'binance':
            precio_calculado_usd = monto_objetivo / 0.995
        else:
            precio_calculado_usd = monto_objetivo
            
        # Almacenamiento directo mediante el ORM de Django
        pedido = PedidoDiamantes.objects.create(
            jugador=jugador,
            cantidad_diamantes=datos_producto['diamonds'],
            canal_pago=canal_limpio,
            referencia_pago=referencia_pago,
            precio_base=base_cost,
            precio_total=round(precio_calculado_usd, 2),
            estado='PENDIENTE'
        )
        
        # --- TUBERÍA DE COMPILACIÓN PDF Y DESPACHO DE NOTIFICACIONES ---
        try:
            ruta_pdf = generar_factura_pdf(pedido)
            
            token_tg = os.getenv("TELEGRAM_BOT_TOKEN")
            chat_id_grupo = os.getenv("TELEGRAM_CHAT_ID_GRUPO")
            
            if token_tg and chat_id_grupo and os.path.exists(ruta_pdf):
                url_telegram = f"https://telegram.org{token_tg}/sendDocument"
                
                if pedido.canal_pago == 'pagomovil':
                    tasa_bcv = float(os.getenv("TASA_BCV_FALLBACK", 577.55))
                    monto_visual = f"{round(pedido.precio_total * tasa_bcv, 2)} Bs."
                elif pedido.canal_pago == 'binance':
                    monto_visual = f"{pedido.precio_total} USDT"
                else:
                    monto_visual = f"${pedido.precio_total} USD"

                caption_mensaje = (
                    f"🚨 *NUEVO REPORTE DE PAGO RECEPCIONADO* 🚨\n\n"
                    f"📦 *Orden ID:* #{pedido.id}\n"
                    f"🎮 *ID de Garena:* `{jugador.id_jugador}` (`{jugador.nombre_usuario}`)\n"
                    f"💳 *Pasarela:* {pedido.canal_pago.upper()}\n"
                    f"🔢 *Referencia / Hash:* `{pedido.referencia_pago}`\n"
                    f"💰 *Monto a Verificar:* `{monto_visual}`\n\n"
                    f"📌 _Por favor, valide los fondos en su banco antes de autorizar la inyección de diamantes._"
                )
                
                payload = {
                    'chat_id': chat_id_grupo,
                    'caption': caption_mensaje,
                    'parse_mode': 'Markdown'
                }
                
                with open(ruta_pdf, 'rb') as doc_factura:
                    files = {'document': (os.path.basename(ruta_pdf), doc_factura, 'application/pdf')}
                    response_tg = requests.post(url_telegram, data=payload, files=files, timeout=12)
                    
                    if response_tg.ok:
                        print(f"Factura del Pedido #{pedido.id} enviada con éxito al grupo de Telegram.")
                    else:
                        print(f"⚠️ Telegram rechazó la notificación: {response_tg.text}")
                        
        except Exception as api_error:
            print(f"Alerta: Error controlado en el módulo de notificaciones: {str(api_error)}")
        
        # --- PREPARACIÓN DE LA RESPUESTA PARA LA INTERFAZ SPA ---
        tasa_bcv = float(os.getenv("TASA_BCV_FALLBACK", 577.55))
        monto_final_string = f"{round(pedido.precio_total * tasa_bcv, 2)}" if pedido.canal_pago == 'pagomovil' else f"{pedido.precio_total}"
        moneda = "Bs." if pedido.canal_pago == 'pagomovil' else ("USDT" if pedido.canal_pago == 'binance' else "USD")
        
        return JsonResponse({
            'status': 'success',
            'pedido_id': pedido.id,
            'precio_total': monto_final_string,
            'moneda': moneda,
            'mensaje': 'Pedido registrado de forma segura y enviado a verificación.'
        }, status=201, json_dumps_params={'ensure_ascii': False})
        
    except Jugador.DoesNotExist:
        return JsonResponse({'error': 'El jugador ingresado no se encuentra registrado.'}, status=404)
    except KeyError as key_err:
        return JsonResponse({'error': f'Falta el parámetro requerido: {str(key_err)}'}, status=400)
    except Exception as e:
        print(f"Error crítico en crear_pedido backend: {str(e)}")
        return JsonResponse({'error': 'Error interno de servidor al procesar tu solicitud.'}, status=500)
