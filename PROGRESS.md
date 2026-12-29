# PROGRESS.md — Gestor de Tareas Kanban (Kinetik)

Proyecto Full-Stack Kanban con autenticación segura (correo + Google OAuth 2.0), colaboración en tiempo real (Socket.IO), PostgreSQL en **Neon** (`wild-fog-12455876` / `org-broad-cake-64790125`) y la funcionalidad diferenciadora **Live Focus Capsule & Flow Radar**.

---

## Arquitectura y Reglas Activas

- **Backend (`backend/`)**: `routes -> middlewares -> controllers -> services -> repositories -> prisma`.
  - Validación estricta con **Zod** en `body`, `query` y `params`.
  - Respuestas estandarizadas `{ success, data, meta }` / `{ success: false, error: { code, message, details? } }`.
  - Middleware global centralizado de errores (`error.middleware.ts`).
  - Control de acceso/propiedad en **todas** las consultas (owner o miembro explícito del tablero; solo owner elimina tablero o gestiona miembros/roles).
  - DTOs explícitos (`SAFE_USER_SELECT`) que nunca exponen `passwordHash` ni `googleId`.
- **Frontend (`frontend/`)**: *Feature-based architecture* (`features/auth`, `features/boards`, `features/tasks`, `features/focus`, `features/notifications`) separando UI visual de hooks, servicios y estado.
- **Diseño & UX**: Tokens cálidos y minimalistas + Modo Oscuro (*Warm Obsidian*), `tabular-nums`, `ease-out` < 220ms, fechas relativas -> absolutas tras 7 días, `Intl.PluralRules`.

---

## Estado de Módulos

