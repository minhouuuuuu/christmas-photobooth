import { expect, test, type Page } from '@playwright/test';

const F = [1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`);
/** Tout ce qui se lit ou s'entend à l'écran avec des lettres propres au vietnamien. Le choix de la langue, le nom de l'auteur et celui du site gardent les leurs. */
const vietnamien = (page: Page) => page.evaluate(() => {
  const viet = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i, l = new Set<string>();
  for (const e of document.querySelectorAll('main *')) {
    if (e.closest('.fixe-reglages, script, style')) continue; const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? '');
    for (const x of [...t, ...['aria-label', 'title', 'placeholder', 'alt'].map((a) => e.getAttribute(a) ?? ''), e instanceof HTMLInputElement ? e.value : '']) if (viet.test(x.replace(/Nguyễn Minh|phở|Tết Photobooth/gi, ''))) l.add(x.trim());
  }
  return [...l];
});

for (const [langue, m] of [['fr', { entrer: 'Entrer', imprimer: 'Imprimer', decorer: 'Décorer', fini: 'Terminé' }], ['en', { entrer: 'Step in', imprimer: 'Print', decorer: 'Decorate', fini: 'Done' }]] as const) {
  test(`${langue} : pas un mot de vietnamien, de l’accueil à l’écran final`, async ({ page }) => {
    test.setTimeout(60_000); await page.addInitScript((l) => localStorage.setItem('photobooth', JSON.stringify({ state: { langue: l, muet: true }, version: 0 })), langue);
    const net = async (ou: string) => expect.soft(await vietnamien(page), `${langue}, ${ou}`).toEqual([]), bouton = (name: string) => page.getByRole('button', { name, exact: true });
    await page.goto('/'); await expect(page.locator('html')).toHaveAttribute('lang', langue); await page.locator('.prelude').waitFor({ state: 'detached' }); await net('accueil');
    await bouton(m.entrer).click(); await page.locator('main[data-etape="booth"] select').nth(1).waitFor(); await net('cabine'); await page.goBack(); await bouton(m.entrer).waitFor();
    await page.locator('input[type=file][multiple]').setInputFiles(F); await bouton(m.imprimer).waitFor(); await net('photos'); await bouton(m.imprimer).click();
    await page.locator('[data-fini="true"]').waitFor({ timeout: 15_000 }); await net('impression'); await bouton(m.decorer).click(); await page.locator('[data-composition]').waitFor();
    for (const [i, o] of (await page.getByRole('tab').all()).entries()) { await o.click(); const r = page.locator('.rayon'); await net(`onglet ${i + 1}`); if (i !== 3) for (const x of await r.all()) { await x.click(); await net(`onglet ${i + 1}, ${await x.textContent()}`); } }
    await bouton(m.fini).click(); await page.locator('main[data-etape="finish"]').waitFor(); await net('fin');
  });
}
