# Contexto del Repositorio — Gestor de Campañas de Rol (`daw-proyecto-gestorrol`)

Documento de referencia técnica sobre la arquitectura, el contrato de API, el modelo de datos, el despliegue y las convenciones del proyecto.

---

## 1. Estructura General del Proyecto

```text
daw-proyecto-gestorrol/
├── Anteproyecto.md
├── README.md
├── contexto_repo.md
├── docs/
│   ├── der.md
│   ├── diccionario_datos.md
│   └── api/
│       ├── env-gestor-rol-local.json
│       └── gestor-rol-api.json
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.cjs
│   └── src/
│       ├── index.js
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── campanaController.js
│       │   ├── personajeController.js
│       │   ├── secretoMasterController.js
│       │   └── sesionController.js
│       ├── middlewares/
│       │   ├── authGuard.js
│       │   ├── errorHandler.js
│       │   └── roleGuard.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── campanaRoutes.js
│       │   ├── personajeRoutes.js
│       │   ├── secretoMasterRoutes.js
│       │   └── sesionRoutes.js
│       └── services/
│           ├── authService.js
│           ├── campanaService.js
│           ├── personajeService.js
│           ├── secretoMasterService.js
│           └── sesionService.js
└── frontend/
    ├── .env.example
    ├── .gitignore
    ├── .oxlintrc.json
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── App.css
        ├── index.css
        ├── main.jsx
        ├── assets/
        │   └── icons/
        ├── components/
        │   ├── AsyncStateView.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── SessionAttendancePanel.jsx
        │   └── StatusToast.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── AdminPage.jsx
        │   ├── CampaignDetailPage.jsx
        │   ├── CampaignsPage.jsx
        │   └── LoginPage.jsx
        ├── services/
        │   └── apiClient.js
        └── utils/
            └── apiErrors.js
```

---

## 2. Stack y Scripts Oficiales

### Backend (`/backend`)
* **Tecnologías:** Node.js (ES Modules), Express 5, Prisma ORM 5, MySQL (`mysql2`), JWT (`jsonwebtoken`), `bcrypt`, `cors`.
* **Puerto por defecto:** `4000` en local (`process.env.PORT || 4000`); en Render se asigna puerto dinámico (`10000` en el despliegue actual).
* **Scripts (`backend/package.json`):**
  * `npm run dev`: arranca el servidor en modo escucha (`node --watch src/index.js`).
  * `npm run db:reset`: reinicia migraciones y ejecuta `node prisma/seed.cjs` (`prisma migrate reset --force`).

### Frontend (`/frontend`)
* **Tecnologías:** React 19, React Router DOM 7, Axios, Vite 8, Oxlint.
* **Variables de entorno:** `VITE_API_URL` (definida en `.env.local` o en Render, apuntando a la base `/api/v1` sin hardcodear URLs en el código).
* **Scripts (`frontend/package.json`):**
  * `npm run dev`: servidor de desarrollo con Vite.
  * `npm run build`: compilación de producción.
  * `npm run preview`: previsualización local del build.
  * `npm run lint`: análisis estático con `oxlint`.

---

## 3. Contrato de la API REST (`/api/v1`)

### Prefijos montados en `backend/src/index.js`
* `/api/v1/health` (`GET`): comprobación de estado del servidor (`200 OK`).
* `/api/v1/auth`: registro y login (`authRoutes.js`).
* `/api/v1/campanas`: CRUD de campañas y ruta de control admin (`campanaRoutes.js`).
* `/api/v1/personajes`: CRUD de personajes por campaña e individual (`personajeRoutes.js`).
* `/api/v1/sesiones`: CRUD de sesiones por campaña e individual (`sesionRoutes.js`).
* `/api/v1/secretos-master`: CRUD de secretos del máster por campaña e individual (`secretoMasterRoutes.js`).

### Mapa de Endpoints

#### Autenticación (`/api/v1/auth`)
* `POST /register` — Pública. Registro de usuario.
* `POST /login` — Pública. Devuelve token JWT y datos del usuario (`id`, `email`, `rol`).

#### Campañas (`/api/v1/campanas`) — Todas requieren `authGuard`
* `GET /` — Lista campañas (`200`). Respuesta: `{ message, data: Campana[] }`.
* `POST /` — Crea campaña (`201` / `409` nombre duplicado / `422` validación). Asigna `usuarioId` desde `req.user.id`. Respuesta: `{ message, data: Campana }`.
* `GET /admin/panel` — Protegida con `roleGuard(['admin'])` (`200` / `403`).
* `GET /:id` — Obtiene detalle de campaña (`200` / `400` / `403` Anti-BOLA / `404`). Respuesta: `{ data: Campana }`.
* `PATCH /:id` y `PUT /:id` — Actualiza campaña (`200` / `400` / `403` Anti-BOLA / `404` / `409` / `422`). Respuesta: `{ message, data: Campana }`.
* `DELETE /:id` — Elimina campaña (`200` / `400` / `403` Anti-BOLA / `404`). Respuesta: `{ message }`.

#### Personajes (`/api/v1/personajes`) — Todas requieren `authGuard`
* `GET /campana/:campanaId` y `POST /campana/:campanaId`
* `GET /:id`, `PATCH /:id`, `PUT /:id`, `DELETE /:id`

