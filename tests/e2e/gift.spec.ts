import { expect, test, type Page, type Request } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`), NAME = 'Thùy Dương', WORD = 'Hẹn gặp ở Đà Lạt nhé';
const link = (x: object) => `/#t=${Buffer.from(JSON.stringify(x)).toString('base64url')}`, valid = { v: 1, n: NAME, m: WORD, p: 'bg-4', d: '2026-12-25' };

/** Catches any request containing a secret, in clear or encoded, in the address, the headers or the body. */
function watch(page: Page, secrets: string[]) {
  const leaks: string[] = [];
  page.on('request', (r: Request) => {
    if (/^(blob|data):/.test(r.url())) return; let all = `${r.url()}\n${JSON.stringify(r.headers())}\n${r.postData() ?? ''}`; try { all += `\n${decodeURIComponent(all)}`; } catch { /* address that cannot be decoded */ }
    if (secrets.some((s) => all.includes(s)) || r.method() !== 'GET' || !r.url().startsWith('http://localhost:3217')) leaks.push(`${r.method()} ${r.url()}`);
  });
  return leaks;
}

test('gift: the copied link opens the booth under the chosen name', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); const leaks = watch(page, [NAME, WORD, '#t=']);
  await page.goto('/'); await button(page, 'Tặng bạn bè').click(); const d = page.getByRole('dialog');
  await expect(d.getByRole('button', { name: 'Sao chép link' })).toBeDisabled();
  await d.getByLabel('Tên người nhận').fill(NAME); await d.getByLabel('Lời nhắn').fill(WORD); await d.getByRole('radio', { name: /Oarsmen/ }).check(); await d.getByLabel('Ngày in').fill('2026-12-25');
  await d.getByRole('button', { name: 'Sao chép link' }).click(); await expect(d.getByRole('button', { name: 'Đã sao chép' })).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText()); expect(url).toMatch(/^http:\/\/localhost:3217\/vi\/gift#t=[\w-]+$/); expect(url).not.toContain('Dương');
  await d.getByRole('button', { name: 'Đóng' }).click(); await expect(d).toBeHidden();
  const other = await context.newPage(), leaks2 = watch(other, [NAME, WORD, url.split('#t=')[1]]); await other.goto(url);
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(`Photobooth của ${NAME}`); await expect(other.getByRole('img', { name: /Oarsmen/ }).last()).toBeVisible();
  expect([...leaks, ...leaks2]).toEqual([]);
});

test('receiving: name, painting, note on the back, and nothing leaves the device', async ({ page }) => {
  test.setTimeout(60_000); const url = link(valid), leaks = watch(page, [NAME, WORD, url.slice(4)]), errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url); await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Photobooth của ${NAME}`);
  await page.locator('input[type=file][multiple]').setInputFiles(photos); await button(page, 'In ảnh').click(); await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 });
  await button(page, 'Có lời nhắn ở mặt sau').click(); const d = page.getByRole('dialog'); await expect(button(page, 'Xem mặt trước')).toBeVisible();
  const [f] = await Promise.all([page.waitForEvent('download'), d.getByRole('button', { name: 'Lưu ảnh' }).click()]); expect(f.suggestedFilename()).toContain('-1-back.jpg');
  await button(page, 'Xem mặt trước').click(); await expect(button(page, 'Xem mặt sau')).toBeVisible(); await d.getByRole('button', { name: 'Đóng' }).click();
  await button(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor();
  await expect(page.getByPlaceholder('Dòng chữ dưới dải ảnh')).toHaveValue(`${NAME}, 25.12.2026`);
  await button(page, 'Viết mặt sau').click(); await expect(page.locator('textarea')).toHaveValue(WORD);
  await button(page, 'Dải để tặng').click(); await expect(page.locator('textarea')).toHaveValue('');
  await button(page, 'Xong').click(); await expect(page.locator('textarea')).toHaveCount(0); await button(page, 'Xong').click(); await page.locator('[data-result]').waitFor(); await expect(page.getByRole('checkbox', { name: 'Lưu cả mặt sau' })).toBeChecked();
  expect(page.url()).toContain('#t='); expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Dương'); expect(leaks).toEqual([]); expect(errors).toEqual([]);
});

test('damaged link: the ordinary booth, without an error', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  for (const u of ['/#t=abc', '/#t=%F0%9F', link({ ...valid, p: 'x' }), link({ ...valid, n: '<img src=x onerror=alert(1)>' }), link(valid).slice(0, -20)]) {
    await page.goto('about:blank'); await page.goto(u); await expect(button(page, 'Vào chụp')).toBeVisible(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tết Photobooth'); await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('pasting another link in the same tab changes the sign', async ({ page }) => {
  await page.goto('/'); await expect(button(page, 'Vào chụp')).toBeVisible(); await page.evaluate((u) => { location.hash = u.slice(1); }, link(valid)); await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Photobooth của ${NAME}`);
  await page.evaluate((u) => { location.hash = u.slice(1); }, link({ ...valid, n: '<b>Linh</b>' })); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Photobooth của <b>Linh</b>');      // text, never HTML
  await page.evaluate(() => { location.hash = '#t=broken'; }); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tết Photobooth');
});

test('the leak detector does see a leak', async ({ page }) => {
  const leaks = watch(page, [NAME]); await page.goto(link(valid)); await expect(button(page, 'Vào chụp')).toBeVisible(); expect(leaks).toEqual([]);
  await page.evaluate((n) => fetch(`/icon.svg?n=${encodeURIComponent(n)}`), NAME); expect(leaks).toHaveLength(1);
});
