# urls.py - Rutas Oficiales y Seguras de la API de Leo Diamonds
from django.contrib import admin
from django.urls import path
# CORRECCIÓN: Importamos las vistas desde la aplicación real del negocio
from conseguir import views

urlpatterns = [
    # Consola de Administración Centralizada de Django
    path('admin/', admin.site.urls),

    # --- NUEVOS ENDPOINTS PARA EL CUADRO 2 (LOGIN Y REGISTRO) ---
    # Atiende la petición de registro del formulario Gamer
    path('api/gamers/registrar/', views.registrar_gamer, name='registrar_gamer'),
    
    # Atiende la validación por correo electrónico para iniciar sesión
    path('api/gamers/login/', views.login_gamer, name='login_gamer'),

    # --- RUTAS ORIGINALES DE LA PLATAFORMA ---
    # Ruta que consulta y registra automáticamente los IDs en SQLite (Cuadro 3)
    path('api/validar-jugador/', views.validar_jugador, name='validar_jugador'),
    
    # ¡NUEVA RUTA FINANCIERA INTEGRADA! Alimenta el catálogo dinámico de la sección 3
    path('api/obtener-precios-finales/', views.obtener_precios_finales, name='obtener_precios_finales'),
    
    # Ruta blindada que procesa la orden de compra aplicando la comisión en el servidor
    path('api/crear-pedido/', views.crear_pedido, name='crear_pedido'),
]
