import { expect, test, type Page } from '@playwright/test';

const F = [1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`), onglet = (page: Page, name: string) => page.getByRole('tab', { name }).click(), nomme = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function atelier(page: Page) {
  await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await page.locator('input[type=file][multiple]').setInputFiles(F); await nomme(page, 'In ảnh').click();
  await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 }); await nomme(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await expect.poll(() => page.evaluate(() => document.documentElement.dataset.sens)).toBeUndefined();
}
/** Les cases d'une rangée : même hauteur, même ligne, même écart entre elles. */
const rangee = (page: Page, sel: string) => page.locator(sel).evaluateAll((l) => { const r = l.map((x) => x.getBoundingClientRect()), e = r.slice(1).map((x, i) => Math.round(x.left - r[i].right)); return { n: l.length, lignes: new Set(r.map((x) => Math.round(x.top))).size, ecarts: [...new Set(e)], bas: Math.max(...r.map((x) => x.bottom)) }; });

test.skip(({ viewport }) => (viewport?.width ?? 0) >= 900, 'le panneau du téléphone');
test('téléphone : une rangée par sujet, rien ne dépasse, rien ne manque', async ({ page }) => {
  test.setTimeout(60_000); for (const h of [664, 640]) {
    await page.setViewportSize({ width: h === 640 ? 360 : 390, height: h }); await atelier(page);
    for (const o of ['Khung', 'Sticker', 'Chữ', 'Màu phim', 'Nền']) {
      await onglet(page, o); const d = await page.locator('.contenu').evaluate((x) => { const p = x.getBoundingClientRect(), r = [...x.querySelectorAll('button, input, output')].map((e) => e.getBoundingClientRect()).filter((e) => e.width); return { deborde: x.scrollHeight - x.clientHeight, vide: Math.round(p.bottom - Math.max(...r.map((e) => e.bottom))), haut: Math.round(Math.min(...r.map((e) => e.top)) - p.top) }; });
      expect(d.deborde, o).toBeLessThanOrEqual(0); expect(d.vide, o).toBeGreaterThanOrEqual(8); expect(d.vide, o).toBeLessThanOrEqual(24); expect(d.haut, o).toBeGreaterThanOrEqual(0);
    }
  }
  await onglet(page, 'Màu phim'); const films = await rangee(page, '.choix-visuel'); expect(films).toMatchObject({ lignes: 1, ecarts: [12] }); expect(films.n).toBeGreaterThan(8);
  expect((await page.locator('.rayon').first().boundingBox())!.y).toBeGreaterThanOrEqual(films.bas - 1); expect(await page.getByRole('slider').count()).toBe(1);      // les réglages sont juste sous les films, un curseur à la fois
  await onglet(page, 'Nền'); await nomme(page, 'Hoạ tiết').click(); expect(await rangee(page, '.rang > .tuile')).toMatchObject({ lignes: 1, ecarts: [8] }); await nomme(page, 'Màu trơn').click(); expect(await rangee(page, '.rang > .tuile')).toMatchObject({ n: 14, lignes: 1, ecarts: [8] });
  await onglet(page, 'Sticker'); expect(await rangee(page, '.rang > .tuile')).toMatchObject({ lignes: 1, ecarts: [8] });
});

test('téléphone : un réglage bougé garde un point, le rayon ouvert reste ouvert', async ({ page }) => {
  await atelier(page); await onglet(page, 'Màu phim'); await nomme(page, 'Hạt phim').click(); await page.getByRole('slider', { name: 'Hạt phim' }).fill('1.5'); await expect(page.locator('output')).toHaveText('150');
  await expect(nomme(page, 'Hạt phim')).toHaveAttribute('data-modifie', 'true'); await expect(nomme(page, 'Độ đậm')).not.toHaveAttribute('data-modifie');
  await onglet(page, 'Khung'); await onglet(page, 'Màu phim'); await expect(page.getByRole('slider', { name: 'Hạt phim' })).toHaveValue('1.5'); await nomme(page, 'Hoàn tác').click(); await expect(page.locator('output')).toHaveText('100');
});

test('téléphone : revenir sur un onglet montre tout, tout de suite', async ({ page }) => {
  await atelier(page); const pleines = () => page.locator('.contenu canvas').evaluateAll((l) => l.filter((c) => { const x = c as HTMLCanvasElement; return x.getContext('2d')!.getImageData(x.width >> 1, x.height >> 1, 1, 1).data[3] > 0; }).length);
  await expect.poll(pleines).toBe(7); await onglet(page, 'Chữ'); await expect(page.locator('.contenu canvas')).toHaveCount(0);
  // juste après l'appui, avant la moindre image de plus : les sept cadres sont déjà dessinés
  expect(await page.evaluate(async () => { (document.querySelector('[role=tab]') as HTMLElement).click(); await Promise.resolve(); await new Promise((ok) => setTimeout(ok)); return [...document.querySelectorAll<HTMLCanvasElement>('.contenu canvas')].filter((x) => x.getContext('2d')!.getImageData(x.width >> 1, x.height >> 1, 1, 1).data[3] > 0).length; })).toBe(7);
});

test('téléphone : la page prolonge la feuille derrière la barre du navigateur', async ({ page }) => {
  const fond = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor); await page.goto('/'); const sombre = await fond(); await atelier(page); const clair = await fond();
  expect(clair).not.toBe(sombre); expect(clair).toBe(await page.locator('.panneau').evaluate((x) => getComputedStyle(x).backgroundColor));
});

test('téléphone : le clavier s’ouvre et se referme, la composition garde sa taille', async ({ page }) => {
  await atelier(page); const c = page.locator('[data-composition]'), haut = async () => Math.round((await c.boundingBox())!.height), avant = await haut(); await onglet(page, 'Chữ'); const champ = page.getByLabel('Viết gì đó'); await champ.focus();
  // l'iPhone, clavier ouvert : la fenêtre se dit plus petite, sans l'annoncer, et ne redit rien quand il se ferme
  await page.evaluate(() => Object.defineProperty(window, 'innerHeight', { get: () => 380, configurable: true })); await champ.fill('Hihi'); await expect(nomme(page, 'Thêm chữ')).toBeVisible(); expect(await haut()).toBe(avant);
  await nomme(page, 'Thêm chữ').click(); await expect(champ).not.toBeFocused(); await expect(nomme(page, 'Xoay và phóng to')).toBeVisible(); expect(await haut()).toBe(avant); expect((await page.locator('.panneau').boundingBox())!.y).toBeGreaterThan(300);
  await page.setViewportSize({ width: 390, height: 700 }); await expect.poll(haut).not.toBe(avant);      // une vraie rotation ou une fenêtre agrandie, elle, compte
});
