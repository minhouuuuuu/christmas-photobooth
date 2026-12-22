import { expect, test, type Page, type Request } from '@playwright/test';

const bouton = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`), NOM = 'Thùy Dương', MOT = 'Hẹn gặp ở Đà Lạt nhé';
const lien = (x: object) => `/#t=${Buffer.from(JSON.stringify(x)).toString('base64url')}`, bon = { v: 1, n: NOM, m: MOT, p: 'bg-4', d: '2026-12-25' };

/** Relève toute requête qui contient un secret, en clair ou encodé, dans l'adresse, les en-têtes ou le corps. */
function surveiller(page: Page, secrets: string[]) {
  const fuites: string[] = [];
  page.on('request', (r: Request) => {
    if (/^(blob|data):/.test(r.url())) return; let tout = `${r.url()}\n${JSON.stringify(r.headers())}\n${r.postData() ?? ''}`; try { tout += `\n${decodeURIComponent(tout)}`; } catch { /* adresse non décodable */ }
    if (secrets.some((s) => tout.includes(s)) || r.method() !== 'GET' || !r.url().startsWith('http://localhost:3217')) fuites.push(`${r.method()} ${r.url()}`);
  });
  return fuites;
}

test('offrir : le lien copié ouvre la cabine au prénom choisi', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); const fuites = surveiller(page, [NOM, MOT, '#t=']);
  await page.goto('/'); await bouton(page, 'Tặng bạn bè').click(); const d = page.getByRole('dialog');
  await expect(d.getByRole('button', { name: 'Sao chép link' })).toBeDisabled();
  await d.getByLabel('Tên người nhận').fill(NOM); await d.getByLabel('Lời nhắn').fill(MOT); await d.getByRole('radio', { name: /Oarsmen/ }).check(); await d.getByLabel('Ngày in').fill('2026-12-25');
  await d.getByRole('button', { name: 'Sao chép link' }).click(); await expect(d.getByRole('button', { name: 'Đã sao chép' })).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText()); expect(url).toMatch(/^http:\/\/localhost:3217\/#t=[\w-]+$/); expect(url).not.toContain('Dương');
  await d.getByRole('button', { name: 'Đóng' }).click(); await expect(d).toBeHidden();
  const autre = await context.newPage(), fuites2 = surveiller(autre, [NOM, MOT, url.split('#t=')[1]]); await autre.goto(url);
  await expect(autre.getByRole('heading', { level: 1 })).toHaveText(`Photobooth của ${NOM}`); await expect(autre.getByRole('img', { name: /Oarsmen/ }).last()).toBeVisible();
  expect([...fuites, ...fuites2]).toEqual([]);
});

test('recevoir : prénom, tableau, mot au dos, et rien ne sort de l’appareil', async ({ page }) => {
  test.setTimeout(60_000); const url = lien(bon), fuites = surveiller(page, [NOM, MOT, url.slice(4)]), erreurs: string[] = []; page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(url); await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Photobooth của ${NOM}`);
  await page.locator('input[type=file][multiple]').setInputFiles(photos); await bouton(page, 'In ảnh').click(); await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 });
  await bouton(page, 'Có lời nhắn ở mặt sau').click(); const d = page.getByRole('dialog'); await expect(bouton(page, 'Xem mặt trước')).toBeVisible();
  const [f] = await Promise.all([page.waitForEvent('download'), d.getByRole('button', { name: 'Lưu ảnh' }).click()]); expect(f.suggestedFilename()).toContain('-1-dos.jpg');
  await bouton(page, 'Xem mặt trước').click(); await expect(bouton(page, 'Xem mặt sau')).toBeVisible(); await d.getByRole('button', { name: 'Đóng' }).click();
  await bouton(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor();
  await expect(page.getByPlaceholder('Dòng chữ dưới dải ảnh')).toHaveValue(`${NOM}, 25.12.2026`);
  await bouton(page, 'Viết mặt sau').click(); await expect(page.locator('textarea')).toHaveValue(MOT);
  await bouton(page, 'Một cho người ấy').click(); await expect(page.locator('textarea')).toHaveValue('');
  await bouton(page, 'Xong').click(); await expect(page.locator('textarea')).toHaveCount(0); await bouton(page, 'Xong').click(); await page.locator('[data-resultat]').waitFor(); await expect(page.getByRole('checkbox', { name: 'Lưu cả mặt sau' })).toBeChecked();
  expect(page.url()).toContain('#t='); expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Dương'); expect(fuites).toEqual([]); expect(erreurs).toEqual([]);
});

test('lien abîmé : la cabine normale, sans erreur', async ({ page }) => {
  const erreurs: string[] = []; page.on('pageerror', (e) => erreurs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  for (const u of ['/#t=abc', '/#t=%F0%9F', lien({ ...bon, p: 'x' }), lien({ ...bon, n: '<img src=x onerror=alert(1)>' }), lien(bon).slice(0, -20)]) {
    await page.goto('about:blank'); await page.goto(u); await expect(bouton(page, 'Vào chụp')).toBeVisible(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Christmas Photobooth'); await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveCount(0);
  }
  expect(erreurs).toEqual([]);
});

test('coller un autre lien dans le même onglet change l’enseigne', async ({ page }) => {
  await page.goto('/'); await expect(bouton(page, 'Vào chụp')).toBeVisible(); await page.evaluate((u) => { location.hash = u.slice(1); }, lien(bon)); await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Photobooth của ${NOM}`);
  await page.evaluate((u) => { location.hash = u.slice(1); }, lien({ ...bon, n: '<b>Linh</b>' })); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Photobooth của <b>Linh</b>');      // du texte, jamais du HTML
  await page.evaluate(() => { location.hash = '#t=casse'; }); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Christmas Photobooth');
});

test('le détecteur de fuite voit bien une fuite', async ({ page }) => {
  const fuites = surveiller(page, [NOM]); await page.goto(lien(bon)); await expect(bouton(page, 'Vào chụp')).toBeVisible(); expect(fuites).toEqual([]);
  await page.evaluate((n) => fetch(`/icon.svg?n=${encodeURIComponent(n)}`), NOM); expect(fuites).toHaveLength(1);
});
