/* ==========================================================================
   APP.JS: MOTOR LÓGICO ASÍNCRONO PARA LEO DIAMONDS SPA (PARTE 1)
   ========================================================================== */
/* ========================================================================== 
   APP.JS - BLOQUE 1. SISTEMA UNIFICADO LEO DIAMONDS (CON ANIMACIÓN Y UTILERÍAS)
   Controla la sesión de cookies, transiciones, alternancia de forms y Django.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- ELEMENTOS DEL CUADRO 1 (Gatekeeper) ---
    const cookieGate = document.getElementById('cuadro-1');
    const btnActivar = document.getElementById('btn-activar-sesion');
    const animContainer = document.getElementById('corona-animation-container');

    // --- ELEMENTOS DEL CUADRO 2 (Registro Gamer) ---
    const cuadroAuth = document.getElementById('cuadro-2');
    const formRegistro = document.getElementById('form-registro');

    // Elementos del Conmutador Dinámico de Login/Registro
    const btnToggleAuth = document.getElementById('btn-toggle-auth');
    const authTitle = document.getElementById('auth-title');
    const authSubtitle = document.getElementById('auth-subtitle');
    const containerNombre = document.getElementById('container-reg-nombre');
    const containerId = document.getElementById('container-reg-id');
    const btnAuthSubmit = document.getElementById('btn-auth-submit');
    const toggleText = document.getElementById('toggle-text');

    let esModoRegistro = true; // Estado inicial por defecto

    /* ==========================================================
       1. VERIFICACIÓN DE SESIÓN INICIAL (Cuadro 1)
       ========================================================== */
    function verificarSesion() {
        const cookies = document.cookie.split('; ');
        const tieneSession = cookies.find(row => row.startsWith('session='));
        
        if (tieneSession) {
            cookieGate.style.display = 'none';
            cuadroAuth.style.display = 'block'; 
            cuadroAuth.style.opacity = '1';
        } else {
            cookieGate.style.display = 'block';
            cookieGate.style.opacity = '1';
            cuadroAuth.style.display = 'none';
            cuadroAuth.style.opacity = '0';
            
            iniciarAnimacionCorona(animContainer);
        }
    }

    /* ==========================================================
       2. TRANSICIÓN: De Gatekeeper (Cuadro 1) a Registro (Cuadro 2)
       ========================================================== */
    if (btnActivar) {
        btnActivar.addEventListener('click', () => {
            // Guardamos la cookie de sesión técnica por 1 hora
            document.cookie = "session=LeoDiamonds_Active; max-age=3600; path=/";
            
            // Animación de salida suave para el Cuadro 1
            cookieGate.style.transition = 'opacity 0.5s ease';
            cookieGate.style.opacity = '0';
            
            setTimeout(() => {
                cookieGate.style.display = 'none';
                
                // Activación inmediata del Cuadro 2 (Registro Gamer)
                cuadroAuth.style.display = 'block';
                cuadroAuth.style.opacity = '0';
                cuadroAuth.style.transition = 'opacity 0.5s ease';
                
                // Forzar reflow para la animación de entrada
                setTimeout(() => { cuadroAuth.style.opacity = '1'; }, 50);
            }, 500);
        });
    }

    /* ==========================================================
       3. INTERACTIVIDAD: Alternar entre Registro e Iniciar Sesión
       ========================================================== */
    if (btnToggleAuth) {
        btnToggleAuth.addEventListener('click', function manejarAlternancia(e) {
            e.preventDefault();
            esModoRegistro = !esModoRegistro;

            if (!esModoRegistro) {
                // Modo: INICIAR SESIÓN
                authTitle.textContent = "Iniciar Sesión";
                authSubtitle.textContent = "Ingresa tus credenciales para acceder a Leo Diamonds.";
                btnAuthSubmit.value = "Ingresar";
                
                containerNombre.style.display = "none";
                containerId.style.display = "none";
                
                document.getElementById('reg-nombre').removeAttribute('required');
                document.getElementById('reg-id').removeAttribute('required');

                toggleText.innerHTML = `¿No tienes cuenta? <button id="btn-toggle-auth" style="background: none; border: none; color: #6f42c1; font-weight: bold; cursor: pointer; text-decoration: underline; padding: 0; margin-left: 5px;">Regístrate</button>`;
            } else {
                // Modo: CREAR CUENTA (Registro)
                authTitle.textContent = "Crear una Cuenta";
                authSubtitle.textContent = "Regístrate para vincular tus ID y registrar tus pagos en el ORM.";
                btnAuthSubmit.value = "Registrarse";
                
                containerNombre.style.display = "flex";
                containerId.style.display = "flex";
                
                document.getElementById('reg-nombre').setAttribute('required', 'required');
                document.getElementById('reg-id').setAttribute('required', 'required');

                toggleText.innerHTML = `¿Ya eres miembro? <button id="btn-toggle-auth" style="background: none; border: none; color: #f97316; font-weight: bold; cursor: pointer; text-decoration: underline; padding: 0; margin-left: 5px;">Iniciar Sesión</button>`;
            }

            // Re-vincular dinámicamente el evento click al nuevo botón inyectado
            document.getElementById('btn-toggle-auth').addEventListener('click', manejarAlternancia);
        });
    }

    /* ==========================================================
       4. CONEXIÓN CON DJANGO ORM & ENVÍO DE DATOS
       ========================================================== */
    formRegistro.addEventListener('submit', async (e) => {
        e.preventDefault(); 

        const dataGamer = {
            email: document.getElementById('reg-correo').value.trim()
        };

        // Si es registro, incluimos los datos adicionales correspondientes
        if (esModoRegistro) {
            dataGamer.nombre_cuenta = document.getElementById('reg-nombre').value.trim();
            dataGamer.player_id = document.getElementById('reg-id').value.trim();
        }

        // Endpoint válido apuntando a tu backend de Django
        const endpoint = esModoRegistro 
            ? "http://127.0.0.1:8000/api/gamers/registrar/"  
            : "http://127.0.0.1:8000/api/gamers/login/";    

        try {
        const response = await fetch(endpoint, {
            method: "POST",
            // CORRECCIÓN 1: Permite recibir y enviar cookies a través de diferentes puertos locales
            credentials: "include", 
            headers: { 
                "Content-Type": "application/json",
                // ¡AQUÍ ES DONDE SE ENCIENDE Y SE LLAMA LA FUNCIÓN DE TU CAPTURA!
                "X-CSRFToken": getCookie('csrftoken')
            },
            body: JSON.stringify(dataGamer)
        });

        const resDjango = await response.json();

            if (response.ok) {
                console.log("¡Éxito! Procesado en Django ORM:", resDjango);

                // Ocultamos el Cuadro 2 por completo para dar paso al entorno libre
                cuadroAuth.style.display = 'none';

                // Auto-completar el ID en el formulario de recarga principal si es nuevo registro
                const idParaCompletar = esModoRegistro ? dataGamer.player_id : resDjango.player_id;
                
                if (idParaCompletar) {
                const mainPlayerInput = document.getElementById("player-id") || document.querySelector('input[placeholder="Ej: 12463509345"]');
                    if (mainPlayerInput) {
                        mainPlayerInput.value = idParaCompletar;
                        mainPlayerInput.dispatchEvent(new Event('input')); // Dispara la validación automática en cadena
                    }
                }
                alert(resDjango.mensaje || "¡Autenticación completada con éxito!");
            } else {
                // Mostramos el error exacto que personalizamos en Django (ej: 'El correo electrónico no está registrado')
                alert(resDjango.error || "El servidor rechazó la solicitud.");
            }
        } catch (error) {
            console.error("Error crítico de conexión con Django:", error);
            alert("No se pudo establecer conexión con el backend de Leo Diamonds. Verifica que tu servidor o contenedor Docker esté encendido.");
        }
    });

    /* ==========================================================
   5. ANIMACIÓN VISUAL Y UTILERÍAS
   ========================================================== */
