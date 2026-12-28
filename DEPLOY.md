# Guía de Despliegue — Kinetik Kanban

## Despliegue activo en producción (Vercel Services — Full-Stack)

Tanto el **frontend (Vite + React)** como el **backend (Express + Prisma + Neon PostgreSQL)** están desplegados juntos en un mismo proyecto de Vercel (`davilavoes-projects/kinetik-kanban`) mediante **Vercel Services (Beta)**, configurado en [vercel.json](vercel.json):

- **URL pública / Producción:** https://kinetik-kanban.vercel.app
- **Health check API:** https://kinetik-kanban.vercel.app/api/health
- **Sincronización en vivo:** en Vercel serverless, cuando Socket.IO no mantiene WebSocket persistente, el frontend activa automáticamente un *smart live-sync fallback* (actualización cada 5 s mientras la pestaña está visible + al recuperar foco).

### Redeploy rápido desde la raíz
```bash
vercel deploy --prod --yes
```

---

## Opción alternativa: Backend dedicado en Render (WebSockets Socket.IO persistentes)

Si en algún momento prefieres WebSockets nativos persistentes para presencia instantánea al milisegundo, el repositorio conserva [render.yaml](render.yaml) para desplegar `backend/` en Render y apuntar el frontend con `VITE_API_URL` y `VITE_SOCKET_URL`.
