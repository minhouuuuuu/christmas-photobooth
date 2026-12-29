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

// ---------- the language of the country, and the previews ----------
for (const [country, lang, enter] of [['VN', 'vi', 'Vào chụp'], ['FR', 'fr', 'Entrer'], ['US', 'en', 'Step in'], ['', 'en', 'Step in']] as const) {
  test.describe(country || 'unknown country', () => {
    test.use({ extraHTTPHeaders: country ? { 'x-vercel-ip-country': country } : {} });
    test(`the site opens in ${lang}, and a choice made by hand wins`, async ({ page }) => {
      // the home buttons only ever exist in the right language: no change in plain sight
      await page.addInitScript(() => { const seen = new Set<string>(); (window as never as { seen: Set<string> }).seen = seen; new MutationObserver(() => { const b = document.querySelector('[data-focus] button'); if (b && !document.querySelector('.prelude:not([data-leaving])')) seen.add(b.textContent!); }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true }); });
      await page.goto('/'); await page.getByRole('button', { name: enter, exact: true }).waitFor(); await expect(page.locator('html')).toHaveAttribute('lang', lang); await page.locator('.prelude').waitFor({ state: 'detached' });
      expect(await page.evaluate(() => [...(window as never as { seen: Set<string> }).seen])).toEqual([enter]); expect(new URL(page.url()).pathname).toBe(lang === 'vi' ? '/' : `/${lang}`);
      const [other, word] = lang === 'vi' ? ['fr', 'Entrer'] : ['vi', 'Vào chụp']; await page.locator('.fixed-settings select').selectOption(other); await page.getByRole('button', { name: word, exact: true }).waitFor();
      await page.reload(); await page.getByRole('button', { name: word, exact: true }).waitFor(); await expect(page.locator('html')).toHaveAttribute('lang', other);
    });
  });
}
test('a link opens in the language of the reader, whatever the sender speaks', async ({ page }) => {
  const url = `/fr/gift#t=${Buffer.from(JSON.stringify({ v: 1, n: 'Linh', m: '', p: 'bg-4' })).toString('base64url')}`;
  await page.goto(url); await page.getByRole('button', { name: 'Vào chụp', exact: true }).waitFor(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Photobooth của Linh'); expect(page.url()).toContain(url);
});
test('every kind of link has its preview, in the language of the sender', async ({ request }) => {
  const meta = (html: string, p: string) => new RegExp(`<meta (?:property|name)="${p}" content="([^"]*)"`).exec(html)?.[1];
  for (const [path, locale, title, image] of [['/', 'vi_VN', 'Tết Photobooth', 'site'], ['/fr', 'fr_FR', 'Tết Photobooth', 'site'], ['/en/gift', 'en_US', 'A photobooth for you', 'gift-en'], ['/vi/duo', 'vi_VN', 'Còn thiếu nửa của bạn', 'duo'], ['/fr/duo', 'fr_FR', 'Il manque ta moitié', 'duo']]) {
    const r = await request.get(path), html = await r.text(); expect(r.status(), path).toBe(200); expect([meta(html, 'og:locale'), meta(html, 'og:title'), meta(html, 'twitter:card')], path).toEqual([locale, title, 'summary_large_image']);
    const url = meta(html, 'og:image')!; expect(url).toContain(`/share/${image}.jpg`); expect((await request.get(new URL(url).pathname)).headers()['content-type']).toBe('image/jpeg');
  }
  for (const path of ['/de', '/fr/other', '/fr/gift/more']) expect((await request.get(path)).status(), path).toBe(404);
});

test('a gift link keeps the language and the sound already chosen', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('photobooth', JSON.stringify({ state: { langue: 'fr', muet: true }, version: 0 })); } });
  const url = `/#t=${Buffer.from(JSON.stringify({ v: 1, n: 'Linh', m: '', p: 'bg-4' })).toString('base64url')}`;
  for (let i = 0; i < 2; i++) { await page.goto(url); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Photobooth pour Linh'); await page.getByRole('button', { name: 'Entrer', exact: true }).waitFor(); await page.reload(); }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('photobooth')!).state)).toEqual({ lang: 'fr', langChosen: true, muted: true });
});
test('the site opens without storage', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('blocked', 'SecurityError'); } }); Object.defineProperty(document, 'cookie', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  await page.goto('/'); await page.getByRole('button', { name: 'Step in', exact: true }).click(); await page.locator('main[data-stage="booth"] select').nth(1).waitFor(); expect(errors).toEqual([]);
});
test('after a change of language, going back does not bring the old address back', async ({ page }) => {
  await page.goto('/'); await page.locator('.fixed-settings select').selectOption('fr'); await page.getByRole('button', { name: 'Entrer', exact: true }).click(); await page.locator('main[data-stage="booth"] select').nth(1).waitFor();
  await page.locator('.fixed-settings select').selectOption('en'); await expect(page).toHaveURL(/\/en$/); await page.goBack(); await page.getByRole('button', { name: 'Step in', exact: true }).waitFor(); await expect(page).toHaveURL(/\/en$/); await page.waitForTimeout(500); await expect(page).toHaveURL(/\/en$/);
});
for (const lang of ['fr', 'en']) test(`${lang} : the tabs of the help fit in their bar`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await page.addInitScript((l) => localStorage.setItem('photobooth', JSON.stringify({ state: { lang: l, muted: true }, version: 0 })), lang);
  await page.goto('/'); await page.getByRole('button', { name: 'Questions' }).click(); const tabs = page.getByRole('dialog').getByRole('tab'); await tabs.first().waitFor();
  for (const t of await tabs.all()) expect(await t.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width <= e.clientWidth; }), (await t.textContent())!).toBe(true);
});