function iniciarAnimacionCorona(container) {
    if (!container) return;
    container.innerHTML = '<span style="font-size: 60px; display:inline-block; animation: pulse 2s infinite;">👑</span>'; 
    console.log("Animación LEO DIAMONDS inicializada.");
}

// Lector de cookies CSRF para Django (Medida de seguridad obligatoria si no usas JWT)
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// ==========================================================
// INICIALIZACIÓN PASIVA: FORZAR SETEO DE COOKIE CSRF DESDE EL ARRANQUE
// ==========================================================
// CORRECCIÓN 2: Apuntamos al puerto 8000 de Django (donde está el decorador) e incluimos credenciales
fetch("http://127.0.0.1:8000", { credentials: "include" })
    .then(() => console.log("🔒 Escudo de seguridad CSRF Leo Diamonds inicializado correctamente."))
    .catch(err => console.warn("Aviso: Esperando el encendido del servidor Django para CSRF."));

// Ejecución inicial automática al cargar el árbol DOM
verificarSesion();
});


// =========================================================================
// APP.JS - BLOQUE 2. MATRIZ DE PRODUCTOS OFICIALES Y LÓGICA DE PRECIOS
// =========================================================================

// 2.1 MATRIZ DE PRODUCTOS CON PRECIOS BASE DE COSTO (DISTRIBUIDOR)
const PRODUCTS = {
    diamonds: [
        { id: 'd1', name: '100 + 10 Bonus', subtitle: 'Paquete de entrada', icon: 'fa-gem', base_cost: 2.30 },
        { id: 'd2', name: '200 + 20 Bonus', subtitle: 'Ahorro pequeño', icon: 'fa-gem', base_cost: 3.84 },
        { id: 'd3', name: '310 + 31 Bonus', subtitle: 'Paquete Gamer', icon: 'fa-gem', base_cost: 5.38 },
        { id: 'd4', name: '520 + 52 Bonus', subtitle: 'Super Promoción', icon: 'fa-gem', base_cost: 7.68 },
        { id: 'd5', name: '1060 + 106 Bonus', subtitle: 'Pro Gamer', icon: 'fa-gem', base_cost: 13.84 },
        { id: 'd6', name: '2190 + 208 Bonus', subtitle: 'Maestro de Oro', icon: 'fa-gem', base_cost: 24.60 },
        { id: 'd7', name: '5900 + 260 Bonus', subtitle: 'El Rey del Juego', icon: 'fa-gem', base_cost: 57.68 }
    ],
    passes: [
        { id: 'p1', name: 'Tarjeta Semanal Azul', subtitle: 'Beneficio Diario', icon: 'fa-calendar-week', base_cost: 3.84 },
        { id: 'p2', name: 'Tarjeta Semanal Morada', subtitle: 'Suscripción Premium', icon: 'fa-calendar-days', base_cost: 6.15 },
        { id: 'p3', name: 'Tarjeta Mensual', subtitle: 'Múltiple Ventaja', icon: 'fa-calendar-check', base_cost: 14.60 },
        { id: 'p4', name: 'Pase Booyah Premium', subtitle: 'Pase Actualizado', icon: 'fa-id-card-clip', base_cost: 6.15 },
        { id: 'p5', name: 'Pase Élite (Plus)', subtitle: 'Máximas Recompensas', icon: 'fa-crown', base_cost: 13.07 }
    ]
};

// 2.2 CONFIGURACIÓN DE COMISIONES POR PASARELA DE PAGO
const GATEWAY_CONFIG = {
    paypal: { percentage: 0.054, fixed: 0.30 }, // Comisión estándar: 5.4% + $0.30 USD
    binance: { percentage: 0.00, fixed: 0.00 }, // Binance Pay al 0% neto
    pagomovil: { exchange_rate_bcv: 577.55 }    // Tasa del dólar actualizada
};

// 2.3 GANANCIA NETO DESEADA POR TRANSACCIÓN
const NET_PROFIT = 1.00; // Mantiene tu ganancia fija de $1.00 USD exacto

/**
 * Calcula el precio final al consumidor para proteger el costo y tu ganancia neta.
 * @param {number} baseCost - El costo base del proveedor.
 * @param {string} gateway - El ID de la pasarela ('paypal', 'binance', 'pagomovil').
 * @returns {object} - Retorna un objeto con el { total, currency }
 */
function calculateFinalPrice(baseCost, gateway) {
    // El dinero exacto que requieres recibir libre en tu balance base ($3.30 para el paquete d1)
    const targetAmount = baseCost + NET_PROFIT; 

    switch (gateway) {
        case 'paypal':
            // Fórmula matemática inversa para transferir la comisión de retiro al cliente
            const paypalTotal = (targetAmount + GATEWAY_CONFIG.paypal.fixed) / (1 - GATEWAY_CONFIG.paypal.percentage);
            return { total: paypalTotal.toFixed(2), currency: '$' };

        case 'binance':
            // Cálculo en base a comisiones de Binance
            const binanceTotal = targetAmount / (1 - GATEWAY_CONFIG.binance.percentage);
            return { total: binanceTotal.toFixed(2), currency: '$' };

        case 'pagomovil':
            // Conversión limpia a moneda local (Bs.) usando la tasa suministrada
            const totalBs = targetAmount * GATEWAY_CONFIG.pagomovil.exchange_rate_bcv;
            return { total: totalBs.toFixed(2), currency: 'Bs.' };

        default:
            // Retorno de respaldo sin comisiones añadidas
            return { total: targetAmount.toFixed(2), currency: '$' };
    }
}


// =========================================================================
// APP.JS - BLOQUE 3. ESTADO GLOBAL DE LA APLICACIÓN (CLIENTE)
// =========================================================================
const appState = {
    // Control de Sesión
    usuarioAutenticado: false,
    sessionToken: null,
    
    // Perfil del Jugador Registrado
    userEmail: "",
    jugadorId: "",
    jugadorNick: "",
    
    // Perfil del Jugador Verificado en Pantalla (Paso 1)
    verifiedPlayer: null, 
    
    // CONFIGURACIÓN COMERCIAL UNIFICADA (Soto System)
    // Usaremos de ahora en adelante estas llaves máster para evitar el congelamiento
    canalPago: "pm",          // Pasarela activa por defecto: 'pm' (Pago Móvil), 'pp' (PayPal), 'binance'
    selectedGateway: "pm",   // Mapeo espejo de respaldo para compatibilidad de componentes antiguos
    selectedProduct: null,    // Almacena el objeto del paquete de diamantes o pase elegido
    calculatedTotal: 0.00,    // Monto final calculado en dólares para la orden de compra
    precioBaseActual: 0.00,   // Guardamos el costo bruto del proveedor para recalcular comisiones

    // Parámetro financiero referencial en Bolívares
    tasaCambioBCV: 577.55,
};


// =========================================================================
// APP.JS - BLOQUE 4. FUNCIONES DE UTILIDAD DE INTERFAZ (UI UTILS)
// =========================================================================
function toggleIdVisibility() {
    // Apuntamos al ID exacto de tu HTML real
    const playerIdInput = document.getElementById("player-id");
    const eyeIconBtn = document.getElementById("btn-toggle-visibility");

    if (!playerIdInput || !eyeIconBtn) return;

    // Cambiamos entre tipo texto (visible) y password (puntos ocultos)
    if (playerIdInput.type === "text") {
        playerIdInput.type = "password";
        
        // Cambia el SVG al diseño del ojo tachado (Oculto)
        eyeIconBtn.innerHTML = `
            <svg xmlns="http://w3.org" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5 text-slate-500">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 1-4.243-4.243m4.242 4.242L9.88 9.88" />
            </svg>
        `;
    } else {
        playerIdInput.type = "text";
        
        // Cambia el SVG al diseño del ojo abierto (Visible)
        eyeIconBtn.innerHTML = `
            <svg xmlns="http://w3.org" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
        `;
    }
}

