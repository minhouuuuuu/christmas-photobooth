import { expect, test, type Page } from '@playwright/test';

const nomme = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), F = (...l: number[]) => l.map((n) => `public/paintings/opt/bg-${n}-900.webp`);
async function entrer(page: Page) { await page.goto('/'); await nomme(page, 'Vào chụp').click(); await expect(nomme(page, 'Bắt đầu chụp')).toBeEnabled(); await page.getByRole('combobox', { name: 'Nhạc' }).selectOption('libre'); await page.getByRole('combobox', { name: 'Hẹn giờ' }).selectOption('3'); }

test('photos modèles : une par pose, en transparence dans le viseur, jamais dans la photo ni sur le réseau', async ({ page }) => {
  test.setTimeout(60_000); const sorties: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET' || !/^(http:\/\/localhost:3217|blob:|data:)/.test(r.url())) sorties.push(r.url()); });
  await entrer(page); await nomme(page, 'Ảnh mẫu').click(); const d = page.getByRole('dialog').first(), champ = d.locator('input[type=file]'), modele = page.locator('[data-modele]');
  const boutons = d.locator('.deux-boutons').getByRole('button'); await expect(boutons).toHaveText(['Tải 4 ảnh lên']); await champ.setInputFiles(F(5, 9, 11)); await expect(boutons).toHaveText(['Tải 1 ảnh lên', 'Xong']); await champ.setInputFiles(F(6)); await expect(d.getByRole('button', { name: /Căn chỉnh ảnh mẫu/ })).toHaveCount(4); await expect(boutons).toHaveText(['Bỏ hết', 'Xong']);
  await d.getByRole('slider').fill('0.5'); await expect(modele.locator('..')).toHaveCSS('opacity', '0.5');
  await nomme(page, 'Căn chỉnh ảnh mẫu 4').click(); const x = page.getByRole('dialog').last(); await x.getByRole('button', { name: 'Xoá' }).click(); await expect(nomme(page, 'Tải 1 ảnh lên')).toBeVisible(); await expect(d).toBeVisible(); await champ.setInputFiles(F(7));
  await d.getByRole('button', { name: 'Xong' }).click(); await expect(d).toBeHidden(); await expect(page.getByRole('button', { name: 'Ảnh mẫu 4/4' })).toBeVisible();
  const vus = new Set<string>([(await modele.getAttribute('src'))!]); await nomme(page, 'Bắt đầu chụp').click(); await expect(page.locator('[data-seance="seance"] svg[viewBox="0 0 100 80"]')).toHaveCount(0);      // le croquis laisse la place au modèle
  await expect(modele.locator('..')).toHaveCSS('opacity', '0.2'); await expect(page.locator('[data-seance] img:not([data-modele])')).toHaveAttribute('src', (await modele.getAttribute('src'))!);      // pendant 3-2-1 le voile s'efface, le modèle reste net dans la carte
  while (await page.locator('main[data-etape="booth"]').count()) { const s = await modele.getAttribute('src', { timeout: 500 }).catch(() => null); if (s) vus.add(s); await page.waitForTimeout(250); }
  expect(vus.size).toBe(4); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4); await page.waitForTimeout(500);
  // la caméra factice filme un fond vert : une trace du modèle le ternirait
  const verts = await page.getByRole('button', { name: /^Tấm \d$/ }).evaluateAll((l) => l.map((b) => { const c = b.querySelector('canvas')!, v = document.createElement('canvas'); v.width = 8; v.height = 6; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 8, 6); const p = g.getImageData(0, 0, 8, 6).data; let min = 255; for (let i = 0; i < p.length; i += 4) min = Math.min(min, p[i + 1] - Math.max(p[i], p[i + 2])); return min; }));
  for (const m of verts) expect(m).toBeGreaterThan(60); expect(Math.max(...verts) - Math.min(...verts)).toBeLessThan(12); expect(sorties).toEqual([]);
});

test('revenir à l’accueil ne perd pas les photos déjà prises', async ({ page }) => {
  test.setTimeout(60_000); await entrer(page); await nomme(page, 'Bắt đầu chụp').click(); await page.waitForTimeout(3900); await nomme(page, 'Dừng').click(); await expect(page.getByText('Còn 3 tấm nữa')).toBeVisible();
  await nomme(page, 'Quay lại').click(); await expect(nomme(page, 'Vào chụp')).toBeVisible(); await nomme(page, 'Vào chụp').click(); await expect(page.getByText('Còn 3 tấm nữa')).toBeVisible(); await expect(page.getByText('Chụp nốt')).toBeVisible();
  await nomme(page, 'Chụp nốt').click(); await expect(page.locator('main[data-etape="review"]')).toBeVisible({ timeout: 25_000 });
  await nomme(page, 'Quay lại').click(); await expect(page.getByText('Ảnh vừa chụp vẫn còn')).toBeVisible(); await nomme(page, 'Xem ảnh').click(); await expect(page.getByRole('button', { name: /^Tấm \d$/ })).toHaveCount(4);
});

test('le déclencheur et le décompte restent à l’écran, sans toucher le visage au téléphone', async ({ page, isMobile }) => {
  for (const [width, height] of isMobile ? [[360, 640], [390, 844]] : [[1440, 900], [1024, 700]]) {
    await page.setViewportSize({ width, height }); await entrer(page); await expect(nomme(page, 'Bắt đầu chụp')).toBeInViewport({ ratio: 1 }); await nomme(page, 'Bắt đầu chụp').click();
    const c = page.locator('.chiffre'); await expect(c).toBeVisible(); await expect(c).toBeInViewport({ ratio: 1 });
    if (isMobile) { const b = await c.evaluate((x: HTMLElement) => ({ bas: x.offsetTop + x.offsetHeight / 2, haut: x.offsetTop - x.offsetHeight / 2 })), video = await page.locator('[data-seance] > div').first().evaluate((x) => x.getBoundingClientRect().top); expect(b.bas).toBeLessThanOrEqual(video); expect(b.haut).toBeGreaterThanOrEqual(0); }
    await nomme(page, 'Dừng').click();
  }
});

test('petit téléphone : le déclencheur reste entier dans les trois langues', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'réservé au tactile'); await page.setViewportSize({ width: 360, height: 640 });
  for (const [langue, entree, musique, declencheur] of [['vi', 'Vào chụp', 'Nhạc', 'Bắt đầu chụp'], ['fr', 'Entrer', 'Musique', 'Commencer'], ['en', 'Step in', 'Music', 'Start']]) {
    await page.goto('/'); await page.getByRole('combobox').selectOption(langue); await nomme(page, entree).click(); await page.getByRole('combobox', { name: musique }).selectOption('libre'); await expect(nomme(page, declencheur)).toBeInViewport({ ratio: 1 });
  }
});
