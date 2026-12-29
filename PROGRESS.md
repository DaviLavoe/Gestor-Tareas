# PROGRESS.md — Gestor de Tareas Kanban (Kinetik)

Proyecto Full-Stack Kanban con autenticación segura, colaboración en tiempo real (Socket.IO), PostgreSQL en **Neon** (`wild-fog-12455876` / `org-broad-cake-64790125`) y la funcionalidad diferenciadora **Live Focus Capsule & Flow Radar**.

---

## Arquitectura y Reglas Activas

- **Backend (`backend/`)**: `routes -> middlewares -> controllers -> services -> repositories -> prisma`.
  - Validación estricta con **Zod** en `body`, `query` y `params`.
  - Respuestas estandarizadas `{ success, data, meta }` / `{ success: false, error: { code, message, details? } }`.
  - Middleware global centralizado de errores (`error.middleware.ts`).
  - Control de acceso/propiedad en **todas** las consultas (owner o miembro explícito del tablero; solo owner elimina tablero o gestiona miembros).
  - DTOs explícitos (`SAFE_USER_SELECT`) que nunca exponen `passwordHash`.
- **Frontend (`frontend/`)**: *Feature-based architecture* (`features/auth`, `features/boards`, `features/tasks`, `features/focus`) separando UI visual de hooks, servicios y estado.
- **Diseño & UX**: Tokens cálidos y minimalistas (`emilkowalski/skills`, `impeccable`, `taste-skill`, `ponytail`), `tabular-nums`, `ease-out` < 220ms, fechas relativas -> absolutas tras 7 días, `Intl.PluralRules`.

---

## Estado de Módulos

| Módulo | Estado | Notas |
| --- | --- | --- |
| Neon PostgreSQL Setup | ✅ Completado | Proyecto `wild-fog-12455876` vinculado, MCP configurado, `prisma db push` sincronizado |
| Root Config & `PROGRESS.md` | ✅ Completado | `.gitignore`, `.env.example`, `package.json`, `neon.ts` |
| Backend Core (`config`, `middlewares`, `utils`) | ✅ Completado | `env.ts`, `prisma.ts` (resiliencia cold-start Neon: `connect_timeout=15` + `withDbRetry`), `cors.ts`, `auth`, `validate`, `error`, `notFound` |
| Backend Realtime (`socket.server`, `socket.auth`, `board.events`) | ✅ Completado | Rooms por `boardId`, presencia en vivo, aviso de edición simultánea |
| Backend Auth (`modules/auth`) | ✅ Completado | Register, login, profile (bcrypt + JWT, sin `passwordHash`) |
| Backend Boards (`modules/boards`) | ✅ Completado | CRUD, columnas por defecto, invitación/remoción de miembros |
| Backend Columns (`modules/columns`) | ✅ Completado | CRUD y límites WIP |
| Backend Tasks (`modules/tasks`) | ✅ Completado | CRUD, filtros, transacción drag & drop, `TaskTransition`, `TaskDependency` |
| Backend Focus & Flow Radar (`modules/focus`) | ✅ Completado | Live Focus Capsule (start/stop/acumulado) + radar de flujo |
| Frontend Shared (`api`, `components`, `hooks`, `utils`) | ✅ Completado | `httpClient`, `socketClient`, UI primitives, fechas relativas/plurales |
| Frontend Auth (`features/auth`) | ✅ Completado | Login/Registro editorial con persistencia de sesión |
| Frontend Boards (`features/boards`) | ✅ Completado | Drawer móvil deslizable, header compacto responsive, presencia en vivo, equipo, `useBoardRealtime` (refs estables + smart fallback) |
| Frontend Tasks & DnD (`features/tasks`) | ✅ Completado | `@dnd-kit`, tira móvil de salto entre columnas con *scroll-snap*, filtros colapsables con contador reconciliado, tarjetas elevadas y bottom-sheets |
| Frontend Focus Capsule & Flow Radar (`features/focus`) | ✅ Completado | Barra flotante en vivo optimista, drawer Flow Radar, `TaskAgingBadge` |
| E2E Verification (Playwright) | ✅ Completado | `1 passed (41.8s)` — Auth, Board, Tasks, Filtros, DnD, Focus Capsule, Flow Radar, Bloqueadores, 403 Ownership, Realtime Socket.IO y 0 leaks |
| Deploy Readiness (Vercel + Render) | ✅ Completado | Full-stack desplegado en `https://kinetik-kanban.vercel.app` con **Vercel Services** (Vite + Express + Prisma/Neon, fallback de sincronización en vivo activo). `render.yaml` disponible si se desea WebSockets dedicados. |

---

## Endpoints REST

| Método | Ruta | Auth | Descripción | Estado |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | No | Estado del servidor | ✅ |
| POST | `/api/auth/register` | No | Registro de usuario | ✅ |
| POST | `/api/auth/login` | No | Inicio de sesión (JWT) | ✅ |
| GET | `/api/auth/me` | Sí | Perfil autenticado | ✅ |
| GET | `/api/boards` | Sí | Listar tableros propios o compartidos | ✅ |
| POST | `/api/boards` | Sí | Crear tablero con columnas por defecto | ✅ |
| GET | `/api/boards/:boardId` | Sí | Obtener tablero completo | ✅ |
| PATCH | `/api/boards/:boardId` | Sí | Actualizar tablero (owner/editor) | ✅ |
| DELETE | `/api/boards/:boardId` | Sí | Eliminar tablero (solo owner) | ✅ |
| POST | `/api/boards/:boardId/members` | Sí | Invitar colaborador por email (solo owner) | ✅ |
| DELETE | `/api/boards/:boardId/members/:memberUserId` | Sí | Remover colaborador (solo owner) | ✅ |
| POST | `/api/boards/:boardId/columns` | Sí | Crear columna (owner/editor) | ✅ |
| PATCH | `/api/boards/:boardId/columns/:columnId` | Sí | Actualizar columna / WIP limit | ✅ |
| DELETE | `/api/boards/:boardId/columns/:columnId` | Sí | Eliminar columna | ✅ |
| GET | `/api/boards/:boardId/tasks` | Sí | Listar tareas con filtros | ✅ |
| POST | `/api/boards/:boardId/tasks` | Sí | Crear tarea | ✅ |
| PATCH | `/api/boards/:boardId/tasks/:taskId` | Sí | Editar tarea / asignar | ✅ |
| PATCH | `/api/boards/:boardId/tasks/:taskId/move` | Sí | Mover / reordenar tarea (drag & drop) | ✅ |
| DELETE | `/api/boards/:boardId/tasks/:taskId` | Sí | Eliminar tarea | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/dependencies` | Sí | Añadir bloqueador | ✅ |
| DELETE | `/api/boards/:boardId/tasks/:taskId/dependencies/:blockerTaskId` | Sí | Quitar bloqueador | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/focus/start` | Sí | Iniciar Live Focus Capsule | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/focus/stop` | Sí | Detener Live Focus Capsule | ✅ |
| GET | `/api/boards/:boardId/radar` | Sí | Obtener métricas Flow Radar | ✅ |

---

## Ejecución Local

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000/api/health`
- **Comando único:** `npm run dev`
- **Pruebas E2E:** `npx --prefix e2e playwright test --config e2e/playwright.config.ts`