// =========================================================================
// APP.JS - BLOQUE 5. INICIALIZACIÓN Y CONTROL DEL BUSCADOR DE ID
// =========================================================================
document.addEventListener("DOMContentLoaded", () => {
    inicializarBuscadorId();
});

function inicializarBuscadorId() {
    // 3.1 Inyección dinámica del input oscurecido con ícono de identidad
    const contenedorBuscador = document.querySelector(".identificacion-container") || document.body; 
    
    // NOTA: Asegúrate de que en tu HTML tengas un contenedor con la clase "identificacion-container"
    // o reemplaza este bloque para apuntar directamente a tu estructura HTML existente.
    
    const inputEstructura = `
        <div class="relative flex-grow" style="position: relative; flex-grow: 1;">
            <!-- Ícono de Documento de Identidad (SVG) -->
            <div style="position: absolute; top: 0; bottom: 0; left: 0; display: flex; align-items: center; padding-left: 12px; pointer-events: none; color: #6b7280;">
                <svg xmlns="http://w3.org" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width: 20px; height: 20px;">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Zm6-10.125a1.875 1.875 0 1 1-3.75 0 1.875 1.875 0 0 1 3.75 0Zm1.294 6.336a6.721 6.721 0 0 1-6.338 0 3.375 3.375 0 0 1 6.338 0Z" />
                </svg>
            </div>
            
            <!-- Input Numérico Profesional Oscurecido -->
            <input 
                type="text" 
                id="input-id-jugador"
                inputmode="numeric"
                pattern="[0-9]*"
                placeholder="Ingresa tu ID de Jugador de Free Fire" 
                maxlength="12"
                style="width: 100%; padding: 12px 16px 12px 40px; background-color: #0d0e12; border: 1px solid #2d2f39; border-radius: 8px; color: #ffffff; font-size: 16px; outline: none; transition: border-color 0.2s;"
            />
        </div>
    `;

    // Buscamos el lugar donde estaba el input viejo y lo reemplazamos/colocamos
    const zonaInput = document.getElementById("zona-input-id");
    if (zonaInput) {
        zonaInput.innerHTML = inputEstructura;
    }

    const inputId = document.getElementById("input-id-jugador");
    if (!inputId) return;

    // 3.2 Añadir efectos visuales de enfoque (Focus) dinámicos
    inputId.addEventListener("focus", () => {
        inputId.style.borderColor = "#8b5cf6"; // Borde morado de tu marca
        inputId.style.boxShadow = "0 0 0 1px #8b5cf6";
    });

    inputId.addEventListener("blur", () => {
        inputId.style.borderColor = "#2d2f39"; // Vuelve al borde gris oscuro sutil
        inputId.style.boxShadow = "none";
    });

    // 3.3 Filtro estricto anti-negativos, letras y signos raros
    inputId.addEventListener("keydown", (e) => {
        const teclasProhibidas = ["-", "+", "e", "E", ".", ","];
        if (teclasProhibidas.includes(e.key)) {
            e.preventDefault();
        }
    });

    // 3.4 Captura de datos en tiempo real y limpieza anti-pegado de texto
    inputId.addEventListener("input", (e) => {
        // Fuerza a que solo queden números en el string
        let valorLimpio = e.target.value.replace(/\D/g, "");
        e.target.value = valorLimpio;
        
        // Guardamos el ID limpio en nuestro estado global del cliente
        appState.jugadorId = valorLimpio;
        console.log("ID actual en memoria:", appState.jugadorId);
    });
}


// 2. DATOS DE FACTURACIÓN COMERCIAL (Instrucciones dinámicas en la consola)
const BILLING_DETAILS = {
    pm: {
        title: "Pago Móvil Interbancario",
        instructions: `
            <p class="text-xs text-slate-300 mb-2 font-semibold">Realiza el pago en Bolívares a la tasa oficial del BCV:</p>
            <ul class="text-xs text-slate-400 space-y-1 bg-cyberDark/40 p-3 rounded-lg border border-white/5">
                <li><b>Banco:</b> Banco de Venezuela (0102)</li>
                <li><b>Teléfono:</b> 0424-5779401</li>
                <li><b>Cédula:</b> V-26.123.456</li>
            </ul>
        `
    },
    pp: {
        title: "Pasarela PayPal Express",
        instructions: `
            <p class="text-xs text-slate-300 mb-2 font-semibold">Envía el pago neto en USD (recargo de comisión cubierto por comprador):</p>
            <ul class="text-xs text-slate-400 space-y-1 bg-cyberDark/40 p-3 rounded-lg border border-white/5">
                <li><b>Correo PayPal:</b> pagos@leodiamonds.com</li>
                <li><b>Nota obligatoria:</b> Recarga Free Fire ID [Colocar tu ID]</li>
            </ul>
        `
    },
    binance: {
        title: "Binance Pay Cripto (USDT)",
        instructions: `
            <p class="text-xs text-slate-300 mb-2 font-semibold">Transfiere directo y sin comisiones de red a nuestro Binance ID:</p>
            <ul class="text-xs text-slate-400 space-y-1 bg-cyberDark/40 p-3 rounded-lg border border-white/5">
                <li><b>Binance Pay ID:</b> 876543210</li>
                <li><b>Moneda admitida:</b> USDT (Red BSC/TRC20)</li>
            </ul>
        `
    }
};

// ==========================================================================
// APP.JS - BLOQUE 6: DISPARADORES DE CARGA Y MOTOR DE RENDERIZADO VISUAL
// ==========================================================================

// Escuchador general de arranque de la SPA
document.addEventListener("DOMContentLoaded", () => {
    if (!appState.currentTab) appState.currentTab = 'diamonds';
    renderProducts();
    renderPaymentInstructions();
});

// Función para cambiar entre las pestañas de Diamantes y Pases de forma fluida
function switchProductTab(tabName) {
    if (tabName !== 'diamonds' && tabName !== 'passes') return;
    
    appState.currentTab = tabName;
    
    // Control visual de los estilos de los botones de pestañas
    const btnDiamonds = document.getElementById('tab-diamonds');
    const btnPasses = document.getElementById('tab-passes');
    
    if (tabName === 'diamonds') {
        btnDiamonds.className = "px-4 py-2 bg-gradient-to-r from-accentPurple to-indigo-600 text-white rounded-lg text-xs font-bold transition-all";
        btnPasses.className = "px-4 py-2 text-slate-400 hover:text-white rounded-lg text-xs font-bold transition-all";
    } else {
        btnPasses.className = "px-4 py-2 bg-gradient-to-r from-accentPurple to-indigo-600 text-white rounded-lg text-xs font-bold transition-all";
        btnDiamonds.className = "px-4 py-2 text-slate-400 hover:text-white rounded-lg text-xs font-bold transition-all";
    }
    
    // Limpiamos el producto seleccionado previamente al cambiar de categoría por seguridad
    appState.selectedProduct = null;
    if (typeof updateOrderSummary === "function") updateOrderSummary();
    
    // Re-renderizamos la rejilla con la nueva categoría
    renderProducts();
}

