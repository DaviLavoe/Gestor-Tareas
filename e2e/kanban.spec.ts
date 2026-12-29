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
});
