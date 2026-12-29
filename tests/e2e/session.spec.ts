import { expect, test, type Page } from '@playwright/test';
import { MUSIC } from '../../src/config';
import { noMusic } from './helpers';

const stage = (e: string) => `main[data-stage="${e}"]`;
async function enter(page: Page) {
  await page.goto('/'); await page.getByRole('button', { name: 'Vào chụp' }).click();
  await expect(page.getByRole('button', { name: 'Bắt đầu chụp' })).toBeEnabled();
}

test('@rhythm: eight poses on time, then the machine', async ({ page }) => {
  test.setTimeout(100_000);
  const outgoing: string[] = [], audio: string[] = []; page.on('request', (r) => { if (r.url().includes('/audio/')) audio.push(r.url()); });
  page.on('request', (r) => { if (r.method() !== 'GET' || !r.url().startsWith('http://localhost:3217') && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) outgoing.push(`${r.method()} ${r.url()}`); });
  await enter(page);
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await expect(page.getByRole('button', { name: 'Tựa đầu vào nhau' })).toBeVisible();
  const measuring = page.waitForFunction(() => { const v = document.querySelector<HTMLElement>('[data-lag-max]')?.dataset.lagMax; if (v) (window as never as { e: string }).e = v; return document.querySelector('main[data-stage="review"]') !== null; }, undefined, { timeout: 55_000, polling: 'raf' });
  await measuring;
  const gap = Number(await page.evaluate(() => (window as never as { e: string }).e));
  test.info().annotations.push({ type: 'max lag (ms)', description: String(gap) }); console.log('max lag', gap, 'ms');
  expect(gap).toBeLessThan(50);
  await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(8);
  // with music the machine starts by itself; without it, we press
  if (MUSIC) { await expect(page.getByRole('button', { name: 'In ảnh', exact: true }).locator('.gauge')).toBeAttached(); await expect(page.getByText('Máy tự in sau 8 giây')).toBeAttached(); }
  else { expect(audio).toEqual([]); await page.getByRole('button', { name: 'In ảnh', exact: true }).click(); }
  await expect(page.locator(stage('print'))).toBeVisible({ timeout: 11_000 });
  await expect(page.locator('[data-finished="true"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Dải để giữ' })).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Lưu ảnh' }).click()]);
  expect(file.suggestedFilename()).toMatch(/^tet-photobooth-.*\.jpg$/);
  expect(outgoing).toEqual([]);
});

test('at your own pace without audio: 3 squares, then retake one', async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => { delete (window as { AudioContext?: unknown }).AudioContext; });
  await enter(page);
  await noMusic(page);
  await page.getByRole('combobox', { name: 'Khổ ảnh' }).selectOption('strip3');
  await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3');
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await expect(page.locator(stage('review'))).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(3);
  await page.waitForTimeout(3500);
  await expect(page.locator(stage('review'))).toBeVisible();                 // no automatic start without music
  await page.getByRole('button', { name: 'Tấm 2' }).click();
  await page.getByRole('button', { name: 'Chụp lại tấm này' }).click();
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await expect(page.locator(stage('review'))).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(3);
});

test('import: the format adapts, an unreadable file is reported, the machine speeds up', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Vào chụp' })).toBeVisible();
  await page.locator('footer').waitFor();
  const jpg = ['bg-1', 'bg-2', 'bg-3', 'bg-4'].map((n) => `public/paintings/opt/${n}-900.webp`);
  await page.locator('input[type=file][multiple]').setInputFiles([...jpg]);
  await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4);
  await page.goBack();
  await page.locator('input[type=file][multiple]').setInputFiles([{ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no') }]);
  await expect(page.getByRole('alert').filter({ hasText: 'không mở được' })).toBeVisible();
  await page.locator('input[type=file][multiple]').setInputFiles(jpg);
  await page.getByRole('button', { name: 'In ảnh' }).click();
  await expect(page.locator(stage('print'))).toBeVisible();
  await page.waitForTimeout(1200); await page.mouse.click(150, 300); await page.mouse.click(150, 300);
  await expect(page.locator('[data-finished="true"]')).toBeVisible({ timeout: 1500 });
  await page.getByRole('button', { name: 'Dải để giữ' }).or(page.getByRole('button', { name: 'Tấm 1' })).first().click(); await expect(page.getByRole('dialog').getByRole('button', { name: 'Đóng' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Trang trí' })).toHaveCount(0); await page.getByRole('dialog').getByRole('button', { name: 'Đóng' }).click();
  await page.getByRole('button', { name: 'Chụp lượt mới' }).click(); await page.getByRole('button', { name: 'Chụp luôn, không lưu' }).click();
  await expect(page.locator(stage('booth'))).toBeVisible();
});

test('camera lost mid-session: the poses already taken stay', async ({ page }) => {
  await enter(page);
  await noMusic(page);
  await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3');
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await page.waitForTimeout(3600);
  await page.locator('video').evaluate((v: HTMLVideoElement) => (v.srcObject as MediaStream).getVideoTracks()[0].dispatchEvent(new Event('ended')));
  await expect(page.getByRole('alert').filter({ hasText: 'Camera vừa bị ngắt' })).toBeVisible();
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByText('Còn 3 tấm nữa')).toBeVisible();
  await page.getByRole('button', { name: 'Chụp nốt' }).click();
  await expect(page.locator('.on-dark [aria-hidden] > span')).toHaveCount(3);      // three segments: three poses are missing
});

test('the same photo keeps its grain, and the export is identical every time', async ({ page }) => {
  await page.goto('/dev/film'); await page.waitForFunction(() => '__printPhoto' in window);
  const r = await page.evaluate(() => {
    const printPhoto = (window as never as { __printPhoto: (w: number, h: number) => HTMLCanvasElement }).__printPhoto;
    const read = (c: HTMLCanvasElement, w: number, h: number) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
    const a = read(printPhoto(1056, 792), 1056, 792), b = read(printPhoto(1056, 792), 1056, 792); let identical = 0; for (let i = 0; i < a.length; i++) if (a[i] === b[i]) identical++;
    // correlation of the grain between the thumbnail and the export reduced to the same size
    const p = read(printPhoto(264, 198), 264, 198), g = read(printPhoto(1056, 792), 264, 198); const X: number[] = [], Y: number[] = []; for (let y = 4; y < 60; y++) for (let x = 4; x < 22; x++) { const i = (y * 264 + x) * 4; X.push(p[i]); Y.push(g[i]); }
    const m = (l: number[]) => l.reduce((s, v) => s + v, 0) / l.length, mx = m(X), my = m(Y); let xy = 0, xx = 0, yy = 0; X.forEach((v, i) => { xy += (v - mx) * (Y[i] - my); xx += (v - mx) ** 2; yy += (Y[i] - my) ** 2; });
    return { identical: identical / a.length, correlation: xy / Math.sqrt(xx * yy) };
  });
  console.log(r); expect(r.identical).toBe(1); expect(r.correlation).toBeGreaterThan(0.5);
});
