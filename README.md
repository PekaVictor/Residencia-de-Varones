# Monitoría – Residencia de Varones

Aplicación web full-stack para administrar las tareas de monitoría de la Residencia de Varones. Permite iniciar sesión, gestionar usuarios, categorías y tareas (con prioridad y estado) y ver una gráfica de resumen.

**Demo en vivo:** _(pega aquí el link de tu demo)_
**Video explicativo:** _(pega aquí el link de tu video)_

---

## Tecnologías

| Capa | Tecnología |
|------|------------|
| Frontend | HTML, CSS y JavaScript (carpeta `public/`) |
| Backend | Node.js + Express |
| Base de datos | Microsoft SQL Server (paquete `mssql`) |
| Autenticación | JSON Web Tokens (`jsonwebtoken`) |
| Configuración | Variables de entorno (`dotenv`) |

## Funcionalidades

- Inicio de sesión con autenticación JWT.
- CRUD de **usuarios**, **categorías** y **tareas**.
- Prioridades (Alta, Media, Baja) y estados (Pendiente, En proceso, Completada) para las tareas.
- Validación de integridad: no permite borrar registros relacionados con otros datos.
- Gráfica de resumen de tareas.

## Estructura del proyecto

```
Residencia-de-Varones/
├── public/              # Frontend
│   ├── login.html
│   ├── index.html
│   ├── tareas.html
│   ├── categorias.html
│   ├── usuario.html
│   ├── grafica.html
│   └── common.js
├── base_de_datos.sql    # Script para crear la base de datos y tablas
├── server.js            # API REST con Express
├── package.json
├── .env.example         # Plantilla de variables de entorno
└── README.md
```

## Requisitos previos

- [Node.js](https://nodejs.org/) 18 o superior
- Microsoft SQL Server (Express o Developer) y SQL Server Management Studio (SSMS)
- Autenticación SQL habilitada (usuario `sa` o similar)

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/PekaVictor/Residencia-de-Varones.git
cd Residencia-de-Varones
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Crear la base de datos

1. Abre SSMS y conéctate a tu servidor.
2. Abre el archivo `base_de_datos.sql` y ejecútalo completo.
3. Se creará la base de datos `ResidenciaDB` con sus tablas (`Usuarios`, `Categorias`, `Tareas`).

### 4. Configurar las variables de entorno

Copia la plantilla y edítala con tus datos:

```bash
copy .env.example .env      # Windows
# cp .env.example .env      # macOS / Linux
```

Contenido del `.env`:

```
DB_USER=sa
DB_PASSWORD=tu_password
DB_SERVER=localhost
DB_NAME=ResidenciaDB
JWT_SECRET=una_clave_larga_inventada
```

> El archivo `.env` está en `.gitignore`, así que tus credenciales nunca se suben a GitHub.

### 5. Iniciar el servidor

```bash
node server.js
```

Deberías ver `injected env (5) from .env` y el mensaje de que la API está corriendo.

### 6. Abrir la aplicación

Entra en el navegador a:

```
http://localhost:5000/login.html
```

## Usuario de prueba

| Campo | Valor |
|-------|-------|
| Correo | `victor@example.com` |
| Contraseña | `1234` |

_(Si tu usuario de prueba tiene otra contraseña, cámbiala aquí.)_

## Capturas de pantalla


```
<img width="1460" height="898" alt="Usuarios" src="https://github.com/user-attachments/assets/517887e2-4f39-4485-96f6-bfd8273c8b3a" />
<img width="1448" height="898" alt="RegistroDeTareas" src="https://github.com/user-attachments/assets/0c225ac2-8caa-479e-b9d0-ed87f80124b2" />
<img width="418" height="382" alt="Login" src="https://github.com/user-attachments/assets/8a8f9547-0da7-4519-8643-b318b68b0e44" />
<img width="1444" height="904" alt="Inicio" src="https://github.com/user-attachments/assets/9b98f8b4-a529-429d-9d93-ad0c9239f103" />
<img width="1461" height="893" alt="Categoria" src="https://github.com/user-attachments/assets/0dd7ada8-e7c3-4b65-8bbf-d7eec4bb68a6" />


```

## Solución de problemas

- **`Login failed for user 'sa'`**: la contraseña de `DB_PASSWORD` en tu `.env` no coincide con la de tu SQL Server. Recuerda que distingue mayúsculas y minúsculas. Reinicia el servidor después de editar el `.env`.
- **`injected env (0)`**: el `.env` no está en la raíz del proyecto (junto a `server.js`).
- **No conecta a la base de datos**: verifica que SQL Server esté corriendo y que la autenticación SQL esté habilitada.

## Autor

**Victor Elias Cocom Polanco**
Ingeniería en Sistemas Computacionales – Universidad de Navojoa (UNAV)
GitHub: [@PekaVictor](https://github.com/PekaVictor)
