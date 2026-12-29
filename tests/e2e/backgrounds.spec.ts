import { expect, test, type Page } from '@playwright/test';
import { noMusic } from './helpers';

const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), MINE = 'public/paintings/opt/bg-7-900.webp';
/** Nothing leaves the device: only reads on the site itself. */
function watch(page: Page) { const l: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET' || !/^(http:\/\/localhost:3217|blob:|data:)/.test(r.url())) l.push(`${r.method()} ${r.url()}`); }); page.on('pageerror', (e) => l.push(e.message)); return l; }

/** The crop opens right after import: zoom, drag, turn, confirm. */
async function update(page: Page) {
  const d = page.getByRole('dialog').last(), z = d.locator('[data-crop]'), img = z.locator('img'); await expect(z).toBeVisible(); await page.waitForTimeout(350); const before = await img.getAttribute('style'), url = await img.getAttribute('src');
  await d.getByRole('slider').fill('1.8'); const b = (await z.boundingBox())!; await page.mouse.move(b.x + 80, b.y + 80); await page.mouse.down(); await page.mouse.move(b.x + 20, b.y + 50, { steps: 4 }); await page.mouse.up(); expect(await img.getAttribute('style')).not.toBe(before);
  await d.getByRole('button', { name: 'Đặt giữa' }).click(); await expect(d.getByRole('slider')).toHaveValue('1'); await d.getByRole('button', { name: 'Xoay phải' }).click(); await expect(img).not.toHaveAttribute('src', url!); await d.getByRole('slider').fill('1.5'); await d.getByRole('button', { name: 'Xong' }).click(); await expect(z).toHaveCount(0);
}

test('home: choose a painting, then one’s own image', async ({ page }) => {
  const outgoing = watch(page); await page.goto('/'); await page.locator('footer').waitFor(); await named(page, 'Đổi nền').click(); const d = page.getByRole('dialog');
  await d.getByRole('button', { name: /Irises/ }).click(); await expect(d.getByRole('button', { name: /Irises/ })).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('img', { name: /Irises/ }).last()).toBeVisible();
  await d.getByLabel('Tải ảnh nền').setInputFiles(MINE); await update(page); await expect(d.getByRole('button', { name: 'Căn chỉnh' })).toHaveAttribute('aria-pressed', 'true');
  await d.getByRole('button', { name: 'Đóng' }).click(); await expect(d).toBeHidden(); await expect.poll(() => page.evaluate(() => [...document.images].some((i) => i.src.startsWith('blob:') && Math.max(i.naturalWidth, i.naturalHeight) > 800))).toBe(true);
  await page.reload(); await page.locator('footer').waitFor(); await expect(page.getByRole('img', { name: /Louveciennes/ }).last()).toBeVisible();      // nothing is kept from one visit to the next
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/blob:|bg-/); expect(outgoing).toEqual([]);
});

test('decoration: pattern, own image, sticker colour', async ({ page, isMobile }) => {
  test.setTimeout(60_000); const outgoing = watch(page); await page.goto('/'); await page.locator('footer').waitFor();
  await page.locator('input[type=file][multiple]').setInputFiles([1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`)); await named(page, 'In ảnh').click(); await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await named(page, 'Trang trí').click();
  const c = page.locator('[data-composition]'); await c.waitFor(); await page.waitForTimeout(500);
  const corner = () => c.evaluate((x: HTMLCanvasElement) => { const v = document.createElement('canvas'); v.width = 60; v.height = 75; const g = v.getContext('2d')!; g.drawImage(x, 0, 0, 60, 75); return [...g.getImageData(1, 40, 2, 8).data].join(); });
  const velvet = await corner(); await page.getByRole('tab', { name: 'Nền' }).click(); if (isMobile) await named(page, 'Hoạ tiết').click(); await named(page, 'Caro đỏ').click(); await expect.poll(corner).not.toBe(velvet); const gingham = await corner();
  await page.getByLabel('Tải ảnh nền').last().setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('no') }); await expect(page.getByText('Không mở được ảnh này').first()).toBeVisible();
  await page.getByLabel('Tải ảnh nền').last().setInputFiles(MINE); await expect.poll(corner).not.toBe(gingham); const pose = await corner(); await update(page); await expect.poll(corner).not.toBe(pose); await expect(named(page, 'Căn chỉnh')).toHaveAttribute('aria-pressed', 'true');
  if (!isMobile) { expect(await page.locator('.panel-body').evaluate((x) => [x, ...x.querySelectorAll('.row, .chips')].every((e) => e.scrollWidth <= e.clientWidth))).toBe(true); await expect(named(page, 'Chỉ dải ảnh')).toBeInViewport({ ratio: 1 }); }      // on a computer, nothing scrolls sideways
  await page.getByRole('tab', { name: 'Sticker' }).click(); if (isMobile) await named(page, 'Hoa lá').click(); await named(page, 'Hoa sen').click(); await expect(named(page, 'Xoay và phóng to')).toBeVisible();
  const swatches = page.locator('.swatch'); await swatches.nth(3).click(); await expect(swatches.nth(3)).toHaveAttribute('aria-pressed', 'true');
  await named(page, 'Xong').click(); await expect(named(page, 'Chia sẻ')).toBeEnabled({ timeout: 15_000 }); expect(outgoing).toEqual([]);
});

test('stopping the session keeps the photos already taken', async ({ page }) => {
  test.setTimeout(60_000); await page.goto('/'); await named(page, 'Vào chụp').click(); await expect(named(page, 'Bắt đầu chụp')).toBeEnabled();
  await noMusic(page); await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3'); await named(page, 'Bắt đầu chụp').click();
  await page.waitForTimeout(3900); await named(page, 'Dừng').click(); await expect(page.getByText('Còn 3 tấm nữa')).toBeVisible();
  await named(page, 'Chụp nốt').click(); await expect(page.locator('main[data-stage="review"]')).toBeVisible({ timeout: 25_000 }); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4);
});

test('questions, author, feedback: the note is copied before Instagram opens', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await context.route(/ig\.me|instagram\.com/, (r) => r.fulfill({ body: 'ok' }));
  await page.goto('/'); await page.locator('footer').waitFor(); await named(page, 'Hỏi đáp').click(); const d = page.getByRole('dialog');
  await d.getByText('Ảnh của mình có bị gửi đi đâu không?').click(); await expect(d.getByText('ảnh chỉ nằm trên máy bạn, Minh')).toBeVisible();
  await d.getByRole('tab', { name: 'Về Minh' }).click(); await expect(d.getByRole('link', { name: 'Xem portfolio' })).toHaveAttribute('href', /^https:\/\/nguyen-minh\.dev/);
  await d.getByRole('tab', { name: 'Góp ý' }).click(); await d.getByText('Thích lắm').click(); await d.getByLabel('Nhắn cho Minh').fill('Thêm khung hình tròn nhé');
  const [tab] = await Promise.all([context.waitForEvent('page'), d.getByRole('link', { name: 'Nhắn qua Instagram' }).click()]); expect(tab.url()).toContain('nguyen__minh'); expect(tab.url()).not.toContain('khung');
  await page.bringToFront(); await expect(d.getByRole('status')).toContainText('Đã sao chép lời nhắn'); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Thích lắm. Thêm khung hình tròn nhé');
});

test('the about page can be read without the booth', async ({ page }) => { await page.goto('/gioi-thieu'); await expect(page.getByText('Nguyễn Minh', { exact: true })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); });
