<img width="1439" height="779" alt="Leo Diamonds parte 2" src="https://github.com/user-attachments/assets/19e62234-331a-4265-ab2e-036f3895af97" />


# ⚡ Leo Diamonds - Consola de Inyección Automatizada de Diamantes

Plataforma web de alto rendimiento optimizada para la distribución, facturación y despacho automatizado de consumibles y pases de batalla para Garena Free Fire. El sistema integra un motor financiero inteligente de cobro revertido y un ecosistema de notificaciones multimedia de origen cruzado.

## 🚀 Características Clave

* **Motor Financiero de Cobro Revertido:** Ecuaciones inversas automatizadas en tiempo real que calculan comisiones de pasarelas (PayPal, Binance Pay, Pago Móvil) garantizando una ganancia neta exacta de $1.00 USD por transacción.
* **Consola UI Futurista:** Interfaz reactiva adaptada a la estética gamer/cyberpunk con sistema de validación asíncrona de IDs de jugador en base de datos PostgreSQL/SQLite.
* **Ecosistema de Notificaciones:** Despacho automatizado mediante subfunciones asíncronas hacia canales corporativos integrando las APIs de WhatsApp Business (Meta) y bots de Telegram.
* **Motor Gráfico de Comprobantes:** Compilación física y estructuración multimoneda de facturas en formato PDF directamente en el servidor utilizando ReportLab.
* **Mecanismo de Contingencia SPA:** Integración nativa de `html2pdf.js` en el cliente para la descarga instantánea de comprobantes desde el DOM y redirección asistida a Soporte Express.

## 🛠️ Stack Tecnológico

* **Frontend:** HTML5, CSS3 (Tailwind CSS), JavaScript Avanzado (Fetch API, Estado Global Asíncrono).
* **Backend:** Python, Django Framework, Django REST Framework, CORS Headers.
* **Base de Datos:** PostgreSQL / SQLite3 (ORM de Django).
* **Librerías Clave:** ReportLab (Generación de PDF), Requests (Conector de APIs externas), html2pdf.js (Bypass en el cliente).

## ⚙️ Arquitectura del Sistema (Flujo del Core)

1. **Catálogo & Tasas:** El frontend absorbe de forma segura la matriz de precios calculada dinámicamente por el servidor aplicando los decoradores de protección CSRF (`@ensure_csrf_cookie`).
2. **Validación Gamer:** El Paso 1 verifica el ID en el ORM y fuerza al navegador a almacenar las credenciales de sesión compartidas (`credentials: 'include'`).
3. **Checkout Blindado:** Al rellenar los datos de pago, el script mitiga ataques de suplantación inyectando la cabecera `X-CSRFToken` recuperada del DOM/Cookie en una petición `POST`.
4. **Despacho Automático:** Django registra el pedido con estado `PENDIENTE`, compila la factura física y ejecuta hilos independientes con aislamiento `try/except` para las alertas multimedia.

## 📦 Instalación y Configuración Local

1. Clonar el repositorio:
   ```bash
   git clone https://github.com
   ```
2. Crear y activar el entorno virtual de Python:
   ```bash
   python -m venv venv
   # En Windows (Powershell):
   .\venv\Scripts\Activate.ps1
   ```
3. Instalar las dependencias de producción:
   ```bash
   pip install django django-cors-headers requests reportlab djangorestframework
   ```
4. Configurar las variables del entorno en un archivo `.env`:
   ```env
   DJANGO_DEBUG=True
   TASA_BCV_FALLBACK=57.55
   WHATSAPP_ACCESS_TOKEN=tu_token_de_meta
   WHATSAPP_PHONE_NUMBER_ID=tu_id_de_telefono
   TELEGRAM_BOT_TOKEN=tu_token_de_botfather
   TELEGRAM_CHANNEL_CHAT_ID=tu_chat_id_de_canal
   ```
5. Realizar migraciones y levantar el contenedor/servidor local:
   ```bash
   python manage.py migrate
   python manage.py runserver
   ```

---
_Desarrollado como solución tecnológica final de alta fidelidad para la automatización e infraestructura digital de Leo Diamonds._

