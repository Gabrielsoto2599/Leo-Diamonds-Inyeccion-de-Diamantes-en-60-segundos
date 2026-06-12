#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys

def main():
    """Run administrative tasks."""
    # Detectamos la ruta exacta del backend para evitar fallos de entorno
    ruta_actual = os.path.dirname(os.path.abspath(__file__))
    
    # Inyectamos la raíz en el path para que 'conseguir' sea visible globalmente
    if ruta_actual not in sys.path:
        sys.path.insert(0, ruta_actual)

    # CORRECCIÓN AQUÍ: Quitamos 'mi_proyecto_backend.' porque settings.py está en la misma raíz
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)

if __name__ == '__main__':
    main()
