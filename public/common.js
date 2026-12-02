// ==========================================
// Funciones compartidas por todas las páginas
// ==========================================

// Si abres la página con Live Server (otro puerto), la API se busca en localhost:5000
const API_BASE = location.port === "5000" ? "" : "http://localhost:5000";

function getToken() {
    return localStorage.getItem("token");
}

function exigirLogin() {
    if (!getToken()) location.href = "login.html";
}

function cerrarSesion() {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    location.href = "login.html";
}

// fetch con el token y respuesta en JSON
async function api(ruta, opciones = {}) {
    const res = await fetch(API_BASE + ruta, {
        ...opciones,
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getToken(),
            ...(opciones.headers || {})
        }
    });

    let data = {};
    try { data = await res.json(); } catch { /* respuesta sin cuerpo */ }

    if (res.status === 401) {
        cerrarSesion();
        throw new Error(data.message || "Sesión expirada");
    }
    if (!res.ok) throw new Error(data.message || "Error en el servidor");
    return data;
}

function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}

function mostrarAviso(mensaje, tipo = "success") {
    const div = document.getElementById("avisos");
    div.innerHTML = `
        <div class="alert alert-${tipo} alert-dismissible fade show" role="alert">
            ${mensaje}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>`;
    clearTimeout(mostrarAviso.t);
    mostrarAviso.t = setTimeout(() => { div.innerHTML = ""; }, 4000);
}


const CLASE_ESTADO = { "Pendiente": "text-bg-warning", "En proceso": "text-bg-primary", "Completada": "text-bg-success" };
const CLASE_PRIORIDAD = { "Alta": "text-danger fw-semibold", "Media": "text-body", "Baja": "text-secondary" };
const ESTADOS = ["Pendiente", "En proceso", "Completada"];

const idiomaTabla = {
    search: "Buscar:",
    lengthMenu: "Mostrar _MENU_ registros",
    info: "Mostrando _START_ a _END_ de _TOTAL_ registros",
    infoEmpty: "Mostrando 0 de 0 registros",
    infoFiltered: "(filtrado de _MAX_ registros)",
    zeroRecords: "No se encontraron resultados",
    emptyTable: "No hay registros todavía",
    paginate: { first: "Primero", last: "Último", next: "Siguiente", previous: "Anterior" }
};

// Barra de navegación (se pinta dentro de <div id="nav">)
function pintarNav(activa) {
    const usuario = JSON.parse(localStorage.getItem("usuario") || "{}");
    const enlace = (archivo, texto) =>
        `<a class="nav-link ${activa === archivo ? "active fw-semibold" : ""}" href="${archivo}">${texto}</a>`;

    document.getElementById("nav").innerHTML = `
        <nav class="navbar navbar-expand-md navbar-dark bg-primary mb-4">
            <div class="container">
                <a class="navbar-brand" href="index.html">Monitoría · Residencia</a>
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
                    <span class="navbar-toggler-icon"></span>
                </button>
                <div class="collapse navbar-collapse" id="menu">
                    <div class="navbar-nav me-auto">
                        ${enlace("index.html", "Inicio")}
                        ${enlace("tareas.html", "Tareas")}
                        ${enlace("categorias.html", "Categorías")}
                        ${enlace("usuario.html", "Usuarios")}
                    </div>
                    <span class="navbar-text me-3">${escapar(usuario.Nombre || "")}</span>
                    <button class="btn btn-outline-light btn-sm" onclick="cerrarSesion()">Cerrar sesión</button>
                </div>
            </div>
        </nav>`;
}