| Módulo | Estado | Notas |
| --- | --- | --- |
| Neon / PostgreSQL Setup | ✅ Completado | Esquema actualizado con `googleId`, `avatarUrl`, `isArchived`, `Subtask`, `TaskComment`, `BoardLabel`, `TaskLabel`, `Notification` y `PasswordResetCode`. Sincronizado en local (`prisma db push`). |
| Root Config & `PROGRESS.md` | ✅ Completado | `.gitignore`, `.env.example` (con `GOOGLE_CLIENT_ID`, `SMTP_*`, `RESEND_API_KEY`), `package.json`, `neon.ts` |
| Backend Core (`config`, `middlewares`, `utils`) | ✅ Completado | `env.ts`, `prisma.ts`, `mailer.ts` (Gmail SMTP + Resend + fallback seguro dev), Helmet COOP `same-origin-allow-popups`, `cors.ts`, `auth`, `validate`, `error`, `notFound` |
| Backend Realtime (`socket.server`, `socket.auth`, `board.events`) | ✅ Completado | Rooms por `boardId` y por `userId` (`emitUserEvent` para notificaciones en vivo), presencia, edición simultánea y nuevos eventos de columnas/etiquetas/comentarios/archivado |
| Backend Auth (`modules/auth`) | ✅ Completado | Register, login (aviso claro si cuenta es Google), profile, `GET /providers`, `POST /google`, recuperación y actualización de contraseña con código OTP de 6 dígitos (`forgot-password`, `reset-password`, `password/request-code`, `password/update`) |
| Backend Notifications (`modules/notifications`) | ✅ Completado | Listado, conteo de no leídas, marcar leída y marcar todas leídas; dispara en invitación, cambio de rol, asignación, bloqueador resuelto y `@mención` |
| Backend Boards (`modules/boards`) | ✅ Completado | CRUD, 4 plantillas (`KANBAN`, `SCRUM`, `STUDY`, `ROADMAP`), etiquetas por defecto, invitación, actualización de roles (`PATCH /members/:memberUserId`), CRUD de etiquetas (`labels`) |
| Backend Columns (`modules/columns`) | ✅ Completado | CRUD, límites WIP y `PATCH /reorder` transaccional (registrado antes de `/:columnId`) |
| Backend Tasks (`modules/tasks`) | ✅ Completado | CRUD, filtros (incluyendo `labelId` e `includeArchived`), drag & drop, archivado masivo (`archive-completed`), `Subtask`, `TaskLabel`, `TaskComment` + `@menciones`, historial `activity`, `TaskDependency` |
| Backend Focus & Flow Radar (`modules/focus`) | ✅ Completado | Live Focus Capsule (start/stop/acumulado) + radar de flujo + `analytics` (tasa de finalización, tiempo medio, barras por columna/prioridad, ranking de enfoque), excluyendo archivadas de alertas activas |
| Frontend Shared (`api`, `components`, `hooks`, `utils`) | ✅ Completado | `httpClient`, `socketClient`, `theme.store` (Modo Oscuro persistente), `Avatar` con soporte de foto de Google (`avatarUrl`) y fallback a iniciales |
| Frontend Auth (`features/auth`) | ✅ Completado | Login/Registro + `GoogleSignInButton` + `ForgotPasswordForm` (2 pasos con OTP) + `ChangePasswordModal` (autenticado, sidebar y `Ctrl+K`) + toggle de modo oscuro |
| Frontend Boards & Workspace (`features/boards`) | ✅ Completado | Selector de 4 plantillas, editor inline de roles en `InviteMemberModal`, `BoardHeader` con cambio de vista (**Kanban / Calendario / Tabla**), campana de notificaciones, toggle Modo Oscuro, paleta rápida `Ctrl/Cmd+K` |
| Frontend Tasks & DnD (`features/tasks`) | ✅ Completado | Drag & drop de tareas y columnas (`col:` collision isolation), menú de columna (renombrar, mover izq/der, archivar completadas), `TaskCalendarView`, `TaskTableView`, `TaskDetailModal` en 3 pestañas (**Detalles / Subtareas / Actividad**), toggle optimista de subtareas, etiquetas y archivado/restauración |
| Frontend Notifications (`features/notifications`) | ✅ Completado | `NotificationsPopover` en tiempo real con Socket.IO y navegación directa a tablero/tarea |
| Frontend Focus Capsule & Flow Radar (`features/focus`) | ✅ Completado | `FlowRadarDrawer` con pestañas **Alertas / Analíticas**, **Ranking de Enfoque** y exportación UTF-8 BOM **Exportar CSV** (`exportBoardCsv.ts`) |
| E2E Verification (Playwright) | ✅ Completado | `3 passed` — Suite original + nuevas funciones + recuperación y actualización de contraseña con código de 6 dígitos (0 leaks de `passwordHash` / `googleId` / `codeHash`) |
| Deploy Readiness (Vercel + Render) | ✅ Completado | Producción en `https://kinetik-kanban.vercel.app`. Ver [DEPLOY.md](DEPLOY.md) para configurar `SMTP_USER` y `SMTP_PASS` de Gmail y ejecutar `prisma db push`. |

---

## Endpoints REST

| Método | Ruta | Auth | Descripción | Estado |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | No | Estado del servidor (`?db=1` verifica DB) | ✅ |
| GET | `/api/auth/providers` | No | Disponibilidad y `googleClientId` público para Google Sign-In | ✅ |
| POST | `/api/auth/register` | No | Registro de usuario | ✅ |
| POST | `/api/auth/login` | No | Inicio de sesión (JWT) | ✅ |
| POST | `/api/auth/google` | No | Inicio de sesión / registro / vinculación con Google ID Token | ✅ |
| POST | `/api/auth/forgot-password` | No | Enviar código OTP de 6 dígitos para recuperar contraseña | ✅ |
| POST | `/api/auth/reset-password` | No | Verificar código OTP y establecer nueva contraseña | ✅ |
| POST | `/api/auth/password/request-code` | Sí | Enviar código OTP de 6 dígitos al correo de la sesión actual | ✅ |
| POST | `/api/auth/password/update` | Sí | Verificar código OTP y actualizar contraseña autenticado | ✅ |
| GET | `/api/auth/me` | Sí | Perfil autenticado | ✅ |
| GET | `/api/notifications` | Sí | Listar notificaciones y conteo de no leídas | ✅ |
| POST | `/api/notifications/read-all` | Sí | Marcar todas las notificaciones como leídas | ✅ |
| PATCH | `/api/notifications/:notificationId/read` | Sí | Marcar una notificación como leída | ✅ |
| GET | `/api/boards` | Sí | Listar tableros propios o compartidos | ✅ |
| POST | `/api/boards` | Sí | Crear tablero con plantilla (`KANBAN`, `SCRUM`, `STUDY`, `ROADMAP`) | ✅ |
| GET | `/api/boards/:boardId` | Sí | Obtener tablero completo (incluye etiquetas) | ✅ |
| PATCH | `/api/boards/:boardId` | Sí | Actualizar tablero (owner/editor) | ✅ |
| DELETE | `/api/boards/:boardId` | Sí | Eliminar tablero (solo owner) | ✅ |
| POST | `/api/boards/:boardId/members` | Sí | Invitar colaborador por email (solo owner) | ✅ |
| PATCH | `/api/boards/:boardId/members/:memberUserId` | Sí | Cambiar rol (`EDITOR`/`VIEWER`, solo owner) | ✅ |
| DELETE | `/api/boards/:boardId/members/:memberUserId` | Sí | Remover colaborador (solo owner) | ✅ |
| POST | `/api/boards/:boardId/labels` | Sí | Crear etiqueta de tablero | ✅ |
| DELETE | `/api/boards/:boardId/labels/:labelId` | Sí | Eliminar etiqueta de tablero | ✅ |
| POST | `/api/boards/:boardId/columns` | Sí | Crear columna (owner/editor) | ✅ |
| PATCH | `/api/boards/:boardId/columns/reorder` | Sí | Reordenar columnas (transacción) | ✅ |
| PATCH | `/api/boards/:boardId/columns/:columnId` | Sí | Actualizar columna / título / WIP limit | ✅ |
| DELETE | `/api/boards/:boardId/columns/:columnId` | Sí | Eliminar columna | ✅ |
| GET | `/api/boards/:boardId/tasks` | Sí | Listar tareas con filtros (`labelId`, `includeArchived`, etc.) | ✅ |
| POST | `/api/boards/:boardId/tasks` | Sí | Crear tarea | ✅ |
| POST | `/api/boards/:boardId/tasks/archive-completed` | Sí | Archivar tareas de columnas completadas | ✅ |
| PATCH | `/api/boards/:boardId/tasks/:taskId` | Sí | Editar tarea / asignar / archivar / restaurar | ✅ |
| PATCH | `/api/boards/:boardId/tasks/:taskId/move` | Sí | Mover / reordenar tarea (drag & drop) | ✅ |
| DELETE | `/api/boards/:boardId/tasks/:taskId` | Sí | Eliminar tarea | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/dependencies` | Sí | Añadir bloqueador | ✅ |
| DELETE | `/api/boards/:boardId/tasks/:taskId/dependencies/:blockerTaskId` | Sí | Quitar bloqueador | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/subtasks` | Sí | Crear subtarea | ✅ |
| PATCH | `/api/boards/:boardId/tasks/:taskId/subtasks/:subtaskId` | Sí | Editar / marcar subtarea | ✅ |
| DELETE | `/api/boards/:boardId/tasks/:taskId/subtasks/:subtaskId` | Sí | Eliminar subtarea | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/labels` | Sí | Asignar etiqueta a tarea | ✅ |
| DELETE | `/api/boards/:boardId/tasks/:taskId/labels/:labelId` | Sí | Quitar etiqueta de tarea | ✅ |
| GET | `/api/boards/:boardId/tasks/:taskId/activity` | Sí | Obtener comentarios e historial de movimientos | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/comments` | Sí | Publicar comentario (detecta `@menciones`) | ✅ |
| DELETE | `/api/boards/:boardId/tasks/:taskId/comments/:commentId` | Sí | Eliminar comentario (autor o owner) | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/focus/start` | Sí | Iniciar Live Focus Capsule | ✅ |
| POST | `/api/boards/:boardId/tasks/:taskId/focus/stop` | Sí | Detener Live Focus Capsule | ✅ |
| GET | `/api/boards/:boardId/radar` | Sí | Obtener métricas y `analytics` de Flow Radar | ✅ |

---

## Ejecución Local

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000/api/health`
- **Comando único:** `npm run dev`
- **Pruebas E2E:** `npx --prefix e2e playwright test --config e2e/playwright.config.ts`
