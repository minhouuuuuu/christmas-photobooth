import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`), etape = (e: string) => `main[data-etape="${e}"]`;
async function imprimer(page: Page) {
  await page.goto('/'); await page.locator('footer').waitFor(); await page.locator('input[type=file][multiple]').setInputFiles(photos);
  await page.getByRole('button', { name: 'In ảnh' }).click(); await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 });
}
const nomme = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('Chụp tiếp ramène dans la cabine, prêt à photographier', async ({ page }) => {
  await imprimer(page); await nomme(page, 'Chụp tiếp').click();
  await expect(page.locator(etape('booth'))).toBeVisible(); await expect(nomme(page, 'Bắt đầu chụp')).toBeEnabled();
});

test('décorer : sticker, geste, annuler, dos, export identique à l’écran, aucun envoi', async ({ page }) => {
  test.setTimeout(60_000); const sorties: string[] = [], erreurs: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || !/^(http:\/\/localhost:3217|blob:|data:)/.test(r.url())) sorties.push(r.url()); }); page.on('pageerror', (e) => erreurs.push(e.message));
  await imprimer(page); await nomme(page, 'Trang trí').click();
  const c = page.locator('[data-composition]'); await expect(c).toBeVisible();
  await page.getByRole('tab', { name: 'Sticker' }).click(); await nomme(page, 'Đôi tình nhân').click();
  const poignee = nomme(page, 'Xoay và phóng to'); await expect(poignee).toBeVisible();
  // glisser : le sticker suit, et une seule annulation le ramène
  const avant = (await poignee.boundingBox())!;
  const centre = await poignee.evaluate((p) => { const r = p.parentElement!.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await page.mouse.move(centre[0], centre[1]); await page.mouse.down(); await page.mouse.move(centre[0] - 40, centre[1] + 30, { steps: 6 }); await page.mouse.up();
  const apres = (await poignee.boundingBox())!; expect(apres.x - avant.x).toBeCloseTo(-40, -1); expect(apres.y - avant.y).toBeCloseTo(30, -1);
  await page.keyboard.press('ControlOrMeta+z'); await expect.poll(async () => Math.round((await poignee.boundingBox())!.x - avant.x)).toBe(0);
  await page.keyboard.press('ControlOrMeta+z'); await expect(poignee).toBeHidden();
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await page.getByRole('tab', { name: 'Khung' }).click(); await nomme(page, 'Len đan').click(); await page.waitForTimeout(700);
  // l'écran, relu à la taille d'une vignette, pour le comparer à l'export
  const ecran = await c.evaluate((x: HTMLCanvasElement) => { const v = document.createElement('canvas'); v.width = 216; v.height = 270; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(x, 0, 0, 216, 270); return [...g.getImageData(0, 0, 216, 270).data]; });
  await nomme(page, 'Viết mặt sau').click(); await page.locator('textarea').fill('Thương nhau nhé'); await nomme(page, 'Xem mặt trước').click();
  await nomme(page, 'Xong').click(); await expect(page.locator(etape('finish'))).toBeVisible();
  const fichiers: string[] = []; page.on('download', async (d) => { fichiers.push(d.suggestedFilename()); });
  const [f] = await Promise.all([page.waitForEvent('download'), nomme(page, 'Lưu ảnh').click()]); expect(f.suggestedFilename()).toMatch(/^christmas-photobooth-.*\.jpg$/);
  const url = `data:image/jpeg;base64,${(await readFile((await f.path())!)).toString('base64')}`;
  const [ecart, l, h] = await page.evaluate(async ([u, e]) => {
    const i = new Image(); i.src = u as string; await i.decode(); let s: HTMLCanvasElement | HTMLImageElement = i, w = i.width;
    while (w > 432) { w = Math.round(w / 2); const v = document.createElement('canvas'); v.width = w; v.height = Math.round(w * 1.25); v.getContext('2d')!.drawImage(s, 0, 0, v.width, v.height); s = v; }
    const v = document.createElement('canvas'); v.width = 216; v.height = 270; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 216, 270); const d = g.getImageData(0, 0, 216, 270).data, a = e as number[];
    let n = 0; for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - a[k]) + Math.abs(d[k + 1] - a[k + 1]) + Math.abs(d[k + 2] - a[k + 2]) > 150) n++; return [n / (216 * 270), i.width, i.height];
  }, [url, ecran] as const);
  console.log('pixels différents écran/export', (ecart * 100).toFixed(2), '%'); expect([l, h]).toEqual([2160, 2700]); expect(ecart).toBeLessThan(0.01);
  await expect.poll(() => fichiers.length).toBe(3);                         // l'image et les deux dos
  expect(sorties).toEqual([]); expect(erreurs).toEqual([]);
  await nomme(page, 'Chụp tiếp').click(); await expect(page.locator(etape('booth'))).toBeVisible();
});

/** Va jusqu'à l'écran de fin et attend que l'image soit prête. */
async function finir(page: Page) { await imprimer(page); await nomme(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await nomme(page, 'Xong').click(); await expect(nomme(page, 'Chia sẻ')).toBeEnabled({ timeout: 15_000 }); }

test('partager sans feuille système : image copiée, réseaux au choix, adresses nues', async ({ page, context }) => {
  test.setTimeout(60_000); await context.grantPermissions(['clipboard-read', 'clipboard-write']); await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await finir(page); await nomme(page, 'Chia sẻ').click(); const d = page.getByRole('dialog'); await expect(d.getByRole('status')).toHaveText('Đã chép ảnh. Chọn một nơi rồi dán ảnh vào.', { timeout: 15_000 });
  const taille = await page.evaluate(async () => { const [i] = await navigator.clipboard.read(), b = await createImageBitmap(await i.getType('image/png')); return [b.width, b.height]; }); expect(taille).toEqual([1080, 1350]);
  const liens = await d.getByRole('link').evaluateAll((l) => l.map((a) => ({ url: (a as HTMLAnchorElement).href, rel: (a as HTMLAnchorElement).rel }))); expect(liens).toHaveLength(7);
  for (const l of liens) { const u = new URL(l.url); expect(u.protocol).toBe('https:'); expect(u.search + u.hash).toBe(''); expect(l.rel).toContain('noreferrer'); }
  await context.route(/instagram\.com/, (r) => r.fulfill({ body: 'ok' })); const [f] = await Promise.all([page.waitForEvent('download'), d.getByRole('link', { name: 'Instagram' }).click()]); expect(f.suggestedFilename()).toMatch(/\.jpg$/);
});

test('partager quand la copie est refusée : on propose d’enregistrer', async ({ page }) => {
  test.setTimeout(60_000); await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
  await finir(page); await nomme(page, 'Chia sẻ').click(); const d = page.getByRole('dialog'); await expect(d.getByRole('status')).toContainText('chưa chép được ảnh');
  const [f] = await Promise.all([page.waitForEvent('download'), d.getByRole('button', { name: 'Lưu ảnh' }).click()]); expect(f.suggestedFilename()).toMatch(/\.jpg$/);
});

test('partager au téléphone : la feuille du système reçoit l’image', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'réservé au tactile'); test.setTimeout(60_000);
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: () => true }); Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { (window as never as { envoi: unknown }).envoi = { cles: Object.keys(d), fichiers: d.files!.map((f) => [f.type, f.size > 100_000]) }; } }); });
  await finir(page); await nomme(page, 'Chia sẻ').click(); await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => (window as never as { envoi: unknown }).envoi)).toEqual({ cles: ['files'], fichiers: [['image/jpeg', true]] });
});

test('l’aperçu du site dans une messagerie a une image', async ({ request }) => {
  const html = await (await request.get('/')).text(), url = /property="og:image" content="([^"]+)"/.exec(html)?.[1]; expect(url).toBeTruthy(); expect(html).toContain('summary_large_image');
  const r = await request.get(new URL(url!).pathname); expect(r.ok()).toBe(true); expect(r.headers()['content-type']).toBe('image/jpeg');
});
