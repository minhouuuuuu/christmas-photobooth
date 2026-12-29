import { expect, test, type Page } from '@playwright/test';

const F = [1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`);
/** Everything read or heard on screen with letters found only in Vietnamese. The language choice, the author's name and the site's keep theirs. */
const vietnameseText = (page: Page) => page.evaluate(() => {
  const viet = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i, l = new Set<string>();
  for (const e of document.querySelectorAll('main *')) {
    if (e.closest('.fixed-settings, script, style')) continue; const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? '');
    for (const x of [...t, ...['aria-label', 'title', 'placeholder', 'alt'].map((a) => e.getAttribute(a) ?? ''), e instanceof HTMLInputElement ? e.value : '']) if (viet.test(x.replace(/Nguyễn Minh|phở|Tết Photobooth/gi, ''))) l.add(x.trim());
  }
  return [...l];
});

for (const [lang, m] of [['fr', { enter: 'Entrer', print: 'Imprimer', decorate: 'Décorer', finished: 'Terminé' }], ['en', { enter: 'Step in', print: 'Print', decorate: 'Decorate', finished: 'Done' }]] as const) {
  test(`${lang} : not a word of Vietnamese, from home to the final screen`, async ({ page }) => {
    test.setTimeout(60_000); await page.addInitScript((l) => localStorage.setItem('photobooth', JSON.stringify({ state: { lang: l, muted: true }, version: 0 })), lang);
    const clean = async (where: string) => expect.soft(await vietnameseText(page), `${lang}, ${where}`).toEqual([]), button = (name: string) => page.getByRole('button', { name, exact: true });
    await page.goto('/'); await expect(page.locator('html')).toHaveAttribute('lang', lang); await page.locator('.prelude').waitFor({ state: 'detached' }); await clean('home');
    await button(m.enter).click(); await page.locator('main[data-stage="booth"] select').nth(1).waitFor(); await clean('booth'); await page.goBack(); await button(m.enter).waitFor();
    await page.locator('input[type=file][multiple]').setInputFiles(F); await button(m.print).waitFor(); await clean('photos'); await button(m.print).click();
    await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await clean('printing'); await button(m.decorate).click(); await page.locator('[data-composition]').waitFor();
    for (const [i, o] of (await page.getByRole('tab').all()).entries()) { await o.click(); const r = page.locator('.shelf'); await clean(`tab ${i + 1}`); if (i !== 3) for (const x of await r.all()) { await x.click(); await clean(`tab ${i + 1}, ${await x.textContent()}`); } }
    await button(m.finished).click(); await page.locator('main[data-stage="finish"]').waitFor(); await clean('finish');
  });
}
