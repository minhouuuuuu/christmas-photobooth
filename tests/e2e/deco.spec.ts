import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`), etape = (e: string) => `main[data-etape="${e}"]`;
async function imprimer(page: Page) {
  await page.goto('/'); await page.locator('footer').waitFor(); await page.locator('input[type=file][multiple]').setInputFiles(photos);
  await page.getByRole('button', { name: 'In ảnh' }).click(); await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 });
}
const nomme = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('nouvelle séance : on demande avant d’effacer, puis on est prêt à photographier', async ({ page }) => {
  await imprimer(page); await nomme(page, 'Chụp lượt mới').click(); const d = page.getByRole('dialog'); await expect(d).toContainText('Bạn chưa lưu ảnh nào');
  await d.getByRole('button', { name: 'Đóng' }).click(); await expect(d).toBeHidden(); await expect(page.locator(etape('print'))).toBeVisible();
  await nomme(page, 'Chụp lượt mới').click(); await nomme(page, 'Chụp luôn, không lưu').click();
  await expect(page.locator(etape('booth'))).toBeVisible(); await expect(nomme(page, 'Bắt đầu chụp')).toBeEnabled();
});

test('décorer : sticker, geste, annuler, dos, export identique à l’écran, aucun envoi', async ({ page, isMobile }) => {
  test.setTimeout(60_000); const sorties: string[] = [], erreurs: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || !/^(http:\/\/localhost:3217|blob:|data:)/.test(r.url())) sorties.push(r.url()); }); page.on('pageerror', (e) => erreurs.push(e.message));
  await imprimer(page); await nomme(page, 'Trang trí').click();
  const c = page.locator('[data-composition]'); await expect(c).toBeVisible();
  await page.getByRole('tab', { name: 'Sticker' }).click(); if (isMobile) await nomme(page, 'Nơ và ren').click(); await nomme(page, 'Nơ dây dài').click();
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
  await expect.poll(() => fichiers.length).toBe(2);                         // l'image et le seul dos écrit
  expect(sorties).toEqual([]); expect(erreurs).toEqual([]);
  await nomme(page, 'Chụp lượt mới').click(); await expect(page.locator(etape('booth'))).toBeVisible();
});

/** Va jusqu'à l'écran de fin et attend que l'image soit prête. */
async function finir(page: Page) { await imprimer(page); await nomme(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await nomme(page, 'Xong').click(); await expect(nomme(page, 'Chia sẻ')).toBeEnabled({ timeout: 15_000 }); }

test('partager sur ordinateur : story, message ou publication, l’image copiée au bon format, adresses nues', async ({ page, context }) => {
  test.setTimeout(60_000); await context.grantPermissions(['clipboard-read', 'clipboard-write']); await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await finir(page); await nomme(page, 'Chia sẻ').click(); const d = page.getByRole('dialog'), vus: string[] = [];
  for (const [nom, haut, n] of [['Story', 1920, 1], ['Tin nhắn', 1350, 4], ['Bài đăng', 1350, 4]] as const) {
    await d.getByRole('button', { name: nom, exact: true }).click({ timeout: 15_000 }); await expect(d.getByRole('status')).toHaveText('Đã sao chép ảnh. Bạn chọn app rồi dán vào nhé.', { timeout: 15_000 });
    expect(await page.evaluate(async () => { const [i] = await navigator.clipboard.read(), b = await createImageBitmap(await i.getType('image/png')); return [b.width, b.height]; })).toEqual([1080, haut]);
    const l = await d.getByRole('link').evaluateAll((l) => l.map((a) => ({ url: (a as HTMLAnchorElement).href, rel: (a as HTMLAnchorElement).rel }))); expect(l).toHaveLength(n);
    for (const x of l) { const u = new URL(x.url); expect(u.protocol).toBe('https:'); expect(u.search + u.hash).toBe(''); expect(x.rel).toContain('noreferrer'); vus.push(u.href); }
  }
  expect(new Set(vus).size).toBe(vus.length);
  await context.route(/instagram\.com/, (r) => r.fulfill({ body: 'ok' })); const [f] = await Promise.all([page.waitForEvent('download'), d.getByRole('link', { name: 'Instagram' }).click()]); expect(f.suggestedFilename()).toMatch(/\.jpg$/);
});

test('partager quand la copie est refusée : on propose d’enregistrer', async ({ page }) => {
  test.setTimeout(60_000); await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
  await finir(page); await nomme(page, 'Chia sẻ').click(); const d = page.getByRole('dialog'); await d.getByRole('button', { name: 'Tin nhắn' }).click(); await expect(d.getByRole('status')).toContainText('không cho sao chép');
  const [f] = await Promise.all([page.waitForEvent('download'), d.getByRole('button', { name: 'Lưu ảnh' }).click()]); expect(f.suggestedFilename()).toMatch(/\.jpg$/);
});

test('partager au téléphone : la feuille du système reçoit l’image au format choisi', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'réservé au tactile'); test.setTimeout(60_000);
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: () => true }); Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { const b = await createImageBitmap(d.files![0]); (window as never as { envoi: unknown }).envoi = { cles: Object.keys(d), n: d.files!.length, type: d.files![0].type, taille: [b.width, b.height] }; } }); });
  await finir(page); await nomme(page, 'Chia sẻ').click(); const envoi = () => page.evaluate(() => (window as never as { envoi: unknown }).envoi);
  await nomme(page, 'Story').click({ timeout: 15_000 }); await expect.poll(envoi).toEqual({ cles: ['files'], n: 1, type: 'image/jpeg', taille: [2160, 3840] });
  await nomme(page, 'Bài đăng').click(); await expect.poll(envoi).toEqual({ cles: ['files'], n: 1, type: 'image/jpeg', taille: [2160, 2700] });
});

test('sens de la bande, bande déplacée et tournée, tout s’annule', async ({ page }) => {
  test.setTimeout(60_000); await imprimer(page); await nomme(page, 'Trang trí').click(); const c = page.locator('[data-composition]'); await c.waitFor(); await page.waitForTimeout(600);
  const vue = () => c.evaluate((x: HTMLCanvasElement) => { const v = document.createElement('canvas'); v.width = 24; v.height = 30; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(x, 0, 0, 24, 30); return [...g.getImageData(0, 0, 24, 30).data].map((n) => n >> 4).join(); });
  const haut = await vue(); await nomme(page, 'Ngang').click(); await expect.poll(vue).not.toBe(haut); const large = await vue(); await nomme(page, 'Lưới').click(); await expect.poll(vue).not.toBe(large); await expect(nomme(page, 'Lưới')).toHaveAttribute('aria-pressed', 'true');
  await nomme(page, 'Hoàn tác').click(); await expect(nomme(page, 'Ngang')).toHaveAttribute('aria-pressed', 'true'); await nomme(page, 'Hoàn tác').click(); await expect.poll(vue).toBe(haut);
  // la bande de gauche se saisit comme un sticker
  const b = (await c.boundingBox())!, x = b.x + b.width * 0.28, y = b.y + b.height * 0.5; await page.mouse.click(x, y); await expect(nomme(page, 'Đặt lại chỗ cũ')).toBeDisabled();
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 50, y + 24, { steps: 5 }); await page.mouse.up(); await expect(nomme(page, 'Đặt lại chỗ cũ')).toBeEnabled(); await expect.poll(vue).not.toBe(haut); const bougee = await vue();
  await nomme(page, 'Xoay phải').click(); await expect.poll(vue).not.toBe(bougee); await nomme(page, 'Hoàn tác').click(); await expect.poll(vue).toBe(bougee); await nomme(page, 'Đặt lại chỗ cũ').click(); await expect.poll(vue).toBe(haut);
});

test('une bande déplacée passe devant l’autre et y reste, sa poignée ne quitte pas l’image', async ({ page, isMobile }) => {
  test.setTimeout(60_000); await page.goto('/'); await page.locator('footer').waitFor(); await page.locator('input[type=file][multiple]').setInputFiles([5, 6, 7, 8, 9, 10, 11, 12].map((n) => `public/paintings/opt/bg-${n}-900.webp`));
  await nomme(page, 'In ảnh').click(); await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 }); await nomme(page, 'Trang trí').click(); const c = page.locator('[data-composition]'); await c.waitFor(); await page.waitForTimeout(700);
  const b = (await c.boundingBox())!, X = b.x + b.width * 0.28, Y = b.y + b.height * 0.42, dx = b.width * 0.44, moyenne = (x: number, y: number) => c.evaluate((k: HTMLCanvasElement, [u, v]) => { const m = document.createElement('canvas'); m.width = m.height = 1; const g = m.getContext('2d')!, e = k.width / k.clientWidth; g.imageSmoothingQuality = 'high'; g.drawImage(k, (u - 14) * e, (v - 10) * e, 28 * e, 20 * e, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }, [x - b.x, y - b.y]);
  const proche = (p: number[], q: number[]) => Math.max(...p.map((v, i) => Math.abs(v - q[i]))), gauche = await moyenne(X, Y), droite = await moyenne(X + dx, Y); expect(proche(gauche, droite)).toBeGreaterThan(20);
  // pendant le geste, la bande est un calque posé sur la toile : on lit l'écran, pas la toile
  const ecran = async (x: number, y: number) => page.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const m = document.createElement('canvas'); m.width = m.height = 1; const g = m.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }, `data:image/png;base64,${(await page.screenshot({ clip: { x: x - 14, y: y - 10, width: 28, height: 20 } })).toString('base64')}`);
  await page.mouse.move(X, Y); await page.mouse.down(); await page.mouse.move(X + dx, Y, { steps: 6 }); await page.waitForTimeout(80); expect(proche(await ecran(X + dx, Y), gauche)).toBeLessThan(12);          // devant pendant le geste
  await page.mouse.up(); await page.waitForTimeout(200); expect(proche(await moyenne(X + dx, Y), gauche)).toBeLessThan(8);                                                                                    // et après
  await page.keyboard.press('Escape'); await page.mouse.click(X + dx, Y); await expect(nomme(page, 'Đặt lại chỗ cũ')).toBeEnabled();      // c'est bien elle qu'on reprend
  for (const pas of [1, 2, 3]) { await nomme(page, 'Xoay phải').click(); await page.waitForTimeout(500); const p = (await nomme(page, 'Xoay và phóng to').boundingBox())!; expect(p.x, `quart ${pas}`).toBeGreaterThanOrEqual(b.x - 1); expect(p.x + p.width).toBeLessThanOrEqual(b.x + b.width + 1); expect(p.y).toBeGreaterThanOrEqual(b.y - 1); expect(p.y + p.height).toBeLessThanOrEqual(b.y + b.height + 1); }
  // changer d'onglet rend la barre d'outils normale
  await page.getByRole('tab', { name: 'Nền' }).click(); await expect(nomme(page, 'Đặt lại chỗ cũ')).toHaveCount(0); await expect(nomme(page, 'Viết mặt sau')).toBeVisible();
  await page.getByRole('tab', { name: 'Khung' }).click(); const champ = page.getByRole('textbox', { name: 'Dòng chữ dưới dải ảnh' }), sens = page.locator('.sens'), large = async () => (await sens.boundingBox())!.width; await champ.focus();
  if (isMobile) { await expect.poll(large).toBeLessThan(1); await champ.press('Enter'); } await expect.poll(large).toBeGreaterThan(130);      // sur téléphone, la légende prend la ligne le temps d'écrire
});

test('tourner, agrandir ou glisser une bande ne redessine rien avant de lâcher', async ({ page }) => {
  test.setTimeout(60_000); await imprimer(page); await nomme(page, 'Trang trí').click(); const c = page.locator('[data-composition]'); await c.waitFor(); await page.waitForTimeout(900); const b = (await c.boundingBox())!;
  await page.mouse.click(b.x + b.width * 0.28, b.y + b.height * 0.5); const p = (await nomme(page, 'Xoay và phóng to').boundingBox())!, x = p.x + p.width / 2, y = p.y + p.height / 2; await page.waitForTimeout(500);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 12, y - 4, { steps: 3 }); await page.waitForTimeout(60);
  await page.evaluate(() => { const w = window as never as { dessins: number }; w.dessins = 0; for (const m of ['drawImage', 'fillRect', 'clearRect'] as const) { const f = CanvasRenderingContext2D.prototype[m] as (...a: unknown[]) => void; (CanvasRenderingContext2D.prototype as never as Record<string, unknown>)[m] = function (this: unknown, ...a: unknown[]) { w.dessins++; return f.apply(this, a); }; } });
  const dessins = () => page.evaluate(() => (window as never as { dessins: number }).dessins), angle = () => page.locator('.outline-seine').evaluate((e) => (e as HTMLElement).style.transform), avant = await angle();
  await page.mouse.move(x - 60, y - 70, { steps: 12 }); await page.waitForTimeout(60); expect(await angle()).not.toBe(avant); expect(await dessins()).toBe(0);
  await page.mouse.up(); await expect.poll(dessins).toBeGreaterThan(0); await expect(nomme(page, 'Đặt lại chỗ cũ')).toBeEnabled();
});

test('écran final : options au-dessus, deux boutons, pas de crédit ; sur iPhone l’image va dans Photos', async ({ page }) => {
  test.setTimeout(60_000); const telecharges: string[] = []; page.on('download', (d) => telecharges.push(d.suggestedFilename()));
  await page.addInitScript(() => { Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)' }); Object.defineProperty(navigator, 'canShare', { value: () => true }); let n = 0; Object.defineProperty(navigator, 'share', { value: async () => { if (!n++) throw new DOMException('', 'AbortError'); } }); });
  await finir(page); const y = async (l: ReturnType<typeof nomme>) => (await l.boundingBox())!.y, options = page.locator('.panneau-fin .bascule'); expect(await options.count()).toBe(2); for (const o of await options.all()) expect(await y(o)).toBeLessThan(await y(nomme(page, 'Lưu ảnh')));
  await expect(page.locator('.panneau-fin')).not.toContainText(/Nguyen Minh|máy của bạn/); await expect(nomme(page, 'Lưu ảnh')).toBeInViewport({ ratio: 1 }); await expect(nomme(page, 'Góp ý')).toBeInViewport({ ratio: 1 });
  await nomme(page, 'Lưu ảnh').click(); await page.waitForTimeout(300); await expect(nomme(page, 'Lưu ảnh')).toBeVisible();      // feuille refermée sans rien garder : on ne dit pas « enregistré »
  await nomme(page, 'Lưu ảnh').click(); await expect(nomme(page, 'Đã lưu ảnh')).toBeVisible(); await expect(nomme(page, 'Lưu ảnh')).toBeVisible(); expect(telecharges).toEqual([]);
});

test('l’aperçu du site dans une messagerie a une image', async ({ request }) => {
  const html = await (await request.get('/')).text(), url = /property="og:image" content="([^"]+)"/.exec(html)?.[1]; expect(url).toBeTruthy(); expect(html).toContain('summary_large_image');
  const r = await request.get(new URL(url!).pathname); expect(r.ok()).toBe(true); expect(r.headers()['content-type']).toBe('image/jpeg');
});
