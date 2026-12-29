import { expect, test, type Page } from '@playwright/test';
import { MUSIQUE } from '../../src/config';
import { sansMusique } from './aide';

const etape = (e: string) => `main[data-etape="${e}"]`;
async function entrer(page: Page) {
  await page.goto('/'); await page.getByRole('button', { name: 'Vào chụp' }).click();
  await expect(page.getByRole('button', { name: 'Bắt đầu chụp' })).toBeEnabled();
}

test('@rythme : huit poses à l’heure, puis la machine', async ({ page }) => {
  test.setTimeout(100_000);
  const sorties: string[] = [], audio: string[] = []; page.on('request', (r) => { if (r.url().includes('/audio/')) audio.push(r.url()); });
  page.on('request', (r) => { if (r.method() !== 'GET' || !r.url().startsWith('http://localhost:3217') && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) sorties.push(`${r.method()} ${r.url()}`); });
  await entrer(page);
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await expect(page.getByRole('button', { name: 'Tựa đầu vào nhau' })).toBeVisible();
  const mesure = page.waitForFunction(() => { const v = document.querySelector<HTMLElement>('[data-ecart-max]')?.dataset.ecartMax; if (v) (window as never as { e: string }).e = v; return document.querySelector('main[data-etape="review"]') !== null; }, undefined, { timeout: 55_000, polling: 'raf' });
  await mesure;
  const ecart = Number(await page.evaluate(() => (window as never as { e: string }).e));
  test.info().annotations.push({ type: 'écart max (ms)', description: String(ecart) }); console.log('écart max', ecart, 'ms');
  expect(ecart).toBeLessThan(50);
  await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(8);
  // en musique la machine part seule ; sans elle, on appuie
  if (MUSIQUE) { await expect(page.getByRole('button', { name: 'In ảnh', exact: true }).locator('.jauge')).toBeAttached(); await expect(page.getByText('Máy tự in sau 8 giây')).toBeAttached(); }
  else { expect(audio).toEqual([]); await page.getByRole('button', { name: 'In ảnh', exact: true }).click(); }
  await expect(page.locator(etape('print'))).toBeVisible({ timeout: 11_000 });
  await expect(page.locator('[data-fini="true"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Dải để giữ' })).toBeVisible();
  const [fichier] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Lưu ảnh' }).click()]);
  expect(fichier.suggestedFilename()).toMatch(/^tet-photobooth-.*\.jpg$/);
  expect(sorties).toEqual([]);
});

test('à son rythme sans audio : 3 carrées, puis en refaire une', async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => { delete (window as { AudioContext?: unknown }).AudioContext; });
  await entrer(page);
  await sansMusique(page);
  await page.getByRole('combobox', { name: 'Khổ ảnh' }).selectOption('strip3');
  await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3');
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await expect(page.locator(etape('review'))).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(3);
  await page.waitForTimeout(3500);
  await expect(page.locator(etape('review'))).toBeVisible();                 // pas de départ automatique hors musique
  await page.getByRole('button', { name: 'Tấm 2' }).click();
  await page.getByRole('button', { name: 'Chụp lại tấm này' }).click();
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await expect(page.locator(etape('review'))).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(3);
});

test('import : le format s’adapte, un fichier illisible est signalé, la machine s’accélère', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Vào chụp' })).toBeVisible();
  await page.locator('footer').waitFor();
  const jpg = ['bg-1', 'bg-2', 'bg-3', 'bg-4'].map((n) => `public/paintings/opt/${n}-900.webp`);
  await page.locator('input[type=file][multiple]').setInputFiles([...jpg]);
  await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4);
  await page.goBack();
  await page.locator('input[type=file][multiple]').setInputFiles([{ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('non') }]);
  await expect(page.getByRole('alert').filter({ hasText: 'không mở được' })).toBeVisible();
  await page.locator('input[type=file][multiple]').setInputFiles(jpg);
  await page.getByRole('button', { name: 'In ảnh' }).click();
  await expect(page.locator(etape('print'))).toBeVisible();
  await page.waitForTimeout(1200); await page.mouse.click(150, 300); await page.mouse.click(150, 300);
  await expect(page.locator('[data-fini="true"]')).toBeVisible({ timeout: 1500 });
  await page.getByRole('button', { name: 'Dải để giữ' }).or(page.getByRole('button', { name: 'Tấm 1' })).first().click(); await expect(page.getByRole('dialog').getByRole('button', { name: 'Đóng' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Trang trí' })).toHaveCount(0); await page.getByRole('dialog').getByRole('button', { name: 'Đóng' }).click();
  await page.getByRole('button', { name: 'Chụp lượt mới' }).click(); await page.getByRole('button', { name: 'Chụp luôn, không lưu' }).click();
  await expect(page.locator(etape('booth'))).toBeVisible();
});

test('caméra coupée en pleine séance : les poses prises restent', async ({ page }) => {
  await entrer(page);
  await sansMusique(page);
  await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3');
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await page.waitForTimeout(3600);
  await page.locator('video').evaluate((v: HTMLVideoElement) => (v.srcObject as MediaStream).getVideoTracks()[0].dispatchEvent(new Event('ended')));
  await expect(page.getByRole('alert').filter({ hasText: 'Camera vừa bị ngắt' })).toBeVisible();
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByText('Còn 3 tấm nữa')).toBeVisible();
  await page.getByRole('button', { name: 'Chụp nốt' }).click();
  await expect(page.locator('.sur-sombre [aria-hidden] > span')).toHaveCount(3);      // trois segments : il manque trois poses
});

test('la même photo garde son grain, et l’export est identique d’une fois à l’autre', async ({ page }) => {
  await page.goto('/dev/film'); await page.waitForFunction(() => '__tirer' in window);
  const r = await page.evaluate(() => {
    const tirer = (window as never as { __tirer: (w: number, h: number) => HTMLCanvasElement }).__tirer;
    const lire = (c: HTMLCanvasElement, w: number, h: number) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
    const a = lire(tirer(1056, 792), 1056, 792), b = lire(tirer(1056, 792), 1056, 792); let identiques = 0; for (let i = 0; i < a.length; i++) if (a[i] === b[i]) identiques++;
    // corrélation du grain entre la vignette et l'export réduit à la même taille
    const p = lire(tirer(264, 198), 264, 198), g = lire(tirer(1056, 792), 264, 198); const X: number[] = [], Y: number[] = []; for (let y = 4; y < 60; y++) for (let x = 4; x < 22; x++) { const i = (y * 264 + x) * 4; X.push(p[i]); Y.push(g[i]); }
    const m = (l: number[]) => l.reduce((s, v) => s + v, 0) / l.length, mx = m(X), my = m(Y); let xy = 0, xx = 0, yy = 0; X.forEach((v, i) => { xy += (v - mx) * (Y[i] - my); xx += (v - mx) ** 2; yy += (Y[i] - my) ** 2; });
    return { identiques: identiques / a.length, correlation: xy / Math.sqrt(xx * yy) };
  });
  console.log(r); expect(r.identiques).toBe(1); expect(r.correlation).toBeGreaterThan(0.5);
});
