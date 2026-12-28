import { expect, test, type Page } from '@playwright/test';

const nomme = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), etape = (e: string) => `main[data-etape="${e}"]`, F = [5, 6, 9, 11].map((n) => `public/paintings/opt/bg-${n}-900.webp`);
type Passage = { sens?: string; de?: string; vers?: string; photos: number };
/** Note chaque passage animé : son sens, les étapes, et ce que montrait l'écran quitté au moment où le navigateur l'a photographié. */
const noter = (page: Page) => page.addInitScript(() => {
  const l: Passage[] = ((window as never as { passages: Passage[] }).passages = []), ou = () => document.querySelector('main')?.dataset.etape, f = Document.prototype.startViewTransition;
  Document.prototype.startViewTransition = function (faire) { const p: Passage = { sens: document.documentElement.dataset.sens, photos: 0 }; l.push(p); return f.call(this, () => { p.de = ou(); p.photos = document.querySelectorAll('.vignette').length; const r = (faire as () => void)(); p.vers = ou(); return r; }); };
});
const passages = (page: Page) => page.evaluate(() => (window as never as { passages: Passage[] }).passages);

test('préchargement : il attend que tout soit peint, puis s’efface', async ({ page }) => {
  await page.addInitScript(() => { new MutationObserver((_, o) => { if (!document.querySelector('.prelude[data-part]')) return; o.disconnect(); const i = document.querySelector<HTMLImageElement>('main picture img')!; (window as never as { vu: unknown }).vu = { tableau: i.complete && i.naturalWidth > 0, cabine: document.querySelector<HTMLElement>('[data-cabine]')!.style.opacity, bouton: !!document.querySelector('.bouton-inverse') }; }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-part'] }); });
  await page.route(/paintings\/opt\/bg-14-\d+\./, async (r) => { await new Promise((ok) => setTimeout(ok, 1800)); await r.continue(); });
  await page.goto('/', { waitUntil: 'commit' }); const p = page.locator('.prelude'); await expect(p).toBeVisible(); await page.waitForTimeout(1300); await expect(p).toBeVisible(); await expect(p).not.toHaveAttribute('data-part');
  await expect(p).toHaveCount(0, { timeout: 8000 }); expect(await page.evaluate(() => (window as never as { vu: unknown }).vu)).toEqual({ tableau: true, cabine: '1', bouton: true });
});

test('préchargement : un tableau qui ne vient pas n’enferme personne', async ({ page }) => {
  await page.route(/paintings\/opt\//, (r) => r.abort()); await page.goto('/'); await expect(page.locator('.prelude')).toHaveCount(0, { timeout: 8000 }); await nomme(page, 'Vào chụp').click(); await expect(page.locator(etape('booth'))).toBeVisible();
});

test('préchargement : sans ses personnages, il n’attend pas la scène', async ({ page }) => {
  await page.route(/paintings\/prelude\//, (r) => new Promise((ok) => setTimeout(ok, 9000)).then(() => r.abort()).catch(() => {})); const t0 = Date.now(); await page.goto('/', { waitUntil: 'commit' }); await expect(page.locator('.prelude')).toHaveCount(0, { timeout: 8000 }); expect(Date.now() - t0).toBeLessThan(6500);
});

test('chaque étape avance ou recule d’un seul mouvement, sans vider l’écran quitté', async ({ page }) => {
  test.setTimeout(60_000); await noter(page); await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4);
  const n = await page.evaluate(() => history.length); await nomme(page, 'In ảnh').evaluate((b: HTMLElement) => { b.click(); b.click(); }); await expect(page.locator(etape('print'))).toBeVisible(); expect(await page.evaluate(() => history.length)).toBe(n + 1);      // deux appuis dans la même image : une seule étape
  await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 }); await nomme(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await page.waitForTimeout(900); await nomme(page, 'Xong').click(); await expect(page.locator('.fin-image').locator('canvas, img')).toHaveCount(1); await page.locator('[data-resultat]').waitFor();
  await page.goBack(); await expect(page.locator(etape('decorate'))).toBeVisible(); await page.waitForTimeout(800); await page.goBack(); await expect(page.locator(etape('review'))).toBeVisible(); await page.waitForTimeout(800);
  await nomme(page, 'Chụp lại từ đầu').click(); await page.waitForTimeout(450); await nomme(page, 'Xoá 4 tấm này?').click(); await expect(page.locator(etape('booth'))).toBeVisible(); await expect(nomme(page, 'Bắt đầu chụp')).toBeEnabled();
  expect(await passages(page)).toEqual([
    { sens: 'avant', de: 'home', vers: 'review', photos: 0 }, { sens: 'avant', de: 'review', vers: 'print', photos: 4 }, { sens: 'avant', de: 'print', vers: 'decorate', photos: 0 }, { sens: 'avant', de: 'decorate', vers: 'finish', photos: 0 },
    { sens: 'arriere', de: 'finish', vers: 'decorate', photos: 0 }, { sens: 'arriere', de: 'decorate', vers: 'review', photos: 0 }, { sens: 'avant', de: 'review', vers: 'booth', photos: 4 },
  ]);
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.sens ?? null)).toBeNull();
});

test('retour pendant un passage, ou navigateur sans passage animé : la bonne étape s’affiche', async ({ page }) => {
  await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await expect(nomme(page, 'Tấm 4')).toBeVisible(); await page.waitForTimeout(900);
  await nomme(page, 'In ảnh').evaluate((b: HTMLElement) => { b.click(); history.back(); }); await page.waitForTimeout(1200); await expect(page.locator(etape('review'))).toBeVisible(); await expect(nomme(page, 'Tấm 4')).toBeVisible();
  await page.addInitScript(() => { delete (Document.prototype as Partial<Document>).startViewTransition; }); await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await nomme(page, 'In ảnh').click(); await expect(page.locator(etape('print'))).toBeVisible(); await page.goBack(); await expect(nomme(page, 'Tấm 4')).toBeVisible();
});

test('changer de format : revenir à un format déjà vu est immédiat, et rien ne bouge autour de l’image', async ({ page, isMobile }) => {
  test.setTimeout(60_000); await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await nomme(page, 'In ảnh').click(); await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 }); await nomme(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await nomme(page, 'Xong').click();
  const ratio = () => page.locator('[data-resultat]').evaluate((i: HTMLImageElement) => Math.round((i.naturalWidth / i.naturalHeight) * 100) / 100), panneau = async () => { const b = (await page.locator('.panneau-fin').boundingBox())!; return [b.x, b.y].map(Math.round); };
  await expect.poll(ratio).toBe(0.8); const place = await panneau(); await nomme(page, 'Story 9:16').click(); await expect.poll(ratio).toBe(0.56); await nomme(page, 'Vuông 1:1').click(); await expect.poll(ratio).toBe(1);
  // l'image est déjà faite : elle est là à l'image suivante
  expect(await nomme(page, 'Bài đăng 4:5').evaluate(async (b: HTMLElement) => { b.click(); await new Promise(requestAnimationFrame); const i = document.querySelector<HTMLImageElement>('[data-resultat]'); return i && i.naturalWidth / i.naturalHeight; })).toBeCloseTo(0.8, 2); await expect(nomme(page, 'Lưu ảnh')).toBeEnabled();
  await expect(page.locator('.fin-image img')).toHaveCount(1); if (!isMobile) expect(await panneau()).toEqual(place);
});
