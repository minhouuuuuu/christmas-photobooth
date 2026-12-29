import { expect, test, type Page } from '@playwright/test';

const F = [1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`), tab = (page: Page, name: string) => page.getByRole('tab', { name }).click(), named = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function editor(page: Page) {
  await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await named(page, 'In ảnh').click();
  await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await named(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await expect.poll(() => page.evaluate(() => document.documentElement.dataset.direction)).toBeUndefined();
}
/** The cells of a row: same height, same line, same gap between them. */
const row = (page: Page, sel: string) => page.locator(sel).evaluateAll((l) => { const r = l.map((x) => x.getBoundingClientRect()), e = r.slice(1).map((x, i) => Math.round(x.left - r[i].right)); return { n: l.length, lines: new Set(r.map((x) => Math.round(x.top))).size, gaps: [...new Set(e)], bottom: Math.max(...r.map((x) => x.bottom)) }; });

test.skip(({ viewport }) => (viewport?.width ?? 0) >= 900, 'the phone panel');
test('phone: one row per subject, nothing overflows, nothing is missing', async ({ page }) => {
  test.setTimeout(60_000); for (const h of [664, 640]) {
    await page.setViewportSize({ width: h === 640 ? 360 : 390, height: h }); await editor(page);
    for (const o of ['Khung', 'Sticker', 'Chữ', 'Màu phim', 'Nền']) {
      await tab(page, o); const d = await page.locator('.panel-body').evaluate((x) => { const p = x.getBoundingClientRect(), r = [...x.querySelectorAll('button, input, output')].map((e) => e.getBoundingClientRect()).filter((e) => e.width); return { overflow: x.scrollHeight - x.clientHeight, empty: Math.round(p.bottom - Math.max(...r.map((e) => e.bottom))), top: Math.round(Math.min(...r.map((e) => e.top)) - p.top) }; });
      expect(d.overflow, o).toBeLessThanOrEqual(0); expect(d.empty, o).toBeGreaterThanOrEqual(8); expect(d.empty, o).toBeLessThanOrEqual(24); expect(d.top, o).toBeGreaterThanOrEqual(0);
    }
  }
  await tab(page, 'Màu phim'); const films = await row(page, '.visual-choice'); expect(films).toMatchObject({ lines: 1, gaps: [12] }); expect(films.n).toBeGreaterThan(8);
  expect((await page.locator('.shelf').first().boundingBox())!.y).toBeGreaterThanOrEqual(films.bottom - 1); expect(await page.getByRole('slider').count()).toBe(1);      // the settings are just under the films, one slider at a time
  await tab(page, 'Nền'); await named(page, 'Hoạ tiết').click(); expect(await row(page, '.lane > .tile')).toMatchObject({ lines: 1, gaps: [8] }); await named(page, 'Màu trơn').click(); expect(await row(page, '.lane > .tile')).toMatchObject({ n: 14, lines: 1, gaps: [8] });
  await tab(page, 'Sticker'); expect(await row(page, '.lane > .tile')).toMatchObject({ lines: 1, gaps: [8] });
});

test('phone: a changed setting keeps a dot, the open shelf stays open', async ({ page }) => {
  await editor(page); await tab(page, 'Màu phim'); await named(page, 'Hạt phim').click(); await page.getByRole('slider', { name: 'Hạt phim' }).fill('1.5'); await expect(page.locator('output')).toHaveText('150');
  await expect(named(page, 'Hạt phim')).toHaveAttribute('data-value', '150'); await expect(named(page, 'Độ đậm')).not.toHaveAttribute('data-value');
  await tab(page, 'Khung'); await tab(page, 'Màu phim'); await expect(page.getByRole('slider', { name: 'Hạt phim' })).toHaveValue('1.5'); await named(page, 'Hoàn tác').click(); await expect(page.locator('output')).toHaveText('100');
});

test('phone: going back to a tab shows everything, right away', async ({ page }) => {
  await editor(page); const filled = () => page.locator('.panel-body canvas').evaluateAll((l) => l.filter((c) => { const x = c as HTMLCanvasElement; return x.getContext('2d')!.getImageData(x.width >> 1, x.height >> 1, 1, 1).data[3] > 0; }).length);
  await expect.poll(filled).toBe(7); await tab(page, 'Chữ'); await expect(page.locator('.panel-body canvas')).toHaveCount(0);
  // right after the tap, before a single frame more: the seven frames are already drawn
  expect(await page.evaluate(async () => { (document.querySelector('[role=tab]') as HTMLElement).click(); await Promise.resolve(); await new Promise((ok) => setTimeout(ok)); return [...document.querySelectorAll<HTMLCanvasElement>('.panel-body canvas')].filter((x) => x.getContext('2d')!.getImageData(x.width >> 1, x.height >> 1, 1, 1).data[3] > 0).length; })).toBe(7);
});

test('phone: the page extends the sheet behind the browser bar', async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor); await page.goto('/'); const dark = await background(); await editor(page); const light = await background();
  expect(light).not.toBe(dark); expect(light).toBe(await page.locator('.panel').evaluate((x) => getComputedStyle(x).backgroundColor));
});

test('phone: the keyboard opens and closes, the composition keeps its size', async ({ page }) => {
  await editor(page); const c = page.locator('[data-composition]'), top = async () => Math.round((await c.boundingBox())!.height), before = await top(); await tab(page, 'Chữ'); const field = page.getByLabel('Viết gì đó'); await field.focus();
  // the iPhone, keyboard open: the window claims to be smaller, without announcing it, and says nothing more when it closes
  await page.evaluate(() => Object.defineProperty(window, 'innerHeight', { get: () => 380, configurable: true })); await field.fill('Hihi'); await expect(named(page, 'Thêm chữ')).toBeVisible(); expect(await top()).toBe(before);
  await named(page, 'Thêm chữ').click(); await expect(field).not.toBeFocused(); await expect(named(page, 'Xoay và phóng to')).toBeVisible(); expect(await top()).toBe(before); expect((await page.locator('.panel').boundingBox())!.y).toBeGreaterThan(300);
  await page.setViewportSize({ width: 390, height: 700 }); await expect.poll(top).not.toBe(before);      // a real rotation or an enlarged window does count
});
