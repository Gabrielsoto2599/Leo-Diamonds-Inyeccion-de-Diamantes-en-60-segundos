FROM python:3.12.10-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
# 👈 ESTA LÍNEA ES LA CLAVE: Le dice a Python que busque dentro de tu subcarpeta
ENV PYTHONPATH=/app/mi_proyecto_backend

WORKDIR /app

RUN apt-get update && apt-get install -y \
    gcc \
    libpq-dev \
    netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

COPY . .

RUN chmod +x entrypoint.sh

ENTRYPOINT ["/app/entrypoint.sh"]

# Ejecuta el servidor llamando directamente al archivo manage.py
CMD ["python", "mi_proyecto_backend/manage.py", "runserver", "0.0.0.0:8000"]
