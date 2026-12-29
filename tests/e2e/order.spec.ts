import { expect, test, type Page } from '@playwright/test';

const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), F = (...l: number[]) => l.map((n) => `public/paintings/opt/bg-${n}-900.webp`);
/** The end of the transition between two stages: before that, nothing can be touched. */
async function settled(page: Page) { await expect(page.locator('main[data-stage="review"]')).toBeVisible(); await page.waitForFunction(() => !document.documentElement.dataset.direction); await page.waitForTimeout(150); }
async function importPhotos(page: Page, l: string[]) { await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(l); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(l.length); await settled(page); }
/** The average colour of each photo, in display order: enough to recognise them. */
const photos = (page: Page) => page.getByRole('button', { name: /^Tấm \d$/ }).evaluateAll((l) => l.map((b) => { const v = document.createElement('canvas'); v.width = v.height = 1; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(b.querySelector('canvas')!, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); }));
/** A real drag: by finger on a phone, otherwise by mouse. */
async function slide(page: Page, touchScreen: boolean, from: string, to: string) {
  const middle = async (n: string) => { const b = (await named(page, n).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2]; }, [x, y] = await middle(from), [X, Y] = await middle(to), step = Array.from({ length: 8 }, (_, i) => [x + ((X - x) * (i + 1)) / 8, y + ((Y - y) * (i + 1)) / 8]);
  if (!touchScreen) { await page.mouse.move(x, y); await page.mouse.down(); for (const [a, b] of step) await page.mouse.move(a, b); await page.mouse.up(); }
  else { const c = await page.context().newCDPSession(page), t = (type: 'touchStart' | 'touchMove' | 'touchEnd', p: number[][]) => c.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([a, b]) => ({ x: a, y: b })) }); await t('touchStart', [[x, y]]); for (const p of step) await t('touchMove', [p]); await t('touchEnd', []); }
  await page.waitForTimeout(450);
}

test('dragging a photo changes the order, a plain tap selects it', async ({ page, isMobile }) => {
  await importPhotos(page, F(5, 6, 9, 11)); const [a, b, c, d] = await photos(page); expect(new Set([a, b, c, d]).size).toBe(4);
  await slide(page, isMobile, 'Tấm 1', 'Tấm 3'); expect(await photos(page)).toEqual([b, c, a, d]); await expect(named(page, 'In ảnh')).toBeVisible();      // a drag selects nothing
  await slide(page, isMobile, 'Tấm 4', 'Tấm 1'); expect(await photos(page)).toEqual([d, b, c, a]);
  await named(page, 'Tấm 2').click(); await expect(page.locator('.panel-bottom').getByRole('button')).toHaveText(['Chụp lại tấm này', 'Căn chỉnh']);
  await named(page, 'Tấm 2').press('ArrowDown'); expect(await photos(page)).toEqual([d, c, b, a]); await expect(named(page, 'Tấm 3')).toBeFocused();
  await page.mouse.click(8, 400); await expect(page.locator('.panel-bottom').getByRole('button')).toHaveText(['Chụp lại từ đầu', 'In ảnh']);
});

test('the first photo shows once that it can be moved, never with reduced motion', async ({ page }) => {
  await page.addInitScript(() => { const w = window as never as { n: number }, f = Element.prototype.animate; w.n = 0; Element.prototype.animate = function (...a) { if (this.classList.contains('thumb')) w.n++; return f.apply(this, a); }; }); const n = () => page.evaluate(() => (window as never as { n: number }).n);
  await importPhotos(page, F(5, 6, 9, 11)); await expect.poll(n).toBe(1); await named(page, 'Quay lại').click(); await page.locator('footer').waitFor(); await page.locator('input[type=file][multiple]').setInputFiles(F(5, 6, 9, 11)); await expect(named(page, 'Tấm 4')).toBeVisible(); await page.waitForTimeout(1200); expect(await n()).toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await importPhotos(page, F(5, 6, 9, 11)); await page.waitForTimeout(800); expect(await n()).toBe(0);
});

test('two strips: photos swap from one to the other', async ({ page, isMobile }) => {
  await importPhotos(page, F(5, 6, 9, 11, 7, 8, 10, 12)); const l = await photos(page); await slide(page, isMobile, 'Tấm 2', 'Tấm 7'); const x = [...l]; [x[1], x[6]] = [l[6], l[1]]; expect(await photos(page)).toEqual(x);
});

test('reframe a photo, then start all over in two taps', async ({ page }) => {
  await importPhotos(page, F(5, 6, 9, 11)); const before = await photos(page); await named(page, 'Tấm 2').click(); await named(page, 'Căn chỉnh').click(); const d = page.getByRole('dialog'), z = d.locator('[data-crop]');
  await d.getByRole('slider').fill('2'); await page.waitForTimeout(300); const b = (await z.boundingBox())!; await page.mouse.move(b.x + 60, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + 160, b.y + 90, { steps: 4 }); await page.mouse.up();
  await d.getByRole('button', { name: 'Xong' }).click(); await expect(d).toBeHidden(); await page.waitForTimeout(300); const after = await photos(page); expect(after[1]).not.toBe(before[1]); expect([after[0], after[2], after[3]]).toEqual([before[0], before[2], before[3]]);
  await named(page, 'Chụp lại từ đầu').dblclick(); await expect(named(page, 'Xoá 4 tấm này?')).toBeVisible(); await page.waitForTimeout(450);      // a double tap erases nothing
  await expect(page.locator('main[data-stage="review"]')).toBeVisible();
  await named(page, 'Xoá 4 tấm này?').click(); await expect(page.locator('main[data-stage="booth"]')).toBeVisible(); await expect(page.getByRole('combobox', { name: 'Màu phim' })).toBeVisible();
});

test('moving a photo afterwards keeps the decoration', async ({ page, isMobile }) => {
  test.setTimeout(60_000); const decorate = async () => { await named(page, 'In ảnh').click(); await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await named(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); };
  await importPhotos(page, F(5, 6, 9, 11)); const [a, b, c, d] = await photos(page); await decorate(); await named(page, 'Ngang').click(); await page.getByRole('textbox', { name: 'Dòng chữ dưới dải ảnh' }).fill('Đà Lạt'); await named(page, 'Quay lại').click();
  await settled(page); await slide(page, isMobile, 'Tấm 1', 'Tấm 3'); expect(await photos(page)).toEqual([b, c, a, d]); await decorate(); await expect(named(page, 'Ngang')).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('textbox', { name: 'Dòng chữ dưới dải ảnh' })).toHaveValue('Đà Lạt');
});
