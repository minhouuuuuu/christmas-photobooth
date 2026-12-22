import { expect, test, type Page } from '@playwright/test';

const nomme = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), MIEN = 'public/paintings/opt/bg-7-900.webp';
/** Rien ne sort de l'appareil : seulement des lectures sur le site lui-même. */
function surveiller(page: Page) { const l: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET' || !/^(http:\/\/localhost:3217|blob:|data:)/.test(r.url())) l.push(`${r.method()} ${r.url()}`); }); page.on('pageerror', (e) => l.push(e.message)); return l; }

/** Le cadrage s'ouvre dès l'import : on zoome, on glisse, on tourne, on valide. */
async function regler(page: Page) {
  const d = page.getByRole('dialog').last(), z = d.locator('[data-cadrage]'), img = z.locator('img'); await expect(z).toBeVisible(); await page.waitForTimeout(350); const avant = await img.getAttribute('style'), url = await img.getAttribute('src');
  await d.getByRole('slider').fill('1.8'); const b = (await z.boundingBox())!; await page.mouse.move(b.x + 80, b.y + 80); await page.mouse.down(); await page.mouse.move(b.x + 20, b.y + 50, { steps: 4 }); await page.mouse.up(); expect(await img.getAttribute('style')).not.toBe(avant);
  await d.getByRole('button', { name: 'Đặt giữa' }).click(); await expect(d.getByRole('slider')).toHaveValue('1'); await d.getByRole('button', { name: 'Xoay phải' }).click(); await expect(img).not.toHaveAttribute('src', url!); await d.getByRole('slider').fill('1.5'); await d.getByRole('button', { name: 'Xong' }).click(); await expect(z).toHaveCount(0);
}

test('accueil : choisir un tableau, puis sa propre image', async ({ page }) => {
  const sorties = surveiller(page); await page.goto('/'); await page.locator('footer').waitFor(); await nomme(page, 'Đổi nền').click(); const d = page.getByRole('dialog');
  await d.getByRole('button', { name: /Irises/ }).click(); await expect(d.getByRole('button', { name: /Irises/ })).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('img', { name: /Irises/ }).last()).toBeVisible();
  await d.getByLabel('Tải ảnh nền').setInputFiles(MIEN); await regler(page); await expect(d.getByRole('button', { name: 'Căn chỉnh' })).toHaveAttribute('aria-pressed', 'true');
  await d.getByRole('button', { name: 'Đóng' }).click(); await expect(d).toBeHidden(); await expect.poll(() => page.evaluate(() => [...document.images].some((i) => i.src.startsWith('blob:') && Math.max(i.naturalWidth, i.naturalHeight) > 800))).toBe(true);
  await page.reload(); await page.locator('footer').waitFor(); await expect(page.getByRole('img', { name: /Argenteuil/ }).last()).toBeVisible();      // rien n'est gardé d'une visite à l'autre
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/blob:|bg-/); expect(sorties).toEqual([]);
});

