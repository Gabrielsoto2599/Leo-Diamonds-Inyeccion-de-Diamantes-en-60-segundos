#!/bin/sh

# Detener el script si ocurre un error intermedio
set -e

echo "Verificando conexión con la base de datos PostgreSQL..."
# Usa el nombre del servicio 'db' definido en tu docker-compose
while ! nc -z db 5432; do
  echo "PostgreSQL aún no responde. Esperando 1 segundo..."
  sleep 1
done

echo "¡PostgreSQL está listo! Aplicando migraciones del ORM..."
python mi_proyecto_backend/manage.py migrate --noinput

echo "Iniciando el servidor de desarrollo de Django..."
exec "$@"
