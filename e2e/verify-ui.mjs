import { chromium } from '@playwright/test';
import path from 'path';

const OUT_DIR = path.resolve('C:/Users/ayala/.gemini/antigravity/brain/240f07b7-0c4b-40ad-9866-f6ab558e1255/scratch/ui-shots');
const BASE = 'http://localhost:5173';
const API = 'http://localhost:4000/api';

const fs = await import('fs');
fs.mkdirSync(OUT_DIR, { recursive: true });

const stamp = Date.now();
const creds = {
  name: 'Elena UX',
  email: `elena.ux.${stamp}@kinetik-e2e.test`,
  password: 'PasswordSegura123!',
};

const browser = await chromium.launch({ headless: true });

// Create user, board, and sample tasks via API so shots look realistic
const ctxSetup = await browser.newContext();
const regRes = await ctxSetup.request.post(`${API}/auth/register`, { data: creds });
const regData = await regRes.json();
const token = regData.data.token;
const headers = { Authorization: `Bearer ${token}` };

const boardRes = await ctxSetup.request.post(`${API}/boards`, {
  headers,
  data: { title: 'Producto Mobile Q1', description: 'Rediseño responsive y flujo de tareas' },
});
const board = (await boardRes.json()).data;
const cols = board.columns;
const today = new Date().toISOString().slice(0, 10);

await ctxSetup.request.post(`${API}/boards/${board.id}/tasks`, {
  headers,
  data: {
    columnId: cols[0].id,
    title: 'Optimizar navegación táctil',
    description: 'Drawer deslizable y bottom-sheets en pantallas pequeñas',
    priority: 'HIGH',
    dueDate: today,
  },
});
await ctxSetup.request.post(`${API}/boards/${board.id}/tasks`, {
  headers,
  data: {
    columnId: cols[0].id,
    title: 'Revisar contraste tipográfico',
    priority: 'MEDIUM',
  },
});
const focusTaskRes = await ctxSetup.request.post(`${API}/boards/${board.id}/tasks`, {
  headers,
  data: {
    columnId: cols[1].id,
    title: 'Implementar Live Focus Capsule',
    description: 'Pulso en vivo sincronizado con el equipo',
    priority: 'URGENT',
    dueDate: today,
    assigneeId: regData.data.user.id,
  },
});
const focusTask = (await focusTaskRes.json()).data;
await ctxSetup.request.post(`${API}/boards/${board.id}/tasks/${focusTask.id}/focus/start`, {
  headers,
  data: { targetMinutes: 25 },
});
await ctxSetup.close();

// 1. Mobile 390x844 shots
const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mPage = await mobileCtx.newPage();
await mPage.goto(`${BASE}/auth`);
await mPage.screenshot({ path: path.join(OUT_DIR, 'mobile-auth.png') });

await mPage.locator('#login-email').fill(creds.email);
await mPage.locator('#login-password').fill(creds.password);
await mPage.locator('form').getByRole('button', { name: 'Iniciar sesión' }).click();
await mPage.getByRole('heading', { name: 'Producto Mobile Q1' }).waitFor({ state: 'visible' });
await mPage.waitForTimeout(400);

const mobileOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
console.log('MOBILE_OVERFLOW:', mobileOverflow);
await mPage.screenshot({ path: path.join(OUT_DIR, 'mobile-board.png') });

// Expanded filters on mobile
await mPage.getByRole('button', { name: /Filtros/ }).click();
await mPage.waitForTimeout(250);
await mPage.screenshot({ path: path.join(OUT_DIR, 'mobile-filters.png') });
await mPage.getByRole('button', { name: /Filtros/ }).click();

// Open mobile drawer
await mPage.getByRole('button', { name: 'Abrir tableros' }).click();
await mPage.waitForTimeout(300);
await mPage.screenshot({ path: path.join(OUT_DIR, 'mobile-drawer.png') });
await mPage.getByRole('button', { name: 'Cerrar menú' }).click();

// Open task bottom sheet on mobile
await mPage.getByText('Optimizar navegación táctil').click();
await mPage.waitForTimeout(300);
await mPage.screenshot({ path: path.join(OUT_DIR, 'mobile-sheet.png') });
await mobileCtx.close();

// 2. Desktop 1440x900 shot
const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dPage = await desktopCtx.newPage();
await dPage.goto(`${BASE}/auth`);
await dPage.locator('#login-email').fill(creds.email);
await dPage.locator('#login-password').fill(creds.password);
await dPage.locator('form').getByRole('button', { name: 'Iniciar sesión' }).click();
await dPage.getByRole('heading', { name: 'Producto Mobile Q1' }).waitFor({ state: 'visible' });
await dPage.waitForTimeout(400);
const desktopOverflow = await dPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
console.log('DESKTOP_OVERFLOW:', desktopOverflow);
await dPage.screenshot({ path: path.join(OUT_DIR, 'desktop-board.png') });

// Cleanup temporary board
const cleanupCtx = await browser.newContext();
await cleanupCtx.request.delete(`${API}/boards/${board.id}`, { headers });
await cleanupCtx.close();
await desktopCtx.close();
await browser.close();
console.log('SHOTS_SAVED_TO:', OUT_DIR);
