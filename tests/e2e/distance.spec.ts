import { expect, test, type Page } from '@playwright/test';

const nomme = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), etape = (e: string) => `main[data-etape="${e}"]`;
async function seance(page: Page) { await expect(page.locator(etape('booth'))).toBeVisible({ timeout: 15_000 }); await expect(nomme(page, 'Bắt đầu chụp')).toBeEnabled({ timeout: 15_000 }); await nomme(page, 'Bắt đầu chụp').click(); await expect(page.locator(etape('review'))).toBeVisible({ timeout: 60_000 }); await expect(page.locator('.vignette')).toHaveCount(8); }
/** La couleur moyenne de chaque moitié d'une photo de la planche. */
const moities = (page: Page) => page.locator('.vignette canvas').first().evaluate((c: HTMLCanvasElement) => { const v = document.createElement('canvas'); v.width = 2; v.height = 1; const x = v.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 2, 1); const d = x.getImageData(0, 0, 2, 1).data; return [d[1] - d[0], d[5] - d[4]]; });

test('à distance : chacun sa moitié, un lien, et les photos réunies des deux côtés', async ({ page, browser, isMobile }) => {
  test.skip(!isMobile, 'un seul écran suffit, le parcours est long'); test.setTimeout(150_000);
  const envois: { url: string; corps: Buffer | null }[] = []; page.on('request', (r) => { if (!/^(blob:|data:)/.test(r.url()) && (r.method() !== 'GET' || !r.url().startsWith('http://localhost:3217'))) envois.push({ url: r.url(), corps: r.postDataBuffer() }); });
  await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await nomme(page, 'Chụp chung từ xa').click(); const d = page.getByRole('dialog'); await d.getByLabel('Bên phải').check(); await d.getByRole('button', { name: 'Vào chụp' }).click();
  await seance(page); expect(envois).toHaveLength(0);      // rien ne part avant qu'on le demande
  await expect.poll(async () => (await moities(page)).map((v) => v > 60)).toEqual([false, true]);      // la caméra d'essai est verte : elle n'occupe que la droite
  await nomme(page, 'Gửi link').click(); const adresse = d.locator('.adresse'); await expect(adresse).toBeVisible({ timeout: 20_000 }); const lien = `http://${await adresse.textContent()}`, cle = lien.split('.').pop()!;
  const depot = envois.filter((e) => e.corps); expect(depot).toHaveLength(1); expect(depot[0].url).toMatch(/^http:\/\/localhost:3217\/api\/duo\/[\w-]+\/a$/); expect(depot[0].corps!.includes('JFIF')).toBe(false); expect(envois.every((e) => !e.url.includes(cle) && !e.corps?.includes(cle))).toBe(true);      // chiffré, et la clé reste ici

  const autre = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:3217' })).newPage(); await autre.goto(lien); await expect(autre.getByRole('dialog')).toContainText('Tới lượt bạn', { timeout: 20_000 }); await nomme(autre, 'Chụp nửa còn lại').click(); await expect(autre.locator('[data-moitie="second"]')).toBeVisible({ timeout: 15_000 });
  await seance(autre); await expect.poll(async () => (await moities(autre)).every((v) => v > 60)).toBe(true); await nomme(autre, 'In ảnh').click(); await expect(autre.getByText('Đã gửi ảnh qua link')).toBeVisible({ timeout: 20_000 });

  await expect(d).toContainText('Ảnh đôi xong rồi', { timeout: 45_000 }); await d.getByRole('button', { name: 'Xem ảnh' }).click(); await expect(page.locator(etape('review'))).toBeVisible(); await expect.poll(async () => (await moities(page)).every((v) => v > 60)).toBe(true);
  await nomme(page, 'In ảnh').click(); await expect(page.locator(etape('print'))).toBeVisible();
});

test('à distance : un lien périmé ou inventé le dit, et la cabine normale reste là', async ({ page }) => {
  await page.goto(`/#d=g00-${'a'.repeat(16)}.${'b'.repeat(22)}`); const d = page.getByRole('dialog'); await expect(d).toContainText('Link này đã hết hạn', { timeout: 15_000 }); await d.getByRole('button', { name: 'Đóng' }).click(); await nomme(page, 'Vào chụp').click(); await expect(page.locator(etape('booth'))).toBeVisible();
});

test('à distance : le serveur refuse une autre origine, un paquet trop gros, une place déjà prise', async ({ request, page }) => {
  await page.goto('/'); const id = `${Math.floor(Date.now() / 864e5).toString(36)}-${Array.from({ length: 16 }, () => 'abcdefghij'[Math.floor(Math.random() * 10)]).join('')}`, corps = Buffer.alloc(2000, 7), url = (p: string) => `/api/duo/${id}/${p}`, h = { origin: 'http://localhost:3217', 'content-type': 'application/octet-stream' };
  expect((await request.put(url('a'), { data: corps, headers: { ...h, origin: 'https://ailleurs.example' } })).status()).toBe(403); expect((await request.put(url('b'), { data: corps, headers: h })).status()).toBe(404); expect((await request.put(url('a'), { data: Buffer.alloc(4_300_000), headers: h })).status()).toBe(413);
  expect((await request.put(url('a'), { data: corps, headers: h })).status()).toBe(204); expect((await request.put(url('a'), { data: corps, headers: h })).status()).toBe(409); const r = await request.get(url('a')); expect(r.status()).toBe(200); expect((await r.body()).equals(corps)).toBe(true); expect(r.headers()['cache-control']).toBe('no-store');
  expect((await request.get('/api/duo/..%2F..%2Fetc/a')).status()).toBe(404); expect((await request.get(url('c'))).status()).toBe(404);
});
