from django.apps import AppConfig

# Actualizamos el nombre de la clase al estándar de tu app
class ConseguirConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'conseguir'  # <-- CORRECCIÓN: Ahora coincide con el nombre de la nueva carpeta
    verbose_name = "Plataforma Central Leo Diamonds" # Mantiene tu título personalizado en el panel admin
