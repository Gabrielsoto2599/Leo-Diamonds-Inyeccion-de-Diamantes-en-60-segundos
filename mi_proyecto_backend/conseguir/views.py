import requests
from decimal import Decimal
import json
import os
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie  # IMPORTACIÓN DE SEGURIDAD ESTRICTA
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
# SISTEMA DE NOTIFICACIONES CORPORATIVAS Y DESPACHO DE COMPROBANTES (API)
# ==========================================================================

def enviar_despacho_whatsapp(pedido, ruta_pdf):
    """ Envía la factura PDF a la clienta de forma directa mediante WhatsApp Cloud API """
    try:
        token = os.getenv("WHATSAPP_ACCESS_TOKEN")
        phone_id = os.getenv("WHATSAPP_PHONE_NUMBER_ID")
        
        # Extraemos de forma dinámica el número telefónico registrado en tu modelo Jugador
        # (Si en tu modelo el campo se llama celular o telefono, modifícalo aquí)
        telefono_cliente = pedido.jugador.correo  
        
        if not token or not phone_id:
            print("[ALERTA WHATSAPP] Credenciales ausentes o nulas en tu archivo .env")
            return False

        # El PDF debe estar accesible desde un enlace (Ajustar a tu dominio real en producción)
        url_pdf_publica = f"http://127.0.0.1:8000/media/facturas/pedido_{pedido.id}.pdf"
        
        url_api = f"https://graph.facebook.com/v17.0{phone_id}/messages"
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        
        # Estructura JSON estándar exigida por la API de Meta para documentos
        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": telefono_cliente,
            "type": "document",
            "document": {
                "link": url_pdf_publica,
                "filename": f"Factura_LeoDiamonds_#{pedido.id}.pdf",
                "caption": f"¡Hola! Tu recarga de {pedido.cantidad_diamantes} diamantes ha sido completada con éxito. Adjuntamos tu comprobante oficial."
            }
        }
        
        res = requests.post(url_api, json=payload, headers=headers)
        print(f"[BACKEND DJANGO] Respuesta de WhatsApp Cloud: {res.status_code}")
        return res.status_code in [200, 201]
        
    except Exception as e:
        print(f"[ERROR CRÍTICO WHATSAPP] Fallo en la comunicación con Meta: {str(e)}")
        return False


def enviar_despacho_telegram(pedido, ruta_pdf):
    """ Despacha una copia física del PDF y notificación de cobro al Canal de Telegram de la empresa """
    try:
        bot_token = os.getenv("TELEGRAM_BOT_TOKEN")
        chat_id = os.getenv("TELEGRAM_CHANNEL_CHAT_ID")
        
        if not bot_token or not chat_id:
            print("[ALERTA TELEGRAM] Credenciales ausentes o nulas en tu archivo .env")
            return False
            
        url_api = f"https://api.telegram.org/bot{bot_token}/sendDocument"
        
        # Formateo visual estético con Markdown nativo para Telegram
        caption_texto = (
            f"⚡ *NUEVA INYECCIÓN COMPLETADA*\n\n"
            f"• *Orden:* #{pedido.id}\n"
            f"• *ID Garena:* `{pedido.jugador.id_jugador}`\n"
            f"• *Paquete:* {pedido.cantidad_diamantes} Diamantes\n"
            f"• *Pasarela:* {pedido.canal_pago.upper()}\n"
            f"• *Monto Cobrado:* {pedido.precio_total} USD"
        )
        
        # Apertura de lectura segura en disco y empaquetado binario
        with open(ruta_pdf, 'rb') as documento:
            files = {'document': documento}
            data = {
                'chat_id': chat_id,
                'caption': caption_texto,
                'parse_mode': 'Markdown'
            }
            res = requests.post(url_api, data=data, files=files)
            print(f"[BACKEND DJANGO] Respuesta de Telegram Bot: {res.status_code}")
            return res.status_code == 200
            
    except Exception as e:
        print(f"[ERROR CRÍTICO TELEGRAM] Fallo al subir el archivo al bot: {str(e)}")
        return False
    
# ==========================================================================
# MOTOR FINANCIERO: ENDPOINT DE CATÁLOGO DINÁMICO CON COBRO REVERTIDO
# ==========================================================================
@ensure_csrf_cookie  # Asegura la inyección del token desde la carga inicial del catálogo
def obtener_precios_finales(request):
    """ Calcula la matriz de pasarelas al vuelo asegurando $1.00 neto de ganancia """
    tasa_bcv = float(os.getenv("TASA_BCV_FALLBACK", 577.55))
    precios_calculados = {}
    
    for prod_id, datos in PRECIOS_SERVIDOR.items():
        base_cost = datos['base_cost']
        monto_objetivo = base_cost + 1.00  # Lo que necesitamos recibir neto
        
        # Aplicación estricta de ecuaciones financieras inversas (Comisiones Año 2026)
        precio_paypal = (monto_objetivo + 0.30) / 0.946
        precio_binance = monto_objetivo / 0.995
        precio_pagomovil = monto_objetivo  # USD base local sin pasarela de pasaje
        
        precios_calculados[prod_id] = {
            'pm': round(precio_pagomovil, 2),
            'pp': round(precio_paypal, 2),
            'binance': round(precio_binance, 2)
        }
        
    return JsonResponse({
        'tasa_bcv': tasa_bcv,
        'precios': precios_calculados
    }, json_dumps_params={'ensure_ascii': False})


