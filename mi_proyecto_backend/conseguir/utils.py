# ==========================================================================
# UTILS.PY - PARTE 1: GENERADOR DE COMPROBANTES PDF FISICOS (REPORTLAB)
# ==========================================================================
import os
import requests
from django.conf import settings
from django.utils import timezone  # Manejo seguro de fechas con zona horaria
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generar_factura_pdf(pedido):
    """
    Toma un objeto 'PedidoDiamantes' del modelo, genera un PDF profesional 
    con el desglose multimoneda y lo guarda en la carpeta MEDIA del servidor.
    """
    pedido_id = pedido.id if pedido.id else "TEMP"
    
    # Definir la ruta de guardado seguro en el servidor
    pdf_dir = os.path.join(settings.MEDIA_ROOT, 'facturas')
    os.makedirs(pdf_dir, exist_ok=True)
        
    nombre_archivo = f"factura_LEO_{pedido_id}.pdf"
    ruta_completa = os.path.join(pdf_dir, nombre_archivo)
    
    # Configurar el documento básico
    doc = SimpleDocTemplate(
        ruta_completa, 
        pagesize=letter, 
        rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40
    )
    story = []
    
    # Estilos de Tipografía Futurista / Corporativa
    styles = getSampleStyleSheet()
    
    style_titulo = ParagraphStyle(
        'TituloGamer',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#8b5cf6'), # Morado neón
        spaceAfter=15,
        fontName='Helvetica-Bold'
    )
    
    style_normal = ParagraphStyle(
        'TextoNormal',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#94a3b8'), # Slate
        spaceAfter=6
    )
    
    style_bold = ParagraphStyle(
        'TextoNegrita',
        parent=style_normal,
        fontName='Helvetica-Bold',
        textColor=colors.white
    )

    # Manejo Seguro de la Fecha local del Servidor
    fecha_pedido = pedido.fecha_creacion if hasattr(pedido, 'fecha_creacion') else timezone.now()
    fecha_local = timezone.localtime(fecha_pedido)
    fecha_formateada = fecha_local.strftime('%d/%m/%Y %H:%M')

    # Encabezado del PDF
    story.append(Paragraph("LEO DIAMONDS - COMPROBANTE DE RECARGA", style_titulo))
    story.append(Paragraph(f"<b>Orden N°:</b> #{pedido_id}", style_normal))
    story.append(Paragraph(f"<b>Fecha de Emisión:</b> {fecha_formateada}", style_normal))
    story.append(Paragraph(f"<b>ID de Jugador Garena Free Fire:</b> {pedido.jugador.id_jugador}", style_normal))
    
    try:
        canal_pago = pedido.get_canal_pago_display()
    except AttributeError:
        canal_pago = pedido.canal_pago
        
    story.append(Paragraph(f"<b>Canal de Pago Utilizado:</b> {canal_pago.upper()}", style_normal))
    story.append(Spacer(1, 15))
    
    # ADICIÓN MULTIMONEDA: Sincronizamos los montos con la moneda real del pago
    if pedido.canal_pago == 'pagomovil':
        tasa_bcv = float(os.getenv("TASA_BCV_FALLBACK", 577.55))
        monto_base = f"{round(pedido.precio_base * tasa_bcv, 2)} Bs."
        monto_comision = f"{round((pedido.precio_total - pedido.precio_base) * tasa_bcv, 2)} Bs."
        monto_total = f"{round(pedido.precio_total * tasa_bcv, 2)} Bs."
    elif pedido.canal_pago == 'binance':
        monto_base = f"{pedido.precio_base} USDT"
        monto_comision = f"{round(pedido.precio_total - pedido.precio_base, 2)} USDT"
        monto_total = f"{pedido.precio_total} USDT"
    else:
        monto_base = f"${pedido.precio_base} USD"
        monto_comision = f"${round(pedido.precio_total - pedido.precio_base, 2)} USD"
        monto_total = f"${pedido.precio_total} USD"
    
    data_tabla = [
        [Paragraph('<b>Concepto / Item</b>', style_bold), Paragraph('<b>Monto Neto</b>', style_bold)],
        [Paragraph(f"Inyección de {pedido.cantidad_diamantes} Diamantes FF", style_normal), Paragraph(monto_base, style_normal)],
        [Paragraph("Gastos Operativos de Plataforma / Comisión", style_normal), Paragraph(monto_comision, style_normal)],
        [Paragraph("<b>TOTAL PROCESADO (IVA INC)</b>", style_bold), Paragraph(f"<b>{monto_total}</b>", style_bold)]
    ]
    
    tabla = Table(data_tabla, colWidths=[350, 150])
    tabla.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#090e24')), # cyberCard
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('BOTTOMPADDING', (0,0), (-1,0), 8),
        ('BACKGROUND', (0,1), (-1,-1), colors.HexColor('#040612')), # cyberDark
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#1e293b')),
        ('TOPPADDING', (0,3), (-1,3), 10),
        ('LINEABOVE', (0,3), (-1,3), 1.5, colors.HexColor('#10b981')), # accentEmerald
    ]))
    
    story.append(tabla)
    story.append(Spacer(1, 20))
    story.append(Paragraph("<i>Este documento es un comprobante automático de distribución independiente de pines de Garena. Gracias por confiar en Leo Diamonds.</i>", style_normal))
    
    try:
        doc.build(story)
    except Exception as build_error:
        print(f"Error crítico construyendo el PDF con ReportLab: {str(build_error)}")
        raise build_error
    
    return ruta_completa

# ==========================================================================
# UTILS.PY - PARTE 2: SISTEMAS DE NOTIFICACIONES ADICIONALES (APIs COMPLEMENTARIAS)
# ==========================================================================

def notificar_telegram(mensaje):
    """ 
    Envía una alerta de texto inmediata al chat personal de Rosmary 
    como canal de respaldo administrativo.
    """
    token = os.getenv('TELEGRAM_BOT_TOKEN')
    chat_id = os.getenv('TELEGRAM_CHAT_ID_ROSMARY')  # Tu variable de respaldo personal
    
    if not token or not chat_id:
        return False
        
    url = f"https://telegram.org{token}/sendMessage"
    payload = {
        'chat_id': chat_id,
        'text': mensaje,
        'parse_mode': 'Markdown'
    }
    try:
        response = requests.post(url, json=payload, timeout=6)
        return response.ok
    except Exception as e:
        print(f"Error de conexión con la API de Telegram (Mensaje de texto): {str(e)}")
        return False


def notificar_whatsapp(mensaje):
    """ 
    Envía un payload de texto estructurado a la API de WhatsApp Business Cloud
    resguardando el envío y compatibilidad de caracteres Unicode.
    """
    token = os.getenv('WHATSAPP_TOKEN')
    phone_id = os.getenv('WHATSAPP_PHONE_NUMBER_ID')
    to_phone = os.getenv('WHATSAPP_DESTINO_ROSMARY')
    
    if not token or not phone_id or not to_phone:
        return False
        
    # Limpiamos el número de teléfono eliminando espacios y caracteres no numéricos
    to_phone_clean = "".join(filter(str.isdigit, to_phone))
    
    # URL oficial obligatoria de la API de Meta Graph
    url = f"https://facebook.com{phone_id}/messages"
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    # Si usas mensajes de texto libres (requiere ventana de 24h activa), la estructura es:
    payload = {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to_phone_clean,
        "type": "text",
        "text": {
            "preview_url": False,
            "body": mensaje
        }
    }
    
    try:
        # Se despacha vía POST JSON para soportar tildes, emojis o nicks complejos de Free Fire
        response = requests.post(url, json=payload, headers=headers, timeout=6)
        if not response.ok:
            print(f"⚠️ WhatsApp Cloud API rechazó la alerta: {response.text}")
        return response.ok
    except Exception as e:
        print(f"Error de red intentando conectar con el Gateway de WhatsApp: {str(e)}")
        return False
