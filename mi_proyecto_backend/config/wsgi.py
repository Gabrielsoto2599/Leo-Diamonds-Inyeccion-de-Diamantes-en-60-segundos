import os
import sys
from pathlib import Path
from django.core.wsgi import get_wsgi_application

BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

application = get_wsgi_application()
app = application

# Crea automáticamente las tablas en /tmp/db.sqlite3 al iniciar en Vercel
if os.environ.get('VERCEL') == '1':
    from django.core.management import call_command
    try:
        call_command('migrate', interactive=False)
    except Exception as e:
        print(f"Aviso de migración en Vercel: {e}")

