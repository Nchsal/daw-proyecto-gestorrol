# daw-proyecto-gestorrol

Plataforma web especializada en la gestión centralizada de campañas de rol, diseñada para optimizar el trabajo de los Directores de Juego y mejorar la inmersión y organización de los jugadores.

## 📋 Información del Proyecto
- **Módulo:** Proyecto Intermodular (0379 · PIDW2) — 2º DAW Virtual
- **Centro:** CIFP Avilés (Curso 2026/2027)
- **Autor/a:** Ignacio Salván Meana
- **Tablero Kanban:** [Acceso al Tablero en GitHub Projects](https://github.com/users/Nchsal/projects/1)

---

## 🌐 Despliegue en Producción (HTTPS)
- **Frontend (Static Site):** `https://daw-gestorrol-web.onrender.com`
- **Backend API (Web Service):** `https://daw-proyecto-gestorrol.onrender.com`
- **Healthcheck:** `https://daw-proyecto-gestorrol.onrender.com/api/v1/health`
- **Base de Datos:** MySQL cloud gestionado (TiDB Cloud) con migraciones y seeders ejecutados
- **Regla SPA:** *rewrite* `/*` -> `/index.html` para recarga directa de rutas internas

---

## 🚀 Stack Tecnológico
- **Base de Datos:** MySQL (Normalizada en 3FN)
- **Backend:** Node.js con Express 5, Prisma ORM 5, JWT (`Bearer`) y control de roles / Anti-BOLA
- **Frontend:** React 19, Vite 8, React Router DOM 7, Axios y Oxlint
- **Despliegue / Cloud:** Render (auto-deploy en `On Commit`, CORS restringido al dominio del frontend y `NODE_ENV=production`)

---

## 🛠️ Puesta en Marcha y Regeneración de la Base de Datos

Para reconstruir la persistencia y la base de datos desde cero aplicando las migraciones de Prisma y los seeders robustos (incluyendo usuarios demo y datos masivos):

```bash
cd backend
npm run db:reset
```

---

## 📂 Documentación del Hito 1
- **Anteproyecto Funcional:** Consulta el documento completo en [Anteproyecto.md](Anteproyecto.md).

## 📂 Documentación del Hito 2
- **Modelo de Datos (DER):** Diagrama técnico disponible en [docs/der.md](docs/der.md).
- **Diccionario de Datos y 3FN:** Especificación relacional detallada y justificación de normalización en [docs/diccionario_datos.md](docs/diccionario_datos.md).
- **Colección de Pruebas API (Thunder Client):** Exportación de peticiones y aserciones en [docs/api/gestor-rol-api.json](docs/api/gestor-rol-api.json).
- **Entorno Local de Thunder Client:** Variables de entorno configuradas en [docs/api/env-gestor-rol-local.json](docs/api/env-gestor-rol-local.json).

## 📂 Documentación del Hito 3
- **Contexto del repositorio:** Arquitectura, mapa de endpoints, modelo de datos y convenciones del proyecto en [./contexto_repo.md](./contexto_repo.md)
- **Variables de entorno del frontend:** Plantilla en frontend/.env.example (`VITE_API_URL`)

### Pruebas de API en local
1. Asegúrate de tener MySQL activo y el backend arrancado (`cd backend && npm run dev`).
2. En Thunder Client, selecciona el entorno **GestorRol - Local** (o importa [docs/api/env-gestor-rol-local.json](docs/api/env-gestor-rol-local.json) y [docs/api/gestor-rol-api.json](docs/api/gestor-rol-api.json)) y ejecuta primero el login para guardar los tokens en las variables del entorno.

---