def registrar_gamer(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Método no permitido'}, status=405)
        
    try:
        data = json.loads(request.body)
        player_id = data.get('player_id')
        nombre_cuenta = data.get('nombre_cuenta')
        email = data.get('email')
        
        if not player_id or not nombre_cuenta or not email:
            return JsonResponse({'error': 'Todos los campos son obligatorios'}, status=400)
            
        if Jugador.objects.filter(id_jugador=player_id).exists():
            return JsonResponse({'error': 'El ID de jugador ya está registrado'}, status=400)
            
        if Jugador.objects.filter(correo=email).exists():
            return JsonResponse({'error': 'Este correo electrónico ya está en uso'}, status=400)
            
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
        return JsonResponse({'error': 'Error interno al registrar el usuario'}, status=500)


def login_gamer(request):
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
        return JsonResponse({'error': 'El correo electrónico no está registrado'}, status=404)
    except Exception as e:
        print(f"Error en login_gamer: {str(e)}")
        return JsonResponse({'error': 'Error interno en el login'}, status=500)


@ensure_csrf_cookie  # Mantiene actualizada la cookie durante la fase de verificación del Paso 1
def validar_jugador(request):
    """ Retorna los datos reales del jugador respetando fuentes Unicode """
    id_jugador = request.GET.get('id_jugador')
    if not id_jugador or len(id_jugador) < 6:
        return JsonResponse({'error': 'ID de jugador inválido'}, status=400)
    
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


# PROTECCIÓN ACTIVA: Este endpoint verificará estrictamente las firmas CSRF entrantes
def crear_pedido(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Método no permitido'}, status=405)
        
    try:
        data = json.loads(request.body)
        producto_id = data.get('producto_id')
        canal_pago = data.get('canal_pago') 
        
        if producto_id not in PRECIOS_SERVIDOR:
            return JsonResponse({'error': 'El paquete seleccionado no existe'}, status=400)
            
        datos_producto = PRECIOS_SERVIDOR[producto_id]
        jugador = Jugador.objects.get(id_jugador=data['id_jugador'])
        
        canal_limpio = 'pagomovil' if canal_pago in ['pm', 'pagomovil'] else ('paypal' if canal_pago in ['pp', 'paypal'] else 'binance')
        
        # Convertimos el costo base del diccionario a Decimal para operaciones seguras
        base_cost = Decimal(str(datos_producto['base_cost']))
        monto_objetivo = base_cost + Decimal('1.00')  # Usamos strings dentro de Decimal para evitar imprecisiones
        
        # ==========================================================================
        # CONTROL REVERTIDO CON MATEMÁTICA DECIMAL BLINDADA
        # ==========================================================================
        if canal_limpio == 'paypal':
            precio_calculado_usd = (monto_objetivo + Decimal('0.30')) / Decimal('0.946')
        elif canal_limpio == 'binance':
            precio_calculado_usd = monto_objetivo / Decimal('0.995')
        else:
            precio_calculado_usd = monto_objetivo
            
        pedido = PedidoDiamantes.objects.create(
            jugador=jugador,
            cantidad_diamantes=datos_producto['diamonds'],
            canal_pago=canal_limpio,
            referencia_pago=data.get('referencia_pago', ''),
            precio_base=base_cost,
            precio_total=round(precio_calculado_usd, 2), 
            estado='PENDIENTE'
        )
        
        try:
            ruta_pdf = generar_factura_pdf(pedido)
            print(f"Factura generada con éxito en: {ruta_pdf}")
        except Exception as pdf_error:
            print(f"Alerta: Error al compilar el PDF físico: {str(pdf_error)}")
        
               # ==========================================================================
        # INTEGRACIÓN: DISPARO AUTOMÁTICO DE MENSAJERÍA EN SEGUNDO PLANO (BLINDADO)
        # ==========================================================================
        if ruta_pdf and os.path.exists(ruta_pdf):
            
            # Aislamiento para WhatsApp: Evita errores 500 si Meta rebota la petición
            try:
                enviar_despacho_whatsapp(pedido, ruta_pdf)
            except Exception as wa_error:
                print(f"[ALERTA MENSAJERÍA] Error controlado en WhatsApp Cloud API: {str(wa_error)}")
            
            # Aislamiento para Telegram: Evita errores 500 si el canal está desconectado
            try:
                enviar_despacho_telegram(pedido, ruta_pdf)
            except Exception as tg_error:
                print(f"[ALERTA MENSAJERÍA] Error controlado en Telegram Bot API: {str(tg_error)}")

        # Formateo final de la respuesta monetaria (Tu lógica exacta sin alteraciones)
        if pedido.canal_pago == 'pagomovil':
            tasa_bcv = Decimal(os.getenv("TASA_BCV_FALLBACK", "577.55"))
            monto_final_string = str(round(pedido.precio_total * tasa_bcv, 2))
            moneda = "Bs."
        else:
            monto_final_string = str(pedido.precio_total)
            moneda = "USD" if pedido.canal_pago == 'paypal' else "USDT"
        
        return JsonResponse({
            'mensaje': 'Pedido registrado de forma segura',
            'pedido_id': pedido.id,
            'precio_total': monto_final_string,
            'moneda': moneda
        }, status=201)
        
    except Jugador.DoesNotExist:
        return JsonResponse({'error': 'Jugador no validado previamente'}, status=404)
    except Exception as e:
        print(f"Error crítico en backend: {str(e)}")
        return JsonResponse({'error': 'Error interno en el servidor al procesar el pedido.'}, status=500)
