# Guía de Despliegue — Kinetik Kanban

## Despliegue activo en producción (Vercel Services — Full-Stack)

Tanto el **frontend (Vite + React)** como el **backend (Express + Prisma + Neon PostgreSQL)** están desplegados juntos en un mismo proyecto de Vercel (`davilavoes-projects/kinetik-kanban`) mediante **Vercel Services (Beta)**, configurado en [vercel.json](vercel.json):

- **URL pública / Producción:** https://kinetik-kanban.vercel.app
- **Health check API:** https://kinetik-kanban.vercel.app/api/health
- **Sincronización en vivo:** en Vercel serverless, cuando Socket.IO no mantiene WebSocket persistente, el frontend activa automáticamente un *smart live-sync fallback* (actualización cada 5 s mientras la pestaña está visible + al recuperar foco).

---

## Paso 1: Sincronizar el nuevo esquema Prisma en Neon PostgreSQL

Esta actualización añade `passwordHash` opcional, `googleId`, `avatarUrl`, `isArchived`, `archivedAt` y los nuevos modelos `Subtask`, `TaskComment`, `BoardLabel`, `TaskLabel` y `Notification`.

Antes de desplegar a producción, ejecuta con tu `DATABASE_URL` de Neon configurada:

```bash
npm run db:generate
npm run db:push
```

---

## Paso 2: Configurar Inicio de Sesión con Google (OAuth 2.0)

El login con Google funciona tanto en local como en producción **en cuanto agregues tu `GOOGLE_CLIENT_ID`**:

1. Ingresa a [Google Cloud Console — Credenciales](https://console.cloud.google.com/apis/credentials) y crea o selecciona un proyecto gratuito.
2. Configura la **Pantalla de consentimiento de OAuth**:
   - Tipo de usuario: **Externo**.
   - Nombre de la app: `Kinetik Kanban`, correo de soporte: tu Gmail.
   - Alcances mínimos: `openid`, `email`, `profile`.
3. Ve a **Credenciales → + Crear credenciales → ID de cliente de OAuth**.
   - Tipo de aplicación: **Aplicación web**.
   - En **Orígenes autorizados de JavaScript**, agrega:
     - `http://localhost:5173`
     - `https://kinetik-kanban.vercel.app`
   - *(No necesitas URI de redireccionamiento porque usamos Google Identity Services en modo popup / ID Token).*
4. El **ID de cliente** ya está configurado como valor por defecto (`949987505281-gsmc7icv7r71b5599m09cof9gg6q3731.apps.googleusercontent.com`) y también puedes sobrescribirlo mediante variables de entorno:
   - **Local (`.env`)**:
     ```env
     GOOGLE_CLIENT_ID="949987505281-gsmc7icv7r71b5599m09cof9gg6q3731.apps.googleusercontent.com"
     VITE_GOOGLE_CLIENT_ID="949987505281-gsmc7icv7r71b5599m09cof9gg6q3731.apps.googleusercontent.com"
     ```
   - **Vercel (Settings → Environment Variables)**:
     Agrega `GOOGLE_CLIENT_ID` (y opcionalmente `VITE_GOOGLE_CLIENT_ID`) para *Production* y *Preview* si deseas usar otro proyecto OAuth.

---

## Redeploy rápido desde la raíz

```bash
vercel deploy --prod --yes
```

---

## Opción alternativa: Backend dedicado en Render (WebSockets Socket.IO persistentes)

Si en algún momento prefieres WebSockets nativos persistentes para presencia instantánea al milisegundo, el repositorio conserva [render.yaml](render.yaml) para desplegar `backend/` en Render y apuntar el frontend con `VITE_API_URL` y `VITE_SOCKET_URL`.
