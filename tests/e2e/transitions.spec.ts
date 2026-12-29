import { expect, test, type Page } from '@playwright/test';

const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), stage = (e: string) => `main[data-stage="${e}"]`, F = [5, 6, 9, 11].map((n) => `public/paintings/opt/bg-${n}-900.webp`);
type Passage = { direction?: string; from?: string; to?: string; photos: number };
/** Notes every animated transition: its direction, the stages, and what the screen being left showed when the browser photographed it. */
const record = (page: Page) => page.addInitScript(() => {
  const l: Passage[] = ((window as never as { passages: Passage[] }).passages = []), where = () => document.querySelector('main')?.dataset.stage, f = Document.prototype.startViewTransition;
  Document.prototype.startViewTransition = function (run) { const p: Passage = { direction: document.documentElement.dataset.direction, photos: 0 }; l.push(p); return f.call(this, () => { p.from = where(); p.photos = document.querySelectorAll('.thumb').length; const r = (run as () => void)(); p.to = where(); return r; }); };
});
const passages = (page: Page) => page.evaluate(() => (window as never as { passages: Passage[] }).passages);

test('preloading: it waits until everything is painted, then fades away', async ({ page }) => {
  await page.addInitScript(() => { new MutationObserver((_, o) => { if (!document.querySelector('.prelude[data-leaving]')) return; o.disconnect(); const i = document.querySelector<HTMLImageElement>('main picture img')!; (window as never as { seen: unknown }).seen = { painting: i.complete && i.naturalWidth > 0, booth: document.querySelector<HTMLElement>('[data-booth]')!.style.opacity, button: !!document.querySelector('.btn-inverse') }; }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-leaving'] }); });
  await page.route(/paintings\/opt\/bg-14-\d+\./, async (r) => { await new Promise((ok) => setTimeout(ok, 1800)); await r.continue(); });
  await page.goto('/', { waitUntil: 'commit' }); const p = page.locator('.prelude'); await expect(p).toBeVisible(); await page.waitForTimeout(1300); await expect(p).toBeVisible(); await expect(p).not.toHaveAttribute('data-leaving');
  await expect(p).toHaveCount(0, { timeout: 8000 }); expect(await page.evaluate(() => (window as never as { seen: unknown }).seen)).toEqual({ painting: true, booth: '1', button: true });
});

test('preloading: a painting that never arrives locks nobody in', async ({ page }) => {
  await page.route(/paintings\/opt\//, (r) => r.abort()); await page.goto('/'); await expect(page.locator('.prelude')).toHaveCount(0, { timeout: 8000 }); await named(page, 'Vào chụp').click(); await expect(page.locator(stage('booth'))).toBeVisible();
});

test('preloading: without its characters, it does not wait for the scene', async ({ page }) => {
  await page.route(/paintings\/prelude\//, (r) => new Promise((ok) => setTimeout(ok, 9000)).then(() => r.abort()).catch(() => {})); const t0 = Date.now(); await page.goto('/', { waitUntil: 'commit' }); await expect(page.locator('.prelude')).toHaveCount(0, { timeout: 8000 }); expect(Date.now() - t0).toBeLessThan(6500);
});

test('every stage goes forward or back in a single movement, without emptying the screen being left', async ({ page }) => {
  test.setTimeout(60_000); await record(page); await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4);
  const n = await page.evaluate(() => history.length); await named(page, 'In ảnh').evaluate((b: HTMLElement) => { b.click(); b.click(); }); await expect(page.locator(stage('print'))).toBeVisible(); expect(await page.evaluate(() => history.length)).toBe(n + 1);      // two taps in the same frame: a single stage
  await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await named(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await page.waitForTimeout(900); await named(page, 'Xong').click(); await expect(page.locator('.finish-image').locator('canvas, img')).toHaveCount(1); await page.locator('[data-result]').waitFor();
  await page.goBack(); await expect(page.locator(stage('decorate'))).toBeVisible(); await page.waitForTimeout(800); await page.goBack(); await expect(page.locator(stage('review'))).toBeVisible(); await page.waitForTimeout(800);
  await named(page, 'Chụp lại từ đầu').click(); await page.waitForTimeout(450); await named(page, 'Xoá 4 tấm này?').click(); await expect(page.locator(stage('booth'))).toBeVisible(); await expect(named(page, 'Bắt đầu chụp')).toBeEnabled();
  expect(await passages(page)).toEqual([
    { direction: 'forward', from: 'home', to: 'review', photos: 0 }, { direction: 'forward', from: 'review', to: 'print', photos: 4 }, { direction: 'forward', from: 'print', to: 'decorate', photos: 0 }, { direction: 'forward', from: 'decorate', to: 'finish', photos: 0 },
    { direction: 'back', from: 'finish', to: 'decorate', photos: 0 }, { direction: 'back', from: 'decorate', to: 'review', photos: 0 }, { direction: 'forward', from: 'review', to: 'booth', photos: 4 },
  ]);
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.direction ?? null)).toBeNull();
});

test('going back during a transition, or a browser without transitions: the right stage shows', async ({ page }) => {
  await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await expect(named(page, 'Tấm 4')).toBeVisible(); await page.waitForTimeout(900);
  await named(page, 'In ảnh').evaluate((b: HTMLElement) => { b.click(); history.back(); }); await page.waitForTimeout(1200); await expect(page.locator(stage('review'))).toBeVisible(); await expect(named(page, 'Tấm 4')).toBeVisible();
  await page.addInitScript(() => { delete (Document.prototype as Partial<Document>).startViewTransition; }); await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await named(page, 'In ảnh').click(); await expect(page.locator(stage('print'))).toBeVisible(); await page.goBack(); await expect(named(page, 'Tấm 4')).toBeVisible();
});

test('changing format: going back to one already seen is immediate, and nothing moves around the image', async ({ page, isMobile }) => {
  test.setTimeout(60_000); await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await named(page, 'In ảnh').click(); await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await named(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await named(page, 'Xong').click();
  const ratio = () => page.locator('[data-result]').evaluate((i: HTMLImageElement) => Math.round((i.naturalWidth / i.naturalHeight) * 100) / 100), panel = async () => { const b = (await page.locator('.panel-finish').boundingBox())!; return [b.x, b.y].map(Math.round); };
  await expect.poll(ratio).toBe(0.8); const place = await panel(); await named(page, 'Story 9:16').click(); await expect.poll(ratio).toBe(0.56); await named(page, 'Vuông 1:1').click(); await expect.poll(ratio).toBe(1);
  // the image is already made: it is there on the next frame
  expect(await named(page, 'Bài đăng 4:5').evaluate(async (b: HTMLElement) => { b.click(); await new Promise(requestAnimationFrame); const i = document.querySelector<HTMLImageElement>('[data-result]'); return i && i.naturalWidth / i.naturalHeight; })).toBeCloseTo(0.8, 2); await expect(named(page, 'Lưu ảnh')).toBeEnabled();
  await expect(page.locator('.finish-image img')).toHaveCount(1); if (!isMobile) expect(await panel()).toEqual(place);
});