#### Sesiones (`/api/v1/sesiones`) — Todas requieren `authGuard`
* `GET /campana/:campanaId` — Lista sesiones de una campaña.
* `POST /campana/:campanaId` — Crea una sesión dentro de una campaña.
* `GET /:id` — Obtiene sesión por ID.
* `PATCH /:id` y `PUT /:id` — Actualiza sesión por ID.
* `DELETE /:id` — Elimina sesión por ID.

#### Secretos del Máster (`/api/v1/secretos-master`) — Todas requieren `authGuard` (Alcance Futuro)
* `GET /campana/:campanaId` y `POST /campana/:campanaId`
* `GET /:id`, `PATCH /:id`, `PUT /:id`, `DELETE /:id`

### Formato de Respuestas y Errores (RFC 9457)
* **Éxito:** objetos JSON con `{ message?, data }` (en listados `data` es un array; en detalle/creación `data` es el objeto).
* **Errores HTTP:** siguen la estructura RFC 9457 (`type`, `title`, `status`, `detail`, `instance`, `timestamp`, y opcionalmente `errors: [{ field, message }]` en validaciones `422`).
* **Enmascarado en producción:** `errorHandler.js` registra el error completo en servidor (`console.error`) y oculta detalles internos de Prisma/BD en respuestas `5xx` cuando `NODE_ENV=production`.
* **Seguridad Anti-BOLA:** los recursos pertenecen a un `usuarioId` en `Campana`; solo el propietario (`campana.usuarioId === req.user.id`) o un usuario con `rol === 'admin'` puede consultar detalles, editar o eliminar.

---

## 4. Modelo de Datos (`backend/prisma/schema.prisma`)

* **`Usuario` (`usuario`):** `id`, `email` (único), `password` (hash bcrypt), `rol` (`"user"` por defecto o `"admin"`). Relación 1:N con `Campana`.
* **`Campana` (`campana`):** `id`, `usuarioId` (FK), `nombre` (único, máx. 100), `sistemaJuego` (defecto `'D&D 5.5'`), `descripcion?`, `fechaInicio`, `esPublico` (defecto `false`).
* **`Sesion` (`sesion`):** `id`, `campanaId` (FK), `numeroSesion`, `fecha`, `resumen?`, `eventosPrincipales?`.
* **`Personaje` (`personaje`):** `id`, `campanaId` (FK), `nombreJugador`, `nombrePj`, `clase`, `nivel` (defecto `1`).
* **`AsistenciaSesion` (`asistencia_sesion` — Relación M:N):** PK compuesta `[personajeId, sesionId]`, atributo propio `presente` (`Boolean`, defecto `true`).
* **Entidades de ampliación (Milestone Futuro):** `Pnj` (`pnj`), `Localizacion` (`localizacion`), `ObjetoTrama` (`objeto_trama`), `SecretoMaster` (`secreto_master`), `SesionPnj` (`sesion_pnj`).

---

## 5. Convenciones del Frontend (`/frontend/src`)

* **Nomenclatura de archivos:**
  * Componentes y páginas React: `PascalCase` con extensión `.jsx` (ej. `AsyncStateView.jsx`, `ProtectedRoute.jsx`, `SessionAttendancePanel.jsx`, `StatusToast.jsx`, `AdminPage.jsx`, `CampaignDetailPage.jsx`, `CampaignsPage.jsx`, `LoginPage.jsx`).
  * Servicios, clientes HTTP y utilidades: `camelCase` con extensión `.js` (ej. `apiClient.js`, `apiErrors.js`).
* **Cliente HTTP (`src/services/apiClient.js`):** instancia centralizada de Axios configurada con `import.meta.env.VITE_API_URL`, interceptor de petición que adjunta `Authorization: Bearer <token>` e interceptor de respuesta que limpia sesión y redirige a `/login?expired=true` ante errores `401`.
* **Gestión de sesión (`src/context/AuthContext.jsx`):** expone `user`, `token`, `isAuthenticated`, `isAdmin`, `login` y `logout`.
* **Protección de rutas (`src/components/ProtectedRoute.jsx`):** envuelve rutas privadas y restringe acceso según autenticación y rol.
* **Asistencia M:N (`src/components/SessionAttendancePanel.jsx`):** gestión reactiva de asistencia por sesión vinculada a personajes y atributos propios.
* **Estados asíncronos (`src/components/AsyncStateView.jsx` y `src/components/StatusToast.jsx`):** encapsulan carga, reintento, vacíos, notificaciones toast y mapeo de errores RFC 9457 (`src/utils/apiErrors.js`).

---

## 6. Despliegue Cloud y Flujo Git

* **Render (Producción):**
  * Frontend: `daw-gestorrol-web` (Static Site con *rewrite* `/*` -> `/index.html`).
  * Backend: `daw-proyecto-gestorrol` (Web Service conectado a GitHub con auto-deploy).
* **`main`:** rama estable de producción / entregas de hito (`v0.3.0-mvp`).
* **`develop`:** rama de integración entre fases.
* **`feature/*`:** ramas de trabajo por bloque funcional integradas en `develop` mediante merges con commit descriptivo siguiendo *Conventional Commits* (`feat:`, `fix:`, `docs:`, `chore:`).