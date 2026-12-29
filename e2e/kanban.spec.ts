import { test, expect } from '@playwright/test';

const API = 'http://localhost:4000/api';
const stamp = Date.now();
const userA = {
  name: 'Ana Arquitecta',
  email: `ana.${stamp}@kinetik-e2e.test`,
  password: 'PasswordSegura123!',
};
const userB = {
  name: 'Bruno Colaborador',
  email: `bruno.${stamp}@kinetik-e2e.test`,
  password: 'PasswordSegura456!',
};

test.describe('Kinetik Kanban E2E — Full-Stack, Security & Realtime', () => {
  test('full flow: auth, board, tasks, filters, DnD, focus capsule, flow radar, blockers, ownership & realtime', async ({
    browser,
    request,
  }) => {
    // 1. Register User A via UI and verify no passwordHash leaked in API responses
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageErrorsA: string[] = [];
    pageA.on('pageerror', (err) => pageErrorsA.push(err.message));

    let leakedPasswordHash = false;
    pageA.on('response', async (res) => {
      if (res.url().includes('/api/')) {
        const text = await res.text().catch(() => '');
        if (text.includes('passwordHash')) leakedPasswordHash = true;
      }
    });

    await pageA.goto('/');
    await expect(pageA).toHaveURL(/\/auth/);
    await pageA.getByRole('button', { name: 'Registrarse' }).click();
    await pageA.locator('#register-name').fill(userA.name);
    await pageA.locator('#register-email').fill(userA.email);
    await pageA.locator('#register-password').fill(userA.password);
    await pageA.getByRole('button', { name: 'Crear cuenta gratis' }).click();

    await expect(pageA.getByRole('heading', { name: 'Crea tu primer tablero Kanban' })).toBeVisible();

    // Persist session across reload
    await pageA.reload();
    await expect(pageA.getByRole('heading', { name: 'Crea tu primer tablero Kanban' })).toBeVisible();

    // 2. Create Board and verify default columns
    const boardName = `Sprint E2E ${stamp}`;
    await pageA.getByRole('button', { name: 'Crear tablero' }).first().click();
    await pageA.locator('#board-title').fill(boardName);
    await pageA.locator('#board-desc').fill('Tablero automatizado de pruebas E2E');
    await pageA.getByRole('dialog').getByRole('button', { name: 'Crear tablero' }).click();

    await expect(pageA.getByRole('heading', { name: boardName })).toBeVisible();
    await expect(pageA.getByRole('heading', { name: 'Backlog' })).toBeVisible();
    await expect(pageA.getByRole('heading', { name: 'En progreso' })).toBeVisible();
    await expect(pageA.getByRole('heading', { name: 'En revisión' })).toBeVisible();
    await expect(pageA.getByRole('heading', { name: 'Completado' })).toBeVisible();

    // Get boardId via authenticated API for security checks
    const loginARes = await request.post(`${API}/auth/login`, {
      data: { email: userA.email, password: userA.password },
    });
    const loginAData = await loginARes.json();
    expect(JSON.stringify(loginAData)).not.toContain('passwordHash');
    const tokenA = loginAData.data.token as string;
    const boardsRes = await request.get(`${API}/boards`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const boardsData = await boardsRes.json();
    const boardId = boardsData.data[0].id as string;

    // 3. Create two tasks (one Urgent, one Medium)
    const todayIso = new Date().toISOString().slice(0, 10);
    await pageA.getByRole('button', { name: 'Nueva tarea' }).first().click();
    await pageA.locator('#new-task-title').fill('Configurar autenticación JWT');
    await pageA.locator('#new-task-desc').fill('Proteger endpoints y cookies de sesión');
    await pageA.locator('#new-task-priority').selectOption('URGENT');
    await pageA.locator('#new-task-due').fill(todayIso);
    await pageA.getByRole('dialog').getByRole('button', { name: 'Crear tarea' }).click();
    await expect(pageA.getByText('Configurar autenticación JWT')).toBeVisible();

    await pageA.getByRole('button', { name: 'Nueva tarea' }).first().click();
    await pageA.locator('#new-task-title').fill('Documentar API pública');
    await pageA.locator('#new-task-priority').selectOption('LOW');
    await pageA.getByRole('dialog').getByRole('button', { name: 'Crear tarea' }).click();
    await expect(pageA.getByText('Documentar API pública')).toBeVisible();

    // 4. Test priority & date filters
    await pageA.getByRole('button', { name: 'Urgente', exact: true }).click();
    await expect(pageA.getByText('Configurar autenticación JWT')).toBeVisible();
    await expect(pageA.getByText('Documentar API pública')).toBeHidden();
    await pageA.getByRole('button', { name: 'Limpiar' }).click();
    await expect(pageA.getByText('Documentar API pública')).toBeVisible();

    // 5. Add a TaskDependency blocker & start/stop Live Focus Capsule
    await pageA.getByText('Documentar API pública').click();
    const dialog = pageA.getByRole('dialog', { name: 'Detalle de tarea' });
    await dialog.locator('select').filter({ hasText: 'Seleccionar tarea bloqueadora' }).selectOption({
      label: 'Configurar autenticación JWT',
    });
    await dialog.getByRole('button', { name: 'Añadir' }).click();
    await expect(dialog.getByText('Bloqueada por (1)')).toBeVisible();

    // Start Live Focus Capsule and verify floating bar appears immediately
    await dialog.getByRole('button', { name: 'Enfocarme' }).click();
    await expect(dialog.getByRole('button', { name: 'Detener' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cerrar' }).click();
    await expect(pageA.getByText('Enfoque en vivo')).toBeVisible();
    await pageA.waitForTimeout(1200);
    await pageA.getByRole('button', { name: 'Finalizar' }).click();
    await expect(pageA.getByText('Enfoque en vivo')).toBeHidden();

    // Open Flow Radar drawer and verify blocked task shows up
    await pageA.getByRole('button', { name: /Flow Radar/ }).click();
    await expect(pageA.getByText('Tareas bloqueadas')).toBeVisible();
    await pageA.getByRole('button', { name: 'Cerrar radar' }).click();

    // 6. Drag & drop task from Backlog to En progreso & verify persistence after reload
    const card = pageA.locator('[data-testid^="task-card-"]').filter({
      hasText: 'Configurar autenticación JWT',
    });
    const inProgressCol = pageA.locator('[data-testid^="kanban-column-"]').nth(1);
    const cardBox = (await card.boundingBox())!;
    const colBox = (await inProgressCol.boundingBox())!;

    const moveResponse = pageA.waitForResponse(
      (res) =>
        res.url().includes('/move') &&
        res.request().method() === 'PATCH' &&
        res.status() === 200
    );

    const startX = cardBox.x + cardBox.width / 2;
    const startY = cardBox.y + cardBox.height / 2;
    await pageA.mouse.move(startX, startY);
    await pageA.mouse.down();
    await pageA.mouse.move(startX + 12, startY + 6, { steps: 4 });
    await pageA.mouse.move(colBox.x + colBox.width / 2, colBox.y + colBox.height / 2, {
      steps: 14,
    });
    await pageA.mouse.up();
    await moveResponse;

    await pageA.reload();
    await expect(
      pageA.locator('[data-testid^="kanban-column-"]').nth(1).getByText('Configurar autenticación JWT')
    ).toBeVisible();

    // 7. Strict Ownership Isolation — User B registers and CANNOT access User A's board
    const regBRes = await request.post(`${API}/auth/register`, { data: userB });
    expect(regBRes.status()).toBe(201);
    const regBData = await regBRes.json();
    expect(JSON.stringify(regBData)).not.toContain('passwordHash');
    const tokenB = regBData.data.token as string;

    const getForbidden = await request.get(`${API}/boards/${boardId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(getForbidden.status()).toBe(403);

    const patchForbidden = await request.patch(`${API}/boards/${boardId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
      data: { title: 'Hacked' },
    });
    expect(patchForbidden.status()).toBe(403);

    const deleteForbidden = await request.delete(`${API}/boards/${boardId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(deleteForbidden.status()).toBe(403);

    const listBRes = await request.get(`${API}/boards`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    const listBData = await listBRes.json();
    expect(listBData.data).toHaveLength(0);

    // 8. Real-time Collaboration — User A invites User B; live sync without reload!
    await pageA.getByRole('button', { name: /Equipo/ }).click();
    await pageA.locator('#invite-email').fill(userB.email);
    await pageA.getByRole('button', { name: 'Invitar' }).click();
    await expect(
      pageA.getByRole('dialog', { name: 'Equipo del tablero' }).getByText(userB.name, { exact: true })
    ).toBeVisible();
    await pageA.getByRole('button', { name: 'Cerrar', exact: true }).click();

    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    const pageErrorsB: string[] = [];
    pageB.on('pageerror', (err) => pageErrorsB.push(err.message));

    await pageB.goto('/');
    await pageB.locator('#login-email').fill(userB.email);
    await pageB.locator('#login-password').fill(userB.password);
    await pageB.locator('form').getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(pageB.getByRole('heading', { name: boardName })).toBeVisible();

    // User A creates a task -> User B receives it in real time via Socket.IO
    const liveTitle = `Sincronía en vivo ${stamp}`;
    await pageA.getByRole('button', { name: 'Nueva tarea' }).first().click();
    await pageA.locator('#new-task-title').fill(liveTitle);
    await pageA.getByRole('dialog').getByRole('button', { name: 'Crear tarea' }).click();

    await expect(pageB.getByText(liveTitle)).toBeVisible({ timeout: 8000 });

    // Clean up test board & verify zero errors / zero passwordHash leaks
    const cleanupRes = await request.delete(`${API}/boards/${boardId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(cleanupRes.status()).toBe(200);
    expect(leakedPasswordHash).toBe(false);
    expect(pageErrorsA).toHaveLength(0);
    expect(pageErrorsB).toHaveLength(0);

    await contextA.close();
    await contextB.close();
  });

  test('new features: Google button, templates, subtasks, labels, comments, views, column reorder, archive, analytics, CSV, dark mode, palette & notifications', async ({
    browser,
    request,
  }) => {
    const s2 = Date.now() + 1;
    const owner = {
      name: 'Clara Líder',
      email: `clara.${s2}@kinetik-e2e.test`,
      password: 'PasswordSegura789!',
    };
    const member = {
      name: 'Diego Dev',
      email: `diego.${s2}@kinetik-e2e.test`,
      password: 'PasswordSegura987!',
    };

    const ctxA = await browser.newContext({ acceptDownloads: true });
    const pageA = await ctxA.newPage();
    const errorsA: string[] = [];
    let leakedSecret = false;

    pageA.on('pageerror', (err) => errorsA.push(err.message));
    pageA.on('response', async (res) => {
      if (res.url().includes('/api/')) {
        const text = await res.text().catch(() => '');
        if (text.includes('passwordHash') || text.includes('googleId')) {
          leakedSecret = true;
        }
      }
    });

    // 1. Google providers endpoint + invalid token validation + Google Sign-In section on /auth
    const provRes = await request.get(`${API}/auth/providers`);
    expect(provRes.status()).toBe(200);
    const provJson = await provRes.json();
    expect(provJson.success).toBe(true);
    expect(provJson.data.googleEnabled).toBe(true);
    expect(provJson.data.googleClientId).toBe(
      '949987505281-gsmc7icv7r71b5599m09cof9gg6q3731.apps.googleusercontent.com'
    );

    const invalidGoogleRes = await request.post(`${API}/auth/google`, {
      data: { credential: 'invalid.jwt.token.for.e2e' },
    });
    expect(invalidGoogleRes.status()).toBe(401);

    await pageA.goto('/auth');
    await expect(pageA.getByTestId('google-signin-section')).toBeVisible();

    // Register Owner via UI
    await pageA.getByRole('button', { name: 'Registrarse' }).click();
    await pageA.locator('#register-name').fill(owner.name);
    await pageA.locator('#register-email').fill(owner.email);
    await pageA.locator('#register-password').fill(owner.password);
    await pageA.getByRole('button', { name: 'Crear cuenta gratis' }).click();
    await expect(pageA.getByRole('heading', { name: 'Crea tu primer tablero Kanban' })).toBeVisible();

    // Register Member via API for notifications test
    const regMemberRes = await request.post(`${API}/auth/register`, { data: member });
    expect(regMemberRes.status()).toBe(201);
    const memberToken = (await regMemberRes.json()).data.token as string;

    // 2. Create Board using Sprint Scrum template
    const boardTitle = `Scrum E2E ${s2}`;
    await pageA.getByRole('button', { name: 'Crear tablero' }).first().click();
    await pageA.locator('#board-title').fill(boardTitle);
    await pageA.getByRole('button', { name: /Sprint Scrum/ }).click();
    await pageA.getByRole('dialog').getByRole('button', { name: 'Crear tablero' }).click();

    await expect(pageA.getByRole('heading', { name: 'Sprint Backlog' })).toBeVisible();
    await expect(pageA.getByRole('heading', { name: 'Code Review' })).toBeVisible();
    await expect(pageA.getByRole('heading', { name: 'QA' })).toBeVisible();

    // Get boardId for cleanup
    const loginOwner = await request.post(`${API}/auth/login`, {
      data: { email: owner.email, password: owner.password },
    });
    const ownerToken = (await loginOwner.json()).data.token as string;
    const boardsRes = await request.get(`${API}/boards`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const boardId = (await boardsRes.json()).data[0].id as string;

    // Invite Diego so he receives live notification & can be @mentioned
    await pageA.getByRole('button', { name: /Equipo/ }).click();
    await pageA.locator('#invite-email').fill(member.email);
    await pageA.getByRole('button', { name: 'Invitar' }).click();
    await expect(
      pageA.getByRole('dialog', { name: 'Equipo del tablero' }).getByText(member.name, { exact: true })
    ).toBeVisible();
    await pageA.getByRole('button', { name: 'Cerrar', exact: true }).click();

    // Open Diego session and verify notification badge (from invite)
    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    const errorsB: string[] = [];
    pageB.on('pageerror', (err) => errorsB.push(err.message));

    await pageB.goto('/auth');
    await pageB.locator('#login-email').fill(member.email);
    await pageB.locator('#login-password').fill(member.password);
    await pageB.locator('form').getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(pageB.getByRole('heading', { name: boardTitle })).toBeVisible();
    await expect(pageB.getByTestId('notifications-badge')).toBeVisible();

    // 3. Create task with today's due date + test subtasks, labels, comments (@mention)
    const nowLocal = new Date();
    const todayIso = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
    await pageA.getByRole('button', { name: 'Nueva tarea' }).first().click();
    await pageA.locator('#new-task-title').fill('Implementar notificaciones push');
    await pageA.locator('#new-task-priority').selectOption('HIGH');
    await pageA.locator('#new-task-due').fill(todayIso);
    await pageA.locator('#new-task-assignee').selectOption({ label: member.name });
    await pageA.getByRole('dialog').getByRole('button', { name: 'Crear tarea' }).click();
    await expect(pageA.getByText('Implementar notificaciones push')).toBeVisible();

    // Open detail modal -> toggle Frontend label
    await pageA.getByText('Implementar notificaciones push').click();
    const modal = pageA.getByRole('dialog', { name: 'Detalle de tarea' });
    await modal.getByRole('button', { name: 'Frontend', exact: true }).click();

    // Add 2 subtasks and check both -> 2/2 (100%)
    await modal.getByRole('tab', { name: /Subtareas/ }).click();
    await modal.getByPlaceholder('Escribe un paso y pulsa Enter…').fill('Diseñar campana');
    await modal.getByRole('button', { name: 'Añadir' }).click();
    await expect(modal.getByText('Diseñar campana')).toBeVisible();
    await modal.getByPlaceholder('Escribe un paso y pulsa Enter…').fill('Conectar Socket.IO');
    await modal.getByRole('button', { name: 'Añadir' }).click();
    await expect(modal.getByText('Conectar Socket.IO')).toBeVisible();
    await modal.getByRole('checkbox', { name: 'Diseñar campana' }).check();
    await expect(modal.getByText('1/2 (50%)')).toBeVisible();
    await modal.getByRole('checkbox', { name: 'Conectar Socket.IO' }).check();
    await expect(modal.getByText('2/2 (100%)')).toBeVisible();

    // Post comment with @Diego mention
    await modal.getByRole('tab', { name: /Actividad/ }).click();
    await modal.getByRole('button', { name: '@Diego' }).click();
    await modal.getByPlaceholder(/Escribe un comentario/).fill('@Diego revisar UI de campana');
    await modal.getByRole('button', { name: 'Enviar' }).click();
    await expect(modal.getByText('@Diego revisar UI de campana')).toBeVisible();
    await modal.getByRole('button', { name: 'Cerrar', exact: true }).click();

    // Verify Diego received additional unread notifications (>= 2)
    await expect(async () => {
      const notifRes = await request.get(`${API}/notifications`, {
        headers: { Authorization: `Bearer ${memberToken}` },
      });
      const notifJson = await notifRes.json();
      expect(notifJson.data.unreadCount).toBeGreaterThanOrEqual(2);
    }).toPass({ timeout: 5000 });

    // Filter by label Frontend
    await pageA.getByLabel('Filtrar por etiqueta').selectOption({ label: 'Frontend' });
    await expect(pageA.getByText('Implementar notificaciones push')).toBeVisible();
    await pageA.getByRole('button', { name: 'Limpiar' }).click();

    // 4. Switch views: Calendar & Table & back to Kanban
    await pageA.getByRole('tab', { name: 'Vista Calendario' }).click();
    await expect(pageA.getByRole('button', { name: 'Mes anterior' })).toBeVisible();
    await expect(pageA.getByText('Implementar notificaciones push')).toBeVisible();

    await pageA.getByRole('tab', { name: 'Vista Tabla' }).click();
    await expect(pageA.getByRole('columnheader', { name: 'Tarea' })).toBeVisible();
    await expect(pageA.getByText('2/2')).toBeVisible();

    await pageA.getByRole('tab', { name: 'Vista Kanban' }).click();
    await expect(pageA.getByRole('heading', { name: 'Sprint Backlog' })).toBeVisible();

    // 5. Reorder columns via column menu ("Mover a la derecha")
    await pageA.getByRole('button', { name: 'Opciones de Sprint Backlog' }).click();
    await pageA.getByRole('button', { name: 'Mover a la derecha' }).click();
    await expect(pageA.locator('[data-testid^="kanban-column-"]').nth(1)).toContainText(
      'Sprint Backlog'
    );

    // 6. Archive task & restore via Archivadas filter
    await pageA.getByText('Implementar notificaciones push').click();
    await pageA.getByRole('dialog', { name: 'Detalle de tarea' }).getByRole('button', { name: 'Archivar' }).click();
    await expect(pageA.getByText('Implementar notificaciones push')).toBeHidden();
    await pageA.getByRole('button', { name: /Archivadas \(1\)/ }).click();
    await expect(pageA.getByText('Implementar notificaciones push')).toBeVisible();
    await pageA.getByText('Implementar notificaciones push').click();
    await pageA.getByRole('dialog', { name: 'Detalle de tarea' }).getByRole('button', { name: 'Restaurar' }).click();
    await pageA.getByRole('button', { name: 'Limpiar' }).click();
    await expect(pageA.getByText('Implementar notificaciones push')).toBeVisible();

    // 7. Flow Radar Analytics tab & CSV Export download
    await pageA.getByRole('button', { name: /Flow Radar/ }).click();
    await pageA.getByRole('button', { name: 'Analíticas' }).click();
    await expect(pageA.getByText('Tasa de finalización')).toBeVisible();
    await expect(pageA.getByText('Distribución por columna')).toBeVisible();
    await expect(pageA.getByText('Ranking de Enfoque')).toBeVisible();

    const [download] = await Promise.all([
      pageA.waitForEvent('download'),
      pageA.getByRole('button', { name: 'Exportar CSV' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
    await pageA.getByRole('button', { name: 'Cerrar radar' }).click();

    // 8. Dark Mode toggle & Command Palette (Ctrl+K)
    await pageA.getByRole('button', { name: 'Cambiar a modo oscuro' }).click();
    await expect(pageA.locator('html')).toHaveClass(/dark/);
    await pageA.keyboard.press('Control+k');
    await expect(pageA.getByRole('dialog', { name: 'Paleta de comandos' })).toBeVisible();
    await pageA.keyboard.press('Escape');

    // Cleanup
    const delRes = await request.delete(`${API}/boards/${boardId}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    expect(delRes.status()).toBe(200);
    expect(leakedSecret).toBe(false);
    expect(errorsA).toHaveLength(0);
    expect(errorsB).toHaveLength(0);

    await ctxA.close();
    await ctxB.close();
  });

  test('password recovery & authenticated password update with 6-digit email verification code', async ({
    browser,
    request,
  }) => {
    const s3 = Date.now() + 2;
    const oldPassword = 'OldPassword123!';
    const secondPassword = 'NuevaClaveSegura123!';
    const thirdPassword = 'TerceraClaveSegura456!';
    const elena = {
      name: 'Elena Recupera',
      email: `elena.${s3}@kinetik-e2e.test`,
      password: oldPassword,
    };

    const regRes = await request.post(`${API}/auth/register`, { data: elena });
    expect(regRes.status()).toBe(201);

    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const errors: string[] = [];
    let leakedSecret = false;

    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', async (res) => {
      if (res.url().includes('/api/')) {
        const text = await res.text().catch(() => '');
        if (
          text.includes('passwordHash') ||
          text.includes('googleId') ||
          text.includes('codeHash')
        ) {
          leakedSecret = true;
        }
      }
    });

    // 1. Forgot password flow from /auth
    await page.goto('/auth');
    await page.getByRole('button', { name: '¿Olvidaste tu contraseña?' }).click();
    await page.locator('#recover-email').fill(elena.email);
    await page.getByRole('button', { name: 'Enviar código de verificación' }).click();

    const devCodeEl = page.getByTestId('dev-verification-code');
    await expect(devCodeEl).toBeVisible();
    const recoveryCode = (await devCodeEl.textContent())?.trim() ?? '';
    expect(recoveryCode).toMatch(/^\d{6}$/);

    // 2. Reject wrong verification code
    const wrongCode = recoveryCode === '000000' ? '111111' : '000000';
    await page.locator('#recover-code').fill(wrongCode);
    await page.locator('#recover-new-password').fill(secondPassword);
    await page.locator('#recover-confirm-password').fill(secondPassword);
    await page.getByRole('button', { name: 'Actualizar contraseña' }).click();
    await expect(page.getByText('El código de verificación es incorrecto')).toBeVisible();

    // 3. Accept valid 6-digit code and return to login with success banner
    await page.locator('#recover-code').fill(recoveryCode);
    await page.getByRole('button', { name: 'Actualizar contraseña' }).click();
    await expect(
      page.getByText('Contraseña actualizada correctamente. Ya puedes iniciar sesión.')
    ).toBeVisible();

    // 4. Old password fails, new password succeeds
    const oldLoginRes = await request.post(`${API}/auth/login`, {
      data: { email: elena.email, password: oldPassword },
    });
    expect(oldLoginRes.status()).toBe(401);

    await page.locator('#login-password').fill(secondPassword);
    await page.locator('form').getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByRole('heading', { name: 'Crea tu primer tablero Kanban' })).toBeVisible();

    // 5. Authenticated password update modal from sidebar
    await page.getByRole('button', { name: 'Actualizar contraseña' }).click();
    const pwdModal = page.getByRole('dialog', { name: 'Actualizar contraseña' });
    await pwdModal.getByRole('button', { name: 'Enviar código a mi correo' }).click();

    const updateDevCodeEl = pwdModal.getByTestId('dev-verification-code');
    await expect(updateDevCodeEl).toBeVisible();
    const updateCode = (await updateDevCodeEl.textContent())?.trim() ?? '';
    expect(updateCode).toMatch(/^\d{6}$/);

    await pwdModal.locator('#update-pwd-code').fill(updateCode);
    await pwdModal.locator('#update-pwd-new').fill(thirdPassword);
    await pwdModal.locator('#update-pwd-confirm').fill(thirdPassword);
    await pwdModal.getByRole('button', { name: 'Actualizar contraseña' }).click();
    await expect(pwdModal).toBeHidden();

    // Verify third password logs in cleanly
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/auth/);
    await page.locator('#login-email').fill(elena.email);
    await page.locator('#login-password').fill(thirdPassword);
    await page.locator('form').getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByRole('heading', { name: 'Crea tu primer tablero Kanban' })).toBeVisible();

    expect(leakedSecret).toBe(false);
    expect(errors).toHaveLength(0);
    await ctx.close();
  });
});