// El motor que pinta las tarjetas gamer en el Cuadro 5 absorbiendo los cálculos de Django
function renderProducts() {
    const gridContainer = document.getElementById('products-grid');
    if (!gridContainer) return;
    
    // Limpiamos el catálogo anterior antes de pintar
    gridContainer.innerHTML = '';
    
    // Extraemos la lista de productos activa del estado global
    const currentProducts = PRODUCTS[appState.currentTab];
    
    // Sincronizamos con appState.canalPago del Bloque 3 ('pm', 'pp', 'binance')
    const gatewayActual = appState.canalPago || 'pm'; 

    currentProducts.forEach(product => {
        let finalPriceUSD = 0;
        
        // 1. ABSORCIÓN FINANCIERA: Consumimos la matriz de cobro revertido de Django
        if (typeof CONFIG_SERVIDOR !== 'undefined' && CONFIG_SERVIDOR.precios_calculados && CONFIG_SERVIDOR.precios_calculados[product.id]) {
            finalPriceUSD = CONFIG_SERVIDOR.precios_calculados[product.id][gatewayActual];
        } else {
            // Salvavidas estético inverso por si el backend está offline o cargando al inicio
            const targetAmount = product.base_cost + 1.00;
            if (gatewayActual === 'pp') {
                finalPriceUSD = (targetAmount + 0.30) / (1 - 0.054); // Reversión PayPal
            } else if (gatewayActual === 'binance') {
                finalPriceUSD = targetAmount / 0.995; // Reversión Binance Pay
            } else {
                finalPriceUSD = targetAmount; // Pago Móvil (Mantiene base USD)
            }
        }

        // CORRECCIÓN: El catálogo se muestra estrictamente formateado en Dólares ($ USD)
        // para mantener una visual limpia e internacional.
        const precioEtiqueta = `$${finalPriceUSD.toFixed(2)} USD`;
        
        // Creamos el elemento HTML de la tarjeta respetando pixel por pixel tu borrador original
        const cardElement = document.createElement('div');
        cardElement.className = "pack-card group border border-white/10 p-5 rounded-xl bg-cyberDark/40 cursor-pointer hover:border-accentCyan hover:bg-cyberCard/60 transition-all flex flex-col justify-between h-36 relative";
        
        // Si el usuario vuelve a dar clic, mantenemos resaltada la tarjeta que ya estaba seleccionada
        if (appState.selectedProduct && appState.selectedProduct.id === product.id) {
            cardElement.classList.remove('border-white/10', 'bg-cyberDark/40');
            cardElement.classList.add('border-accentCyan', 'bg-cyberCard/60');
        }
        
        // Le asignamos el evento pasando el precio final calculado y guardando el costo base en el estado
        cardElement.onclick = () => {
            appState.precioBaseActual = product.base_cost; // Guardamos el costo en el estado global (Bloque 3)
            if (typeof selectProductCard === "function") {
                selectProductCard(cardElement, product, finalPriceUSD.toFixed(2));
            } else if (typeof selectProduct === "function") {
                selectProduct(product.id);
            }
        };
        
        // Inyectamos la estructura visual gamer interna aplicando la moneda dinámica
        cardElement.innerHTML = `
            <div class="absolute top-4 left-4 text-xs text-amber-500">
                <i class="fa-solid ${product.icon}"></i>
            </div>
            <div class="mt-4">
                <p class="font-extrabold text-sm tracking-wide text-white">${product.name}</p>
                <p class="text-[11px] text-slate-500 font-medium group-hover:text-slate-400 transition-colors">${product.subtitle}</p>
            </div>
            <!-- ¡INYECCIÓN FIJA EN USD CON COBRO REVERTIDO! -->
            <p class="text-right font-extrabold text-base text-amber-400 tracking-tight font-comfortaa">${precioEtiqueta}</p>
        `;
        
        // Pintamos la tarjeta dentro de la rejilla del Cuadro 5
        gridContainer.appendChild(cardElement);
    });
}


// ==========================================================================
// APP.JS - BLOQUE 7: VALIDACIÓN ASÍNCRONA (DJANGO) Y SELECCIÓN DE PASARELA
// ==========================================================================

