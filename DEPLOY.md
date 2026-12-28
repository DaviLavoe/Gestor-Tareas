# Guía de Despliegue — Kinetik Kanban

Arquitectura recomendada para producción (con soporte completo de **Socket.IO** en tiempo real):

- **Base de datos:** Neon PostgreSQL (ya vinculada: proyecto `wild-fog-12455876`).
- **Backend (`backend/`):** Render o Railway (Node.js persistente para WebSockets).
- **Frontend (`frontend/`):** Vercel (React + Vite SPA con [frontend/vercel.json](frontend/vercel.json)).

---

## 1. Desplegar el Backend (Render)

1. Sube este repositorio a GitHub.
2. En [Render](https://render.com) → **New + → Blueprint** (o **Web Service**) y selecciona el repositorio.
   - Si usas **Blueprint**, Render leerá automáticamente [render.yaml](render.yaml).
   - Si lo creas manualmente:
     - **Root Directory:** `backend`
     - **Build Command:** `npm install && npm run prisma:generate && npm run build`
     - **Start Command:** `npm start`
     - **Health Check Path:** `/api/health`
3. Configura las variables de entorno:
   - `NODE_ENV=production`
   - `JWT_EXPIRES_IN=7d`
   - `DATABASE_URL` → copia el valor desde tu `.env.local` o Neon Console.
   - `JWT_SECRET` → genera una clave aleatoria segura (mínimo 32 caracteres).
   - `CLIENT_URL` → inicialmente pon tu URL de Vercel (o sepáralas con comas si usas varios dominios, ej: `https://tu-app.vercel.app,https://otro-dominio.com`).
4. Verifica que `https://<tu-backend>/api/health` responda `{"success":true,"data":{"status":"ok",...}}`.

---

## 2. Desplegar el Frontend (Vercel)

1. En [Vercel](https://vercel.com) → **Add New → Project** e importa el mismo repositorio.
2. Configura el proyecto:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Añade estas variables de entorno en Vercel (**Environment Variables**):
   - `VITE_API_URL=https://<tu-backend>/api`
   - `VITE_SOCKET_URL=https://<tu-backend>`
4. Haz clic en **Deploy**.
   - El archivo [frontend/vercel.json](frontend/vercel.json) ya incluye el rewrite SPA para que recargar `/auth` u otras rutas no devuelva `404`.

---

## 3. Conectar CORS y verificar

1. Copia tu URL final de Vercel (ej: `https://kinetik-kanban.vercel.app`).
2. En Render/Railway, actualiza `CLIENT_URL` con esa URL exacta (sin barra final, o varias separadas por coma) y guarda para que el servicio reinicie.
3. Abre tu URL de Vercel, crea una cuenta o inicia sesión y comprueba que:
   - El tablero cargue datos desde Neon.
   - La presencia (`en vivo`) y la sincronización en tiempo real funcionen entre dos pestañas.
