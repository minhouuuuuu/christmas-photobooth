import { expect, test, type Page } from '@playwright/test';
import { noMusic } from './helpers';

const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), F = (...l: number[]) => l.map((n) => `public/paintings/opt/bg-${n}-900.webp`);
async function enter(page: Page) { await page.goto('/'); await named(page, 'Vào chụp').click(); await expect(named(page, 'Bắt đầu chụp')).toBeEnabled(); await noMusic(page); await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3'); }

test('reference photos: one per pose, see-through in the viewfinder, never in the photo or on the network', async ({ page }) => {
  test.setTimeout(60_000); const outgoing: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET' || !/^(http:\/\/localhost:3217|blob:|data:)/.test(r.url())) outgoing.push(r.url()); });
  await enter(page); await named(page, 'Ảnh mẫu').click(); const d = page.getByRole('dialog').first(), field = d.locator('input[type=file]'), reference = page.locator('[data-reference]');
  const buttons = d.locator('.two-buttons').getByRole('button'); await expect(buttons).toHaveText(['Tải 4 ảnh lên']); await field.setInputFiles(F(5, 9, 11)); await expect(buttons).toHaveText(['Tải 1 ảnh lên', 'Xong']); await field.setInputFiles(F(6)); await expect(d.getByRole('button', { name: /Căn chỉnh ảnh mẫu/ })).toHaveCount(4); await expect(buttons).toHaveText(['Bỏ hết', 'Xong']);
  await d.getByRole('slider').fill('0.5'); await expect(reference.locator('..')).toHaveCSS('opacity', '0.5');
  await named(page, 'Căn chỉnh ảnh mẫu 4').click(); const x = page.getByRole('dialog').last(); await x.getByRole('button', { name: 'Xoá' }).click(); await expect(named(page, 'Tải 1 ảnh lên')).toBeVisible(); await expect(d).toBeVisible(); await field.setInputFiles(F(7));
  await d.getByRole('button', { name: 'Xong' }).click(); await expect(d).toBeHidden(); await expect(page.getByRole('button', { name: 'Ảnh mẫu 4/4' })).toBeVisible();
  const seen = new Set<string>([(await reference.getAttribute('src'))!]); await named(page, 'Bắt đầu chụp').click(); await expect(page.locator('[data-session="session"] svg[viewBox="0 0 100 80"]')).toHaveCount(0);      // the sketch makes way for the reference
  await expect(reference.locator('..')).toHaveCSS('opacity', '0.2'); await expect(page.locator('[data-session] img:not([data-reference])')).toHaveAttribute('src', (await reference.getAttribute('src'))!);      // during 3-2-1 the veil fades away, the reference stays sharp in the card
  while (await page.locator('main[data-stage="booth"]').count()) { const s = await reference.getAttribute('src', { timeout: 500 }).catch(() => null); if (s) seen.add(s); await page.waitForTimeout(250); }
  expect(seen.size).toBe(4); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4); await page.waitForTimeout(500);
  // the fake camera films a green background: a trace of the reference would dull it
  const greens = await page.getByRole('button', { name: /^Tấm \d$/ }).evaluateAll((l) => l.map((b) => { const c = b.querySelector('canvas')!, v = document.createElement('canvas'); v.width = 8; v.height = 6; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 8, 6); const p = g.getImageData(0, 0, 8, 6).data; let min = 255; for (let i = 0; i < p.length; i += 4) min = Math.min(min, p[i + 1] - Math.max(p[i], p[i + 2])); return min; }));
  for (const m of greens) expect(m).toBeGreaterThan(60); expect(Math.max(...greens) - Math.min(...greens)).toBeLessThan(12); expect(outgoing).toEqual([]);
});

test('going back home does not lose the photos already taken', async ({ page }) => {
  test.setTimeout(60_000); await enter(page); await named(page, 'Bắt đầu chụp').click(); await page.waitForTimeout(3900); await named(page, 'Dừng').click(); await expect(page.getByText('Còn 3 tấm nữa')).toBeVisible();
  await named(page, 'Quay lại').click(); await expect(named(page, 'Vào chụp')).toBeVisible(); await named(page, 'Vào chụp').click(); await expect(page.getByText('Còn 3 tấm nữa')).toBeVisible(); await expect(page.getByText('Chụp nốt')).toBeVisible();
  await named(page, 'Chụp nốt').click(); await expect(page.locator('main[data-stage="review"]')).toBeVisible({ timeout: 25_000 });
  await named(page, 'Quay lại').click(); await expect(page.getByText('Ảnh vừa chụp vẫn còn')).toBeVisible(); await named(page, 'Xem ảnh').click(); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4);
});

test('the shutter and the countdown stay on screen, clear of the face on a phone', async ({ page, isMobile }) => {
  for (const [width, height] of isMobile ? [[360, 640], [390, 844]] : [[1440, 900], [1024, 700]]) {
    await page.setViewportSize({ width, height }); await enter(page); await expect(named(page, 'Bắt đầu chụp')).toBeInViewport({ ratio: 1 }); await named(page, 'Bắt đầu chụp').click();
    const c = page.locator('.digit'); await expect(c).toBeVisible(); await expect(c).toBeInViewport({ ratio: 1 });
    if (isMobile) { const b = await c.evaluate((x: HTMLElement) => ({ bottom: x.offsetTop + x.offsetHeight / 2, top: x.offsetTop - x.offsetHeight / 2 })), video = await page.locator('[data-session] > div').first().evaluate((x) => x.getBoundingClientRect().top); expect(b.bottom).toBeLessThanOrEqual(video); expect(b.top).toBeGreaterThanOrEqual(0); }
    await named(page, 'Dừng').click();
  }
});

test('small phone: the shutter stays whole in all three languages', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only'); await page.setViewportSize({ width: 360, height: 640 });
  for (const [lang, entry, music, format, shutter] of [['vi', 'Vào chụp', 'Nhạc', 'Khổ ảnh', 'Bắt đầu chụp'], ['fr', 'Entrer', 'Musique', 'Format', 'Commencer'], ['en', 'Step in', 'Music', 'Format', 'Start']]) {
    await page.goto('/'); await page.getByRole('combobox').selectOption(lang); await named(page, entry).click(); await noMusic(page, [music, format]); await expect(named(page, shutter)).toBeInViewport({ ratio: 1 });
  }
});