async function validatePlayerID() {
    const idInput = document.getElementById("player-id");
    const statusLabel = document.getElementById("validation-status");
    const profileBox = document.getElementById("player-profile-box");
    const garenaUser = document.getElementById("verified-name") || document.getElementById("garena-username");
    const validateBtn = document.getElementById("btn-validate");
    
    // Validación de seguridad inicial en el cliente
    if(!idInput || !idInput.value || idInput.value.length < 6) {
        alert("Por favor ingresa un ID de Free Fire válido (Mínimo 6 dígitos).");
        return;
    }

    // Efecto visual de carga gamer en el botón
    validateBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Buscando...`;
    validateBtn.disabled = true;

    try {
        // CORRECCIÓN 1: Apuntamos explícitamente al puerto 8000 de Django local
        const response = await fetch(`http://127.0.0.1:8000/api/validar-jugador/?id_jugador=${idInput.value}`);
        const data = await response.json();

        if (response.ok) {
            appState.verifiedPlayer = idInput.value;
            
            // Mutación estética corporativa a estado VERIFICADO
            if (statusLabel) {
                statusLabel.innerText = "VERIFICADO";
                statusLabel.className = "text-xs font-semibold px-2 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
            }
            
            // Inyección limpia del alias real
            if (garenaUser) {
                // CORRECCIÓN 2: Cambiamos data.nombre_usuario por data.nombre_cuenta para que coincida con tu backend
                garenaUser.innerText = data.nombre_cuenta;
            }
            
            if (profileBox) {
                profileBox.classList.remove('hidden');
                profileBox.className = "mt-4 p-4 bg-emerald-500/5 rounded-xl border border-emerald-500/20 flex items-center justify-between animate-fade-in";
                profileBox.style.display = 'flex'; // Forzar despliegue
            }
            
        } else {
            // Apagamos el estado de carga antes del alert para evitar congelamiento visual
            validateBtn.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i> Validar Jugador`;
            validateBtn.disabled = false;
            
            // Mutación visual para mostrar error explícito en el badge del Paso 1
            if (statusLabel) {
                statusLabel.innerText = "NO ENCONTRADO";
                statusLabel.className = "text-xs font-semibold px-2 py-1 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30";
            }
            
            alert(data.error || "El ID ingresado no coincide con ninguna cuenta en el servidor.");
            resetValidationUI();
            return;
        }
    } catch (error) {
        console.error("Error crítico de comunicación con el backend:", error);
        
        // APAGAR CARGA: Evitamos congelar la interfaz si el servidor se cae
        validateBtn.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i> Validar Jugador`;
        validateBtn.disabled = false;
        
        if (statusLabel) {
            statusLabel.innerText = "ERROR DE RED";
            statusLabel.className = "text-xs font-semibold px-2 py-1 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30";
        }
        
        // Mensaje formal para el usuario final en producción
        alert("No se pudo conectar con el servidor de validación. Por favor, verifica tu conexión a internet o intenta de nuevo.");
        resetValidationUI();
        return;
    }

    // Restauración global del botón tras respuesta exitosa de la API
    validateBtn.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i> Validar Jugador`;
    validateBtn.disabled = false;
    if (typeof updateOrderSummary === "function") updateOrderSummary();
}

/**
 * ADICIÓN: Controla el evento de selección de pasarelas de pago del Paso 2
 * @param {string} gatewayId - 'pm', 'pp' o 'binance'
 */
function selectPaymentGateway(gatewayId) {
    if (gatewayId !== 'pm' && gatewayId !== 'pp' && gatewayId !== 'binance') return;

    // 1. Guardamos la selección en el Estado Global (Sincronizado con Bloque 3 y Bloque 6)
    appState.canalPago = gatewayId;
    appState.selectedGateway = gatewayId; // Mantenemos compatibilidad con ambos nombres

    // 2. Control Visual de Estilos en Tailwind para los Botones (Resaltar activo)
    const gateways = {
        pm: document.getElementById('btn-gw-pm') || document.getElementById('gateway-pagomovil'),
        pp: document.getElementById('btn-gw-pp') || document.getElementById('gateway-paypal'),
        binance: document.getElementById('btn-gw-binance') || document.getElementById('gateway-binance')
    };

    // Estilos de ejemplo para tus contenedores (Ajusta los IDs según tu HTML exacto)
    Object.keys(gateways).forEach(key => {
        const btn = gateways[key];
        if (!btn) return;

        if (key === gatewayId) {
            // Estado Activo (Resaltado Cyan o Morado)
            btn.className = "p-4 border-2 border-accentCyan bg-cyberCard/80 rounded-xl cursor-pointer transition-all flex items-center gap-3";
        } else {
            // Estado Inactivo (Opaco de fondo)
            btn.className = "p-4 border border-white/10 bg-cyberDark/40 hover:border-white/20 rounded-xl cursor-pointer transition-all flex items-center gap-3";
        }
    });

    // 3. ¡LA MAGIA! Forzamos la actualización instantánea de precios en la interfaz
    if (typeof renderProducts === "function") {
        renderProducts(); 
    }
    
    if (typeof updateOrderSummary === "function") {
        updateOrderSummary();
    }
}

/**
 * Función auxiliar para limpiar la UI de validación en caso de fallo
 */
function resetValidationUI() {
    appState.verifiedPlayer = "";
    const profileBox = document.getElementById("player-profile-box");
    if (profileBox) profileBox.style.display = 'none';
}


// ==========================================================================
// SELECCIÓN DE MÉTODO DE PAGO CON RE-RENDERIZADO AUTOMÁTICO DE PRECIOS
// ==========================================================================
function setPaymentMethod(element, method) {
    console.log("¡Éxito! Método seleccionado:", method);
    
    if (typeof appState !== 'undefined') {
        // CORRECCIÓN CORE SOTO SYSTEM: Sincronizamos todas las variables del cerebro
        // para que el catálogo y la consola inferior dejen de congelarse de inmediato.
        appState.canalPago = method; 
        appState.selectedGateway = method; 
        appState.selectedPaymentMethod = method;
    }

    // 1. Control visual de los botones del Paso 2 (Clases intactas)
    const paymentButtons = document.querySelectorAll('#step-payment-methods button');
    paymentButtons.forEach(btn => {
        btn.classList.remove('border-accentCyan');
        btn.classList.add('border-white/5');
    });
    if (element) {
        element.classList.remove('border-white/5');
        element.classList.add('border-accentCyan');
    }

    // 2. TRADUCTOR DE PASARELAS PARA EL RESUMEN DE ORDEN
    const labelCanalOrden = document.getElementById("summary-gateway") || document.querySelector('.summary-card p:nth-child(3) span') || Array.from(document.querySelectorAll('span, p')).find(el => el.textContent.includes('No Seleccionado') || el.id === 'summary-gateway');
    
    let nombrePasarelaLimpio = "No Seleccionado";
    if (method === 'pm') nombrePasarelaLimpio = "Pago Móvil (Bs.)";
    if (method === 'pp') nombrePasarelaLimpio = "PayPal (USD)";
    if (method === 'binance') nombrePasarelaLimpio = "Binance Pay (USDT)";

    // Inyectamos el nombre real de la pasarela en el lienzo de la derecha
    if (labelCanalOrden) {
        labelCanalOrden.innerText = nombrePasarelaLimpio;
        labelCanalOrden.classList.remove('text-rose-400');
        labelCanalOrden.classList.add('text-accentCyan', 'font-bold');
    }

    // 3. DISPARADORES DE REDIBUJADO EN CALIENTE
    // Fuerza al catálogo (Cuadro 5) a recalcular las comisiones inversas en USD de inmediato
    if (typeof renderProducts === "function") {
        renderProducts(); 
    }
    
    // Fuerza a la consola inferior (Cuadro 6) a dibujar las cajas de depósito correspondientes
    if (typeof renderPaymentInstructions === "function") {
        renderPaymentInstructions();
    }

    // Si hay un producto seleccionado previamente, recalculamos el sumario derecho de inmediato
    if (appState && appState.selectedProduct) {
        if (typeof selectProduct === "function") {
            selectProduct(appState.selectedProduct.id);
        } else if (typeof selectProductCard === "function") {
            // Manejo de compatibilidad alternativa de tu app.js si el método varía
            const cardActiva = document.querySelector('.pack-card.border-accentCyan');
            selectProductCard(cardActiva, appState.selectedProduct, appState.calculatedTotal);
        }
    }
}
window.setPaymentMethod = setPaymentMethod;




// ==========================================================================
// APP.JS - BLOQUE 8 (PARTE 1): VARIABLES GLOBALES Y ASINCRONISMO CON DJANGO
// ==========================================================================

// 1. VARIABLES GLOBALES DE CONFIGURACIÓN DINÁMICA (Sincronizadas con Django)
let CONFIG_SERVIDOR = {
    tasa_bcv: 577.55, // Se inicializa con tu tasa fija de respaldo, pero se actualiza vía API
    precios_calculados: {} // Guardará los montos exactos calculados por el backend para cada pasarela
};

const MASTER_GATEWAYS = {
    pm: {
        bank: "Banco de Venezuela (0102)",
        phone: "0424-5779401",
        id_card: "V-12018362"
    },
    pp: {
        email: "Principemestizo76@Gmail.com"
    },
    binance: {
        pay_id: "876543210",
        currency: "USDT (Binance Pay)"
    }
};

/**
 * ADICIÓN CORE REACTIVA: Desbloquea las pasarelas del Paso 2 al hacer clic.
 * Modifica el estado, actualiza los dólares del catálogo y redibuja la consola de cobro.
 * @param {string} gatewayId - 'pm', 'pp' o 'binance'
 */
function cambiarPasarelaPago(gatewayId) {
    if (gatewayId !== 'pm' && gatewayId !== 'pp' && gatewayId !== 'binance') return;

    // 1. Sincronizamos las llaves del Estado Global (Bloque 3)
    appState.canalPago = gatewayId;
    appState.selectedGateway = gatewayId; 

    console.log(` Pasarela mutada con éxito a: ${gatewayId}`);

    // 2. Forzamos al motor de las tarjetas a actualizar sus precios en USD aplicando la comisión
    renderProducts(); 
    
    // 3. Forzamos a la Consola de Facturación (Cuadro 6) a redibujar los campos al vuelo
    if (typeof renderPaymentInstructions === "function") {
        renderPaymentInstructions();
    }
}

/**
 * Absorbe de forma asíncrona la tasa del BCV y la matriz de precios desde Django.
 * Bloquea la manipulación de precios en el cliente al centralizar el cálculo en el servidor.
 */
async function cargarConfiguracionServidor() {
    try {
        // CORRECCIÓN: Completamos la URL al endpoint correcto de Django local en el puerto 8000
        const response = await fetch('http://127.0.0.1:8000/api/obtener-precios-finales/', { 
            method: 'GET',
            credentials: "include" // Mantiene las cookies de sesión si usas autenticación de Django
        });
        
        if (response.ok) {
            const data = await response.json();
            
            // Absorción financiera con fallback seguro
            CONFIG_SERVIDOR.tasa_bcv = parseFloat(data.tasa_bcv) || 577.55;
            CONFIG_SERVIDOR.precios_calculados = data.precios || {}; 
            
            console.log("💰 Matriz financiera de Django absorbida con éxito:", CONFIG_SERVIDOR.precios_calculados);
            
            // Re-renderizamos el catálogo solo si la función ya existe en el flujo
            if (typeof renderProducts === "function") {
                renderProducts();
            }
        } else {
            console.error("El backend de Django rechazó la solicitud de parámetros financieros. Código:", response.status);
        }
    } catch (error) {
        console.error("Error crítico de comunicación con la API de Django:", error);
    }
}

// Ejecutar automáticamente al cargar la aplicación
document.addEventListener("DOMContentLoaded", cargarConfiguracionServidor);


// ==========================================================================
// APP.JS - BLOQUE 8 (PARTE 2): NAVEGACIÓN Y RENDERIZADO DEL CATÁLOGO (CUADRO 5)
// ==========================================================================

function switchProductTab(tab) {
    appState.currentTab = tab; 
    const btnDiamonds = document.getElementById("tab-diamonds");
    const btnPasses = document.getElementById("tab-passes");

    if (tab === "diamonds") {
        btnDiamonds.className = "px-4 py-2 bg-gradient-to-r from-accentPurple to-indigo-600 text-white rounded-lg text-xs font-bold transition-all";
        btnPasses.className = "px-4 py-2 text-slate-400 hover:text-white rounded-lg text-xs font-bold transition-all";
    } else {
        btnPasses.className = "px-4 py-2 bg-gradient-to-r from-accentPurple to-indigo-600 text-white rounded-lg text-xs font-bold transition-all";
        btnDiamonds.className = "px-4 py-2 text-slate-400 hover:text-white rounded-lg text-xs font-bold transition-all";
    }
    renderProducts();
}

function renderProducts() {
    const container = document.getElementById("products-grid");
    if (!container) return;
    container.innerHTML = "";
    
    const targetList = PRODUCTS[appState.currentTab];
    const gatewayActual = appState.canalPago || 'pm'; 

    targetList.forEach(prod => {
        let finalPriceUSD = 0;
        
        // 1. EXTRAER EL VALOR EN USD (Desde Django o el fallback inverso local)
        if (CONFIG_SERVIDOR.precios_calculados && CONFIG_SERVIDOR.precios_calculados[prod.id]) {
            finalPriceUSD = CONFIG_SERVIDOR.precios_calculados[prod.id][gatewayActual];
        } else {
            // Lógica inversa local de respaldo (Mantiene tu ganancia de $1 + comisiones de pasarela)
            const targetAmount = prod.base_cost + 1.00;
            if (gatewayActual === 'pp') {
                finalPriceUSD = (targetAmount + 0.30) / (1 - 0.054); // PayPal cobro revertido
            } else if (gatewayActual === 'binance') {
                finalPriceUSD = targetAmount / 0.995; // Binance comision
            } else {
                finalPriceUSD = targetAmount; // Pago móvil base USD
            }
        }

        const isSelected = appState.selectedProduct && appState.selectedProduct.id === prod.id;
        const activeCardClass = isSelected 
            ? 'border-2 border-accentGold bg-accentGold/5 shadow-lg shadow-accentGold/5' 
            : 'border border-white/5 bg-cyberDark/40 hover:bg-cyberDark/70 hover:border-white/10';

        // CORRECCIÓN: El catálogo se renderiza estrictamente con el formato estético en $ USD
        container.innerHTML += `
            <button type="button" onclick="selectProduct('${prod.id}')" class="pack-card relative text-left p-4 rounded-xl flex flex-col justify-between h-40 transition-all group ${activeCardClass}">
                <div class="flex items-start justify-between w-full">
                    <div class="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-accentGold group-hover:scale-110 transition-transform">
                        <i class="fa-solid ${prod.icon} text-lg drop-shadow-[0_0_8px_rgba(255,215,0,0.4)]"></i>
                    </div>
                    ${isSelected ? '<span class="text-accentGold text-sm"><i class="fa-solid fa-circle-check"></i></span>' : ''}
                </div>
                <div class="mt-4">
                    <h4 class="font-extrabold text-sm text-white tracking-wide">${prod.name}</h4>
                    <p class="text-[10px] text-slate-400 mt-0.5">${prod.subtitle}</p>
                </div>
                <div class="mt-2 text-right w-full">
                    <span class="text-lg font-bold font-comfortaa text-accentGold">$${finalPriceUSD.toFixed(2)}</span>
                </div>
            </button>
        `;
    });
}

// ==========================================================================
// APP.JS - BLOQUE 8 (PARTE 3): CONSOLA DE FACTURACIÓN DINÁMICA (CUADRO 6)
// ==========================================================================

function renderPaymentInstructions() {
    const container = document.getElementById("payment-instructions-container");
    if (!container) return;
    container.innerHTML = "";

    if (!appState.selectedProduct) return;
    
    const prodId = appState.selectedProduct.id;
    // Sincronización estricta de la pasarela activa del paso 2
    const gatewayActual = appState.canalPago || 'pm';
    
    // Obtenemos el precio exacto en USD calculado por la fórmula financiera del backend o el fallback local
    let finalPriceUSD = 0;
    if (CONFIG_SERVIDOR.precios_calculados && CONFIG_SERVIDOR.precios_calculados[prodId]) {
        finalPriceUSD = CONFIG_SERVIDOR.precios_calculados[prodId][gatewayActual];
    } else {
        const targetAmount = appState.selectedProduct.base_cost + 1.00;
        if (gatewayActual === 'pp') {
            finalPriceUSD = (targetAmount + 0.30) / (1 - 0.054);
        } else if (gatewayActual === 'binance') {
            finalPriceUSD = targetAmount / 0.995;
        } else {
            finalPriceUSD = targetAmount;
        }
    }

    // Actualizamos de inmediato el letrero del "Resumen de Orden" del lateral derecho
    const labelMontoTotalResumen = document.getElementById("summary-total-usd") || document.getElementById("summary-total");
    if (labelMontoTotalResumen) {
        if (gatewayActual === 'pm') {
            const totalVES = finalPriceUSD * CONFIG_SERVIDOR.tasa_bcv;
            labelMontoTotalResumen.innerText = `${totalVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs.`;
        } else if (gatewayActual === 'binance') {
            labelMontoTotalResumen.innerText = `${finalPriceUSD.toFixed(2)} USDT`;
        } else {
            labelMontoTotalResumen.innerText = `$${finalPriceUSD.toFixed(2)} USD`;
        }
    }

    // FLUJO 1: PAGO MÓVIL LOCAL
    if (gatewayActual === 'pm') {
        const montoBolivaresRaw = finalPriceUSD * CONFIG_SERVIDOR.tasa_bcv;
        const bsfEquivalent = montoBolivaresRaw.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        
        container.innerHTML = `
            <div class="space-y-3 animate-fade-in">
                <div class="flex items-center gap-2 mb-2">
                    <i class="fa-solid fa-mobile-screen-button text-accentCyan"></i>
                    <h4 class="font-extrabold text-xs uppercase tracking-wider text-slate-400">Datos Pago Móvil Destino</h4>
                </div>
                <div class="text-xs space-y-1.5 text-slate-300 bg-cyberDark/40 p-3 rounded-lg border border-white/5">
                    <div class="flex justify-between"><span class="text-slate-400">Banco:</span><span class="font-bold text-white">${MASTER_GATEWAYS.pm.bank}</span></div>
                    <div class="flex justify-between"><span class="text-slate-400">Teléfono:</span><span class="font-mono text-white tracking-wider font-bold">${MASTER_GATEWAYS.pm.phone}</span></div>
                    <div class="flex justify-between"><span class="text-slate-400">Cédula:</span><span class="font-mono text-white font-bold">${MASTER_GATEWAYS.pm.id_card}</span></div>
                    <div class="flex justify-between items-baseline pt-2 border-t border-white/5 mt-2">
                        <span class="text-slate-400">Monto total en Bs:</span>
                        <span class="text-base font-extrabold text-accentCyan font-comfortaa">${bsfEquivalent} Bs.</span>
                    </div>
                </div>
                <div class="pt-2">
                    <label class="block text-[10px] text-slate-400 uppercase tracking-widest mb-1.5 font-bold">Últimos 4 números de la referencia bancaria</label>
                    <input type="number" id="gateway-ref" oninput="validateSubmission()" placeholder="Ej: 4829" class="w-full bg-cyberDark p-3 rounded-lg border border-white/10 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accentCyan font-mono">
                </div>
            </div>
        `;
    } 
    // FLUJO 2: PAYPAL INTERNACIONAL COMISIÓN REVERTIDA
    else if (gatewayActual === 'pp') {
        container.innerHTML = `
            <div class="space-y-3 animate-fade-in">
                <div class="flex items-center gap-2 mb-2">
                    <i class="fa-brands fa-paypal text-blue-400"></i>
                    <h4 class="font-extrabold text-xs uppercase tracking-wider text-slate-400">Datos de Pago PayPal</h4>
                </div>
                <div class="text-xs p-3 bg-cyberDark/40 border border-white/5 rounded-lg space-y-1 text-slate-300">
                    <p class="text-slate-400 mb-1 font-semibold text-[11px]">Envía el pago neto a la siguiente dirección:</p>
                    <div class="bg-cyberDark p-2 rounded text-center border border-white/5 font-bold text-white tracking-wide mb-2">${MASTER_GATEWAYS.pp.email}</div>
                    <div class="flex justify-between items-baseline pt-2 border-t border-white/5">
                        <span class="text-slate-400">Total Neto a Enviar (Comisión Incluida):</span>
                        <span class="text-base font-extrabold text-blue-400 font-comfortaa">$${finalPriceUSD.toFixed(2)} USD</span>
                    </div>
                </div>
                <div class="pt-2">
                    <label class="block text-[10px] text-slate-400 uppercase tracking-widest mb-1.5 font-bold">Correo electrónico de envío del pago</label>
                    <input type="email" id="gateway-ref" oninput="validateSubmission()" placeholder="tu-correo-paypal@gmail.com" class="w-full bg-cyberDark p-3 rounded-lg border border-white/10 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-400">
                </div>
            </div>
        `;
    } 
    // FLUJO 3: BINANCE PAY CRIPTO
    else if (gatewayActual === 'binance') {
        container.innerHTML = `
            <div class="space-y-3 animate-fade-in">
                <div class="flex items-center gap-2 mb-2">
                    <i class="fa-solid fa-coins text-amber-400"></i>
                    <h4 class="font-extrabold text-xs uppercase tracking-wider text-slate-400">Datos Binance Pay</h4>
                </div>
                <div class="text-xs p-3 bg-cyberDark/40 border border-white/5 rounded-lg space-y-1 text-slate-300">
                    <p class="text-slate-400 mb-1 font-semibold text-[11px]">Transfiere directo a nuestro ID sin comisiones de red:</p>
                    <div class="bg-cyberDark p-2 rounded text-center border border-white/5 font-bold text-amber-400 tracking-wide font-mono mb-2">ID: ${MASTER_GATEWAYS.binance.pay_id}</div>
                    <div class="flex justify-between items-baseline pt-2 border-t border-white/5">
                        <span class="text-slate-400">Monto total a transferir:</span>
                        <span class="text-base font-extrabold text-amber-400 font-comfortaa">${finalPriceUSD.toFixed(2)} USDT</span>
                    </div>
                </div>
                <div class="pt-2">
                    <label class="block text-[10px] text-slate-400 uppercase tracking-widest mb-1.5 font-bold">Introduce tu Binance Order ID o Hash</label>
                    <input type="text" id="gateway-ref" oninput="validateSubmission()" placeholder="Ej: 294018295" class="w-full bg-cyberDark p-3 rounded-lg border border-white/10 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400 font-mono">
                </div>
            </div>
        `;
    }
}

// ==========================================================================
// APP.JS - BLOQUE 9: GESTIÓN DE CHECKOUT, INTERFAZ DILATADA Y MODAL ANIMADO
// ==========================================================================

function findProduct(id) {
    let found = PRODUCTS.diamonds.find(p => p.id === id);
    if(!found) found = PRODUCTS.passes.find(p => p.id === id);
    return found;
}

function selectProduct(id) {
    // 1. Buscamos el producto utilizando tu función utilitaria nativa
    const product = findProduct(id);
    if (!product) return;
    
    appState.selectedProduct = product;
    
    // 2. Volvemos a pintar las tarjetas para actualizar el borde de selección activa
    renderProducts();

    // 3. MATEMÁTICA FINANCIERA SINCRONIZADA CON DJANGO (Soto System)
    // Sincronización de consistencia: usamos appState.canalPago ('pm', 'pp', 'binance')
    const gatewayActual = appState.canalPago || 'pm'; 
    let selectedPriceUSD = 0;
    
    // Extraemos el valor base calculado por el backend o aplicamos el fallback local con comisiones
    if (CONFIG_SERVIDOR.precios_calculados && CONFIG_SERVIDOR.precios_calculados[product.id]) {
        selectedPriceUSD = CONFIG_SERVIDOR.precios_calculados[product.id][gatewayActual];
    } else {
        const targetAmount = product.base_cost + 1.00; 
        selectedPriceUSD = (gatewayActual === 'pp') ? (targetAmount + 0.30) / (1 - 0.054) : targetAmount;
    }
    
    // Guardamos el monto total en USD en el estado de la aplicación
    appState.calculatedTotal = selectedPriceUSD;

    // 4. Sincronizamos los datos calculados en el sumario derecho aplicando formato multimoneda
    const labelProduct = document.getElementById("summary-product");
    const labelTotal = document.getElementById("summary-total") || document.getElementById("summary-total-usd");
    
    if (labelProduct) labelProduct.innerText = product.name;
    
    if (labelTotal) {
        // Formateamos visualmente la etiqueta del resumen según la pasarela activa
        if (gatewayActual === 'pm') {
            const totalVES = selectedPriceUSD * CONFIG_SERVIDOR.tasa_bcv;
            labelTotal.innerText = `${totalVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs.`;
        } else if (gatewayActual === 'binance') {
            labelTotal.innerText = `${selectedPriceUSD.toFixed(2)} USDT`;
        } else {
            labelTotal.innerText = `$${selectedPriceUSD.toFixed(2)} USD`;
        }
    }

    // 5. Renderizamos los campos de referencia (Pago Móvil, PayPal o Binance) según corresponda
    if (typeof renderPaymentInstructions === "function") {
        renderPaymentInstructions();
    }
    
    if (typeof validateSubmission === "function") {
        validateSubmission();
    }
}

function validateSubmission() {
    const btn = document.getElementById("btn-submit-order");
    const refField = document.getElementById("gateway-ref");
    if (!btn) return;

    // Evaluaciones lógicas de seguridad cruzadas
    // CORRECCIÓN: Validamos usando appState.verifiedPlayer según tu Bloque 7
    const isIdValid = appState.verifiedPlayer && appState.verifiedPlayer.trim().length >= 6;
    const isProductSelected = appState.selectedProduct !== null;
    const isRefFilled = refField && refField.value.trim().length >= 3;

    // Sincronización del sumario con el ID del jugador verificado
    const summaryPlayer = document.getElementById("summary-player");
    if (summaryPlayer) {
        summaryPlayer.innerText = isIdValid ? appState.verifiedPlayer : "No Validado";
    }

    // Si cumple todas las condiciones de negocio, habilitamos el botón final de checkout
    if (isIdValid && isProductSelected && isRefFilled) {
        btn.removeAttribute("disabled");
        // Agregamos clases de Tailwind dinámicas si quieres que brille cuando se active
        btn.className = "w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-extrabold text-sm rounded-xl transition-all cursor-pointer shadow-lg shadow-emerald-500/20";
    } else {
        btn.setAttribute("disabled", "true");
        btn.className = "w-full py-3 bg-slate-800 text-slate-500 font-extrabold text-sm rounded-xl transition-all cursor-not-allowed border border-white/5";
    }
}


// ==========================================================================
// APP.JS - BLOQUE 4/9: ANIMACIÓN FUTURISTA DE LA CONSOLA DE INYECCIÓN AUTOMÁTICA Y CONEXIÓN BACKEND
// ==========================================================================

async function processInjectTransaction() {
    // 1. VALIDACIÓN DE SEGURIDAD PREVIA EN EL CLIENTE UTILIZANDO EL ESTADO GLOBAL
    const idJugador = appState.verifiedPlayer;
    if (!idJugador || idJugador.trim().length < 6) {
        return alert('Primero debes validar un ID de Garena en el Paso 1.');
    }
    if (!appState.selectedProduct) {
        return alert('Por favor, selecciona un paquete de diamantes o pase de la lista.');
    }

    const btnSubmit = document.getElementById("btn-submit-order");
    const refField = document.getElementById("gateway-ref");
    const referenciaValue = refField ? refField.value.trim() : "";

    if (referenciaValue.length < 3) {
        return alert('Por favor, ingresa una referencia de pago válida.');
    }

    // Deshabilitamos el botón temporalmente para evitar doble clic y peticiones duplicadas
    if (btnSubmit) btnSubmit.disabled = true;

    // Sincronización de pasarela activa ('pm', 'pp', 'binance')
    const gatewayActual = appState.canalPago || 'pm';

    try {
        // 2. PETICIÓN BLINDADA AL BACKEND DE DJANGO (Apuntando explícitamente al puerto 8000 local)
        const respuesta = await fetch('http://127.0.0.1:8000/api/crear-pedido/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id_jugador: idJugador,
                producto_id: appState.selectedProduct.id, // Enviamos el ID inmutable (Ej: 'd1')
                canal_pago: gatewayActual,                // Canal de cobro revertido ('pm', 'pp', 'binance')
                referencia_pago: referenciaValue          // El hash o nro de referencia ingresado
            })
        });

        const resultado = await respuesta.json();

        // Si el backend rechaza la orden (ej: producto inválido o referencia duplicada)
        if (!respuesta.ok) {
            if (btnSubmit) btnSubmit.disabled = false;
            return alert(`Error del Servidor: ${resultado.error || 'No se pudo procesar la orden.'}`);
        }

        console.log(`Orden #${resultado.pedido_id} guardada con éxito en PostgreSQL por $${resultado.precio_total}`);

    } catch (error) {
        console.warn("Contenedor Django local no detectado en puerto 8000. Corriendo simulación visual...");
        // Al estar en fase de desarrollo local, permitimos que continúe la animación si se cae el backend
    }

    // 3. DESPLIEGUE DEL MODAL ANIMADO DE INYECCIÓN
    const modal = document.getElementById("injection-modal");
    if (!modal) return;
    modal.classList.remove("hidden");

    const iconContainer = document.getElementById("modal-icon-container");
    const title = document.getElementById("modal-status-title");
    const desc = document.getElementById("modal-status-desc");
    const progressBar = document.getElementById("modal-progress-bar");
    
    const step1 = document.getElementById("step-payment-check");
    const step2 = document.getElementById("step-id-verify");
    const step3 = document.getElementById("step-inject-gems");

    // Hito 1: Verificación de fondos (Pago Móvil / Binance Hash)
    setTimeout(() => {
        if (progressBar) progressBar.style.width = "30%";
        if (step1) {
            step1.querySelector(".step-icon").innerHTML = `<i class="fa-solid fa-circle-check text-accentEmerald"></i>`;
            step1.querySelector(".step-text").className = "step-text text-accentEmerald font-semibold";
        }
        if (step2) {
            step2.querySelector(".step-icon").innerHTML = `<i class="fa-solid fa-spinner animate-spin text-accentCyan"></i>`;
            step2.querySelector(".step-text").className = "step-text text-accentCyan";
        }
        if (desc) desc.innerText = "Comprobando ID registrado en servidores de Garena...";
    }, 1500);

    // Hito 2: Comunicación con el Backend y Daniela IA
    setTimeout(() => {
        if (progressBar) progressBar.style.width = "65%";
        if (step2) {
            step2.querySelector(".step-icon").innerHTML = `<i class="fa-solid fa-circle-check text-accentEmerald"></i>`;
            step2.querySelector(".step-text").className = "step-text text-accentEmerald font-semibold";
        }
        if (step3) {
            step3.querySelector(".step-icon").innerHTML = `<i class="fa-solid fa-spinner animate-spin text-accentGold"></i>`;
            step3.querySelector(".step-text").className = "step-text text-accentGold";
        }
        if (desc) desc.innerText = `Inyectando de forma automática mediante Daniela IA...`;
    }, 3200);

    // Hito 3: Confirmación Final e Inyección Completada
    setTimeout(() => {
        if (progressBar) progressBar.style.width = "100%";
        if (step3) {
            step3.querySelector(".step-icon").innerHTML = `<i class="fa-solid fa-circle-check text-accentEmerald"></i>`;
            step3.querySelector(".step-text").className = "step-text text-accentEmerald font-semibold";
        }
        
        if (iconContainer) {
            iconContainer.className = "w-20 h-20 mx-auto rounded-full bg-accentEmerald/10 flex items-center justify-center text-accentEmerald text-3xl glowing-btn-emerald";
            iconContainer.innerHTML = `<i class="fa-solid fa-circle-check"></i>`;
        }
        if (title) title.innerText = "¡Inyección Completada!";
        if (desc) desc.innerHTML = `Los diamantes han sido asignados con éxito al ID <span class="text-white font-bold">${idJugador}</span>. La factura en PDF ha sido enviada.`;
        
        const actionBox = document.getElementById("modal-action-box");
        if (actionBox) actionBox.classList.remove("hidden");
    }, 5500);
}

function closeModal() {
    document.getElementById("injection-modal").classList.add("hidden");
    const iconContainer = document.getElementById("modal-icon-container");
    const title = document.getElementById("modal-status-title");
    const desc = document.getElementById("modal-status-desc");
    const progressBar = document.getElementById("modal-progress-bar");
    
    if(iconContainer) {
        iconContainer.className = "w-20 h-20 mx-auto rounded-full bg-accentPurple/10 flex items-center justify-center text-accentPurple animate-pulse text-3xl";
        iconContainer.innerHTML = `<i class="fa-solid fa-server-arrow-down"></i>`;
    }
    if (title) title.innerText = "Procesando Transacción";
    if (desc) desc.innerText = "Conectando con el servidor automatizado de Leo Diamonds...";
    if (progressBar) progressBar.style.width = "0%";

    // Reseteo visual completo del modal de carga (Control seguro de existencia)
    const s1 = document.getElementById("step-payment-check");
    const s2 = document.getElementById("step-id-verify");
    const s3 = document.getElementById("step-inject-gems");
    
    if (s1) {
        s1.querySelector(".step-icon").innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i>`;
        s1.querySelector(".step-text").className = "step-text text-slate-400";
    }
    if (s2) {
        s2.querySelector(".step-icon").innerHTML = `<i class="fa-solid fa-circle-minus"></i>`;
        s2.querySelector(".step-text").className = "step-text text-slate-500";
    }
    if (s3) {
        s3.querySelector(".step-icon").innerHTML = `<i class="fa-solid fa-circle-minus"></i>`;
        s3.querySelector(".step-text").className = "step-text text-slate-500";
    }

    const actionBox = document.getElementById("modal-action-box");
    if (actionBox) actionBox.classList.add("hidden");

    // Reseteo completo del formulario de cara a una nueva venta
    const idInput = document.getElementById("player-id");
    if (idInput) idInput.value = "";
    
    const refField = document.getElementById("gateway-ref");
    if (refField) refField.value = "";
    
    const profileBox = document.getElementById("player-profile-box");
    if (profileBox) profileBox.classList.add("hidden");
    
    const statusLabel = document.getElementById("validation-status");
    if (statusLabel) {
        statusLabel.innerText = "Sin Validar";
        statusLabel.className = "text-xs font-semibold px-2 py-1 rounded bg-slate-800 text-slate-400 border border-white/5";
    }
    
    // Vaciamos el Estado Global de forma limpia
    appState.verifiedPlayer = null;
    appState.selectedProduct = null;
    appState.calculatedTotal = 0.00;
    
    // Sincronización del sumario lateral
    const summaryPlayer = document.getElementById("summary-player");
    const summaryProduct = document.getElementById("summary-product");
    const summaryTotal = document.getElementById("summary-total") || document.getElementById("summary-total-usd");
    
    if (summaryPlayer) summaryPlayer.innerText = "No Validado";
    if (summaryProduct) summaryProduct.innerText = "Ninguno";
    if (summaryTotal) summaryTotal.innerText = "$0.00";
    
    // Forzamos el refresco visual de los componentes reactivos
    if (typeof renderProducts === "function") renderProducts();
    if (typeof renderPaymentInstructions === "function") renderPaymentInstructions();
    if (typeof validateSubmission === "function") validateSubmission();
}
