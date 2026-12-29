import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { noMusic } from './helpers';

test('the session becomes a video: it is made on the spot, can be watched and saved', async ({ page }) => {
  test.setTimeout(90_000); const outgoing: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET') outgoing.push(r.url()); });
  await page.addInitScript(() => { delete (window as { AudioContext?: unknown }).AudioContext; });
  await page.goto('/'); await page.getByRole('button', { name: 'Vào chụp' }).click(); await expect(page.getByRole('button', { name: 'Bắt đầu chụp' })).toBeEnabled();
  await noMusic(page); await page.getByRole('combobox', { name: 'Khổ ảnh' }).selectOption('strip3'); await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3');
  await page.getByRole('button', { name: 'Bắt đầu chụp' }).click(); const n = (name: string) => page.getByRole('button', { name, exact: true });
  await n('In ảnh').click({ timeout: 30_000 }); await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await n('Trang trí').click(); await page.locator('[data-composition]').waitFor(); await n('Xong').click();
  await n('Video').click(); const v = page.locator('video[src^="blob:"]'); await expect(v).toBeVisible({ timeout: 45_000 });
  await expect.poll(() => v.evaluate((x: HTMLVideoElement) => [x.videoWidth, x.videoHeight, x.duration > 3 && x.duration < 9])).toEqual([1080, 1350, true]);
  // the slots fill one after another: the empty strip is darker than the finished strip
  const light = (t: number) => v.evaluate(async (x: HTMLVideoElement, s) => { x.pause(); await new Promise((ok) => { x.onseeked = ok; x.currentTime = s; }); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(x, x.videoWidth * 0.42, x.videoHeight * 0.45, 170, 120, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).reduce((a, b) => a + b); }, t);
  expect(await light(0.6)).toBeLessThan((await light(0.1)) - 60);
  const [f] = await Promise.all([page.waitForEvent('download'), n('Lưu video').click()]); expect(f.suggestedFilename()).toMatch(/\.mp4$/); expect(readFileSync(await f.path()).subarray(4, 8).toString()).toBe('ftyp');
  await n('Ảnh').click(); await expect(v).toHaveCount(0); await expect(n('Lưu ảnh')).toBeEnabled(); expect(outgoing).toEqual([]);
});

test('imported photos have no video', async ({ page }) => {
  await page.goto('/'); await page.locator('footer').waitFor(); await page.locator('input[type=file][multiple]').setInputFiles([1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`)); const n = (name: string) => page.getByRole('button', { name, exact: true });
  await n('In ảnh').click(); await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await n('Trang trí').click(); await page.locator('[data-composition]').waitFor(); await n('Xong').click(); await expect(n('Chia sẻ')).toBeEnabled({ timeout: 15_000 }); await expect(n('Video')).toHaveCount(0);
});
