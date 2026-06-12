from django.db import models
from decimal import Decimal
# Importamos tu motor financiero real desde el archivo del mismo nivel
from .utils_finanzas import calcular_precio_checkout

class Jugador(models.Model):
    id_jugador = models.CharField(max_length=30, unique=True, verbose_name="ID de Free Fire")
    nombre_usuario = models.CharField(max_length=150, blank=True, null=True, verbose_name="Alias de Garena")
    correo = models.EmailField(unique=True, null=True, blank=True, verbose_name="Correo Electrónico")
    fecha_registro = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Jugador"
        verbose_name_plural = "1. Registro de Jugadores"

    def __str__(self):
        return f"{self.id_jugador} - {self.nombre_usuario or 'Gamer Nuevo'}"


class PedidoDiamantes(models.Model):
    ESTADOS_PAGO = [
        ('PENDIENTE', 'Pendiente de Verificación'),
        ('PAGADO', 'Pagado / Por Despachar'),
        ('COMPLETADO', 'Despachado Exitosamente'),
        ('RECHAZADO', 'Transacción Rechazada'),
    ]

    CANALES_PAGO = [
        ('pagomovil', 'Pago Móvil'),
        ('paypal', 'PayPal Express'),
        ('binance', 'Binance Pay'),
    ]

    jugador = models.ForeignKey(Jugador, on_delete=models.CASCADE, related_name='pedidos')
    cantidad_diamantes = models.IntegerField(verbose_name="Cantidad de Diamantes")
    
    # CORRECCIÓN: Los 'choices' deben coincidir exactamente con los nombres en utils_finanzas.py ('paypal', 'binance', 'pagomovil')
    canal_pago = models.CharField(max_length=20, choices=CANALES_PAGO, default='pagomovil')
    referencia_pago = models.CharField(max_length=100, verbose_name="Referencia / Hash / Correo")
    
    # Control Financiero Blindado del Negocio
    precio_base = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Precio Distribuidor ($)")
    precio_total = models.DecimalField(max_digits=10, decimal_places=2, editable=False, verbose_name="Precio Final a Cobrar")
    ganancia_comision = models.DecimalField(max_digits=10, decimal_places=2, editable=False, default=Decimal('1.00'), verbose_name="Tu Comisión Neta ($)")
    
    # Campo opcional por si la transacción es en Bolívares (Pago Móvil)
    precio_ves = models.DecimalField(max_digits=12, decimal_places=2, editable=False, null=True, blank=True, verbose_name="Precio Final en VES")
    
    estado = models.CharField(max_length=20, choices=ESTADOS_PAGO, default='PENDIENTE')
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Pedido de Diamantes"
        verbose_name_plural = "2. Consola de Pedidos e Inyecciones"

    def save(self, *args, **kwargs):
        """
        Calcula dinámicamente el precio total cobrado al cliente usando la fórmula 
        inmutable de utils_finanzas.py, asegurando el $1.00 neto de ganancia.
        """
        # Simulamos una tasa BCV referencial fija si no viene de la vista (puedes actualizarla dinámicamente luego)
        tasa_bcv_actual = "36.50" 
        
        # Invocamos la función matemática inmutable
        monto_calculado = calcular_precio_checkout(
            costo_base_str=str(self.precio_base),
            canal_pago=self.canal_pago,
            tasa_bcv_str=tasa_bcv_actual
        )
        
        if self.canal_pago == 'pagomovil':
            # Si es Pago Móvil, el retorno de tu función ya viene convertido a Bolívares (VES)
            self.precio_ves = monto_calculado
            # Guardamos el equivalente aproximado en USD en el precio total para métricas del dashboard
            self.precio_total = (self.precio_base + Decimal('1.00'))
        else:
            # Si es PayPal o Binance, el precio total guardado es en USD con comisiones absorbidas
            self.precio_total = monto_calculado
            self.precio_ves = None
            
        # Forzamos tu comisión neta invariable a la base de datos
        self.ganancia_comision = Decimal('1.00')
        
        super().save(*args, **kwargs)

    def __str__(self):
        monto_str = f"{self.precio_ves} VES" if self.canal_pago == 'pagomovil' else f"${self.precio_total} USD"
        return f"Orden #{self.id} - ID FF: {self.jugador.id_jugador} [{monto_str}]"