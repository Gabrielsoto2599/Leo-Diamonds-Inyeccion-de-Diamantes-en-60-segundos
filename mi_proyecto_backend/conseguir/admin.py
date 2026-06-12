from django.contrib import admin
from .models import Jugador, PedidoDiamantes  

@admin.register(Jugador)
class JugadorAdmin(admin.ModelAdmin):
    # Ya confirmamos que posees 'fecha_registro' y 'correo', así que las activamos juntas con total seguridad
    list_display = ('id_jugador', 'nombre_usuario', 'correo', 'fecha_registro') 
    search_fields = ('id_jugador', 'nombre_usuario', 'correo')

@admin.register(PedidoDiamantes)
class PedidoDiamantesAdmin(admin.ModelAdmin):
    list_display = ('id', 'jugador', 'cantidad_diamantes', 'canal_pago', 'precio_total', 'estado', 'fecha_creacion')
    list_filter = ('estado', 'canal_pago')
    search_fields = ('jugador__id_jugador', 'referencia_pago')
    
    # Acciones rápidas automatizadas para optimizar la gestión de Rosmary
    actions = ['marcar_como_completado']

    @admin.action(description='Marcar pedidos seleccionados como DESPACHADOS EXITOSAMENTE')
    def marcar_como_completado(self, request, queryset):
        # CORRECCIÓN: Sincronizado exactamente con el string 'COMPLETADO' de tu models.py
        queryset.update(estado='COMPLETADO') 
