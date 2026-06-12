# utils_finanzas.py
from decimal import Decimal, ROUND_HALF_UP

def calcular_precio_checkout(costo_base_str, canal_pago, tasa_bcv_str="1.00"):
    """
    Calcula el precio final que pagará el cliente, asegurando $1.00 neto de ganancia.
    Retorna el monto formateado a 2 decimales en tipo Decimal.
    """
    # Convertimos todo a Decimal para precisión bancaria inmutable
    costo_base = Decimal(str(costo_base_str))
    ganancia_neta = Decimal("1.00")
    monto_objetivo = costo_base + ganancia_neta
    
    if canal_pago == 'paypal' or canal_pago == 'pp':
        tarifa_fija = Decimal("0.30")
        porcentaje = Decimal("0.054") # 5.4% comisión de PayPal
        precio_usd = (monto_objetivo + tarifa_fija) / (Decimal("1.00") - porcentaje)
        return precio_usd.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        
    elif canal_pago == 'binance':
        porcentaje = Decimal("0.01") # 1.0% comisión de Binance Pay
        precio_usd = monto_objetivo / (Decimal("1.00") - porcentaje)
        return precio_usd.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        
    elif canal_pago == 'pagomovil' or canal_pago == 'pm':
        porcentaje = Decimal("0.005") # 0.5% comisión bancaria aproximada
        tasa_bcv = Decimal(str(tasa_bcv_str))
        
        precio_usd = monto_objetivo / (Decimal("1.00") - porcentaje)
        precio_ves = precio_usd * tasa_bcv
        
        # Retornamos el precio final en Bolívares listo para mostrar en el Pago Móvil
        return precio_ves.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        
    else:
        # Canal por defecto o sin comisiones de pasarela
        return monto_objetivo.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