test('déco : motif, image à soi, couleur de sticker', async ({ page, isMobile }) => {
  test.setTimeout(60_000); const sorties = surveiller(page); await page.goto('/'); await page.locator('footer').waitFor();
  await page.locator('input[type=file][multiple]').setInputFiles([1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`)); await nomme(page, 'In ảnh').click(); await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 }); await nomme(page, 'Trang trí').click();
  const c = page.locator('[data-composition]'); await c.waitFor(); await page.waitForTimeout(500);
  const coin = () => c.evaluate((x: HTMLCanvasElement) => { const v = document.createElement('canvas'); v.width = 60; v.height = 75; const g = v.getContext('2d')!; g.drawImage(x, 0, 0, 60, 75); return [...g.getImageData(1, 40, 2, 8).data].join(); });
  const velours = await coin(); await page.getByRole('tab', { name: 'Nền' }).click(); if (isMobile) await nomme(page, 'Hoạ tiết').click(); await nomme(page, 'Caro đỏ').click(); await expect.poll(coin).not.toBe(velours); const vichy = await coin();
  await page.getByLabel('Tải ảnh nền').last().setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('non') }); await expect(page.getByText('Không mở được ảnh này').first()).toBeVisible();
  await page.getByLabel('Tải ảnh nền').last().setInputFiles(MIEN); await expect.poll(coin).not.toBe(vichy); const pose = await coin(); await regler(page); await expect.poll(coin).not.toBe(pose); await expect(nomme(page, 'Căn chỉnh')).toHaveAttribute('aria-pressed', 'true');
  if (!isMobile) { expect(await page.locator('.contenu').evaluate((x) => [x, ...x.querySelectorAll('.rangee, .puces')].every((e) => e.scrollWidth <= e.clientWidth))).toBe(true); await expect(nomme(page, 'Chỉ dải ảnh')).toBeInViewport({ ratio: 1 }); }      // sur ordinateur, rien ne défile de côté
  await page.getByRole('tab', { name: 'Sticker' }).click(); if (isMobile) await nomme(page, 'Nơ và ren').click(); await nomme(page, 'Nơ dây dài').click(); await expect(nomme(page, 'Xoay và phóng to')).toBeVisible();
  const pastilles = page.locator('.pastille'); await pastilles.nth(3).click(); await expect(pastilles.nth(3)).toHaveAttribute('aria-pressed', 'true');
  await nomme(page, 'Xong').click(); await expect(nomme(page, 'Chia sẻ')).toBeEnabled({ timeout: 15_000 }); expect(sorties).toEqual([]);
});

test('arrêter la séance garde les photos déjà prises', async ({ page }) => {
  test.setTimeout(60_000); await page.goto('/'); await nomme(page, 'Vào chụp').click(); await expect(nomme(page, 'Bắt đầu chụp')).toBeEnabled();
  await page.getByRole('combobox', { name: 'Nhạc' }).selectOption('libre'); await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3'); await nomme(page, 'Bắt đầu chụp').click();
  await page.waitForTimeout(3900); await nomme(page, 'Dừng').click(); await expect(page.getByText('Còn 3 tấm nữa')).toBeVisible();
  await nomme(page, 'Chụp nốt').click(); await expect(page.locator('main[data-etape="review"]')).toBeVisible({ timeout: 25_000 }); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4);
});

test('questions, auteur, avis : le mot est copié avant d’ouvrir Instagram', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await context.route(/ig\.me|instagram\.com/, (r) => r.fulfill({ body: 'ok' }));
  await page.goto('/'); await page.locator('footer').waitFor(); await nomme(page, 'Hỏi đáp').click(); const d = page.getByRole('dialog');
  await d.getByText('Ảnh của mình có bị gửi đi đâu không?').click(); await expect(d.getByText('ảnh chỉ nằm trên máy bạn, Minh')).toBeVisible();
  await d.getByRole('tab', { name: 'Về Minh' }).click(); await expect(d.getByRole('link', { name: 'Xem portfolio' })).toHaveAttribute('href', /^https:\/\/nguyen-minh\.dev/);
  await d.getByRole('tab', { name: 'Góp ý' }).click(); await d.getByText('Thích lắm').click(); await d.getByLabel('Nhắn cho Minh').fill('Thêm khung hình tròn nhé');
  const [onglet] = await Promise.all([context.waitForEvent('page'), d.getByRole('link', { name: 'Nhắn qua Instagram' }).click()]); expect(onglet.url()).toContain('nguyen__minh'); expect(onglet.url()).not.toContain('khung');
  await page.bringToFront(); await expect(d.getByRole('status')).toContainText('Đã sao chép lời nhắn'); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Thích lắm. Thêm khung hình tròn nhé');
});

test('la page de présentation se lit sans la cabine', async ({ page }) => { await page.goto('/gioi-thieu'); await expect(page.getByText('Nguyễn Minh', { exact: true })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); });
