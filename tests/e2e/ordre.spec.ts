import { expect, test, type Page } from '@playwright/test';

const nomme = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), F = (...l: number[]) => l.map((n) => `public/paintings/opt/bg-${n}-900.webp`);
/** La fin du passage entre deux étapes : avant, rien ne se touche. */
async function repos(page: Page) { await expect(page.locator('main[data-etape="review"]')).toBeVisible(); await page.waitForFunction(() => !document.documentElement.dataset.sens); await page.waitForTimeout(150); }
async function importer(page: Page, l: string[]) { await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(l); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(l.length); await repos(page); }
/** La couleur moyenne de chaque photo, dans l'ordre affiché : de quoi les reconnaître. */
const photos = (page: Page) => page.getByRole('button', { name: /^Tấm \d$/ }).evaluateAll((l) => l.map((b) => { const v = document.createElement('canvas'); v.width = v.height = 1; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(b.querySelector('canvas')!, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); }));
/** Un vrai glissement : au doigt sur téléphone, à la souris sinon. */
async function glisser(page: Page, tactile: boolean, de: string, vers: string) {
  const milieu = async (n: string) => { const b = (await nomme(page, n).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2]; }, [x, y] = await milieu(de), [X, Y] = await milieu(vers), pas = Array.from({ length: 8 }, (_, i) => [x + ((X - x) * (i + 1)) / 8, y + ((Y - y) * (i + 1)) / 8]);
  if (!tactile) { await page.mouse.move(x, y); await page.mouse.down(); for (const [a, b] of pas) await page.mouse.move(a, b); await page.mouse.up(); }
  else { const c = await page.context().newCDPSession(page), t = (type: 'touchStart' | 'touchMove' | 'touchEnd', p: number[][]) => c.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([a, b]) => ({ x: a, y: b })) }); await t('touchStart', [[x, y]]); for (const p of pas) await t('touchMove', [p]); await t('touchEnd', []); }
  await page.waitForTimeout(450);
}

test('glisser une photo change l’ordre, un simple appui la choisit', async ({ page, isMobile }) => {
  await importer(page, F(5, 6, 9, 11)); const [a, b, c, d] = await photos(page); expect(new Set([a, b, c, d]).size).toBe(4);
  await glisser(page, isMobile, 'Tấm 1', 'Tấm 3'); expect(await photos(page)).toEqual([b, c, a, d]); await expect(nomme(page, 'In ảnh')).toBeVisible();      // un glissement ne sélectionne rien
  await glisser(page, isMobile, 'Tấm 4', 'Tấm 1'); expect(await photos(page)).toEqual([d, b, c, a]);
  await nomme(page, 'Tấm 2').click(); await expect(page.locator('.panneau-bas').getByRole('button')).toHaveText(['Chụp lại tấm này', 'Căn chỉnh']);
  await nomme(page, 'Tấm 2').press('ArrowDown'); expect(await photos(page)).toEqual([d, c, b, a]); await expect(nomme(page, 'Tấm 3')).toBeFocused();
  await page.mouse.click(8, 400); await expect(page.locator('.panneau-bas').getByRole('button')).toHaveText(['Chụp lại từ đầu', 'In ảnh']);
});

test('la première photo montre une fois qu’elle se déplace, jamais si on a réduit les animations', async ({ page }) => {
  await page.addInitScript(() => { const w = window as never as { n: number }, f = Element.prototype.animate; w.n = 0; Element.prototype.animate = function (...a) { if (this.classList.contains('vignette')) w.n++; return f.apply(this, a); }; }); const n = () => page.evaluate(() => (window as never as { n: number }).n);
  await importer(page, F(5, 6, 9, 11)); await expect.poll(n).toBe(1); await nomme(page, 'Quay lại').click(); await page.locator('footer').waitFor(); await page.locator('input[type=file][multiple]').setInputFiles(F(5, 6, 9, 11)); await expect(nomme(page, 'Tấm 4')).toBeVisible(); await page.waitForTimeout(1200); expect(await n()).toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await importer(page, F(5, 6, 9, 11)); await page.waitForTimeout(800); expect(await n()).toBe(0);
});

test('deux bandes : les photos s’échangent de l’une à l’autre', async ({ page, isMobile }) => {
  await importer(page, F(5, 6, 9, 11, 7, 8, 10, 12)); const l = await photos(page); await glisser(page, isMobile, 'Tấm 2', 'Tấm 7'); const x = [...l]; [x[1], x[6]] = [l[6], l[1]]; expect(await photos(page)).toEqual(x);
});

test('recadrer une photo, puis tout reprendre en deux appuis', async ({ page }) => {
  await importer(page, F(5, 6, 9, 11)); const avant = await photos(page); await nomme(page, 'Tấm 2').click(); await nomme(page, 'Căn chỉnh').click(); const d = page.getByRole('dialog'), z = d.locator('[data-cadrage]');
  await d.getByRole('slider').fill('2'); await page.waitForTimeout(300); const b = (await z.boundingBox())!; await page.mouse.move(b.x + 60, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + 160, b.y + 90, { steps: 4 }); await page.mouse.up();
  await d.getByRole('button', { name: 'Xong' }).click(); await expect(d).toBeHidden(); await page.waitForTimeout(300); const apres = await photos(page); expect(apres[1]).not.toBe(avant[1]); expect([apres[0], apres[2], apres[3]]).toEqual([avant[0], avant[2], avant[3]]);
  await nomme(page, 'Chụp lại từ đầu').dblclick(); await expect(nomme(page, 'Xoá 4 tấm này?')).toBeVisible(); await page.waitForTimeout(450);      // un double appui n'efface rien
  await expect(page.locator('main[data-etape="review"]')).toBeVisible();
  await nomme(page, 'Xoá 4 tấm này?').click(); await expect(page.locator('main[data-etape="booth"]')).toBeVisible(); await expect(page.getByRole('combobox', { name: 'Màu phim' })).toBeVisible();
});

test('déplacer une photo après coup garde la décoration', async ({ page, isMobile }) => {
  test.setTimeout(60_000); const decorer = async () => { await nomme(page, 'In ảnh').click(); await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 }); await nomme(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); };
  await importer(page, F(5, 6, 9, 11)); const [a, b, c, d] = await photos(page); await decorer(); await nomme(page, 'Ngang').click(); await page.getByRole('textbox', { name: 'Dòng chữ dưới dải ảnh' }).fill('Đà Lạt'); await nomme(page, 'Quay lại').click();
  await repos(page); await glisser(page, isMobile, 'Tấm 1', 'Tấm 3'); expect(await photos(page)).toEqual([b, c, a, d]); await decorer(); await expect(nomme(page, 'Ngang')).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('textbox', { name: 'Dòng chữ dưới dải ảnh' })).toHaveValue('Đà Lạt');
});
