# urls.py - Rutas Oficiales y Seguras de la API y SPA de Leo Diamonds
from pathlib import Path
from django.contrib import admin
from django.urls import path, re_path
from django.http import FileResponse, Http404
from conseguir import views

# Apunta a la raíz de 'Proyecto-Diamantes' donde viven index.html y app.js
ROOT_DIR = Path(__file__).resolve().parent.parent.parent

def servir_inicio(request):
    index_path = ROOT_DIR / 'index.html'
    if index_path.exists():
        return FileResponse(open(index_path, 'rb'), content_type='text/html; charset=utf-8')
    raise Http404("index.html no encontrado")

def servir_archivo_raiz(request, filename):
    file_path = ROOT_DIR / filename
    if file_path.is_file():
        return FileResponse(open(file_path, 'rb'))
    raise Http404(f"{filename} no encontrado")

urlpatterns = [
    # Página principal de la tienda Leo Diamonds
    path('', servir_inicio, name='inicio'),

    # Consola de Administración Centralizada de Django
    path('admin/', admin.site.urls),

    # --- ENDPOINTS DE AUTENTICACIÓN GAMER ---
    path('api/gamers/registrar/', views.registrar_gamer, name='registrar_gamer'),
    path('api/gamers/login/', views.login_gamer, name='login_gamer'),

    # --- RUTAS DE NEGOCIO Y PAGOS ---
    path('api/validar-jugador/', views.validar_jugador, name='validar_jugador'),
    path('api/obtener-precios-finales/', views.obtener_precios_finales, name='obtener_precios_finales'),
    path('api/crear-pedido/', views.crear_pedido, name='crear_pedido'),

    # Sirve app.js, estilos e imágenes que estén en la raíz junto a index.html
    re_path(r'^(?P<filename>[^/]+\.(js|css|png|jpg|jpeg|svg|ico|webp))$', servir_archivo_raiz),
]
