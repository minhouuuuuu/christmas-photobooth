import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((n) => `public/paintings/opt/bg-${n}-900.webp`), stage = (e: string) => `main[data-stage="${e}"]`;
async function print(page: Page) {
  await page.goto('/'); await page.locator('footer').waitFor(); await page.locator('input[type=file][multiple]').setInputFiles(photos);
  await page.getByRole('button', { name: 'In ảnh' }).click(); await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 });
}
const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('new session: we ask before erasing, then everything is ready to shoot', async ({ page }) => {
  await print(page); await named(page, 'Chụp lượt mới').click(); const d = page.getByRole('dialog'); await expect(d).toContainText('Bạn chưa lưu ảnh nào');
  await d.getByRole('button', { name: 'Đóng' }).click(); await expect(d).toBeHidden(); await expect(page.locator(stage('print'))).toBeVisible();
  await named(page, 'Chụp lượt mới').click(); await named(page, 'Chụp luôn, không lưu').click();
  await expect(page.locator(stage('booth'))).toBeVisible(); await expect(named(page, 'Bắt đầu chụp')).toBeEnabled();
});

test('decorate: sticker, gesture, undo, back, export identical to the screen, nothing sent', async ({ page, isMobile }) => {
  test.setTimeout(60_000); const outgoing: string[] = [], errors: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || !/^(http:\/\/localhost:3217|blob:|data:)/.test(r.url())) outgoing.push(r.url()); }); page.on('pageerror', (e) => errors.push(e.message));
  await print(page); await named(page, 'Trang trí').click();
  const c = page.locator('[data-composition]'); await expect(c).toBeVisible();
  await page.getByRole('tab', { name: 'Sticker' }).click(); if (isMobile) await named(page, 'Hoa lá').click(); await named(page, 'Hoa sen').click();
  const handle = named(page, 'Xoay và phóng to'); await expect(handle).toBeVisible();
  // drag: the sticker follows, and a single undo brings it back
  const before = (await handle.boundingBox())!;
  const center = await handle.evaluate((p) => { const r = p.parentElement!.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await page.mouse.move(center[0], center[1]); await page.mouse.down(); await page.mouse.move(center[0] - 40, center[1] + 30, { steps: 6 }); await page.mouse.up();
  const after = (await handle.boundingBox())!; expect(after.x - before.x).toBeCloseTo(-40, -1); expect(after.y - before.y).toBeCloseTo(30, -1);
  await page.keyboard.press('ControlOrMeta+z'); await expect.poll(async () => Math.round((await handle.boundingBox())!.x - before.x)).toBe(0);
  await page.keyboard.press('ControlOrMeta+z'); await expect(handle).toBeHidden();
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await page.getByRole('tab', { name: 'Khung' }).click(); await named(page, 'Bao lì xì').click(); await page.waitForTimeout(700);
  // the screen, read back at thumbnail size, to compare it with the export
  const screen = await c.evaluate((x: HTMLCanvasElement) => { const v = document.createElement('canvas'); v.width = 216; v.height = 270; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(x, 0, 0, 216, 270); return [...g.getImageData(0, 0, 216, 270).data]; });
  await named(page, 'Viết mặt sau').click(); await page.locator('textarea').fill('Thương nhau nhé'); await named(page, 'Xem mặt trước').click();
  await named(page, 'Xong').click(); await expect(page.locator(stage('finish'))).toBeVisible();
  const files: string[] = []; page.on('download', async (d) => { files.push(d.suggestedFilename()); });
  const [f] = await Promise.all([page.waitForEvent('download'), named(page, 'Lưu ảnh').click()]); expect(f.suggestedFilename()).toMatch(/^tet-photobooth-.*\.jpg$/);
  const url = `data:image/jpeg;base64,${(await readFile((await f.path())!)).toString('base64')}`;
  const [gap, l, h] = await page.evaluate(async ([u, e]) => {
    const i = new Image(); i.src = u as string; await i.decode(); let s: HTMLCanvasElement | HTMLImageElement = i, w = i.width;
    while (w > 432) { w = Math.round(w / 2); const v = document.createElement('canvas'); v.width = w; v.height = Math.round(w * 1.25); v.getContext('2d')!.drawImage(s, 0, 0, v.width, v.height); s = v; }
    const v = document.createElement('canvas'); v.width = 216; v.height = 270; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 216, 270); const d = g.getImageData(0, 0, 216, 270).data, a = e as number[];
    let n = 0; for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - a[k]) + Math.abs(d[k + 1] - a[k + 1]) + Math.abs(d[k + 2] - a[k + 2]) > 150) n++; return [n / (216 * 270), i.width, i.height];
  }, [url, screen] as const);
  console.log('pixels differing screen/export', (gap * 100).toFixed(2), '%'); expect([l, h]).toEqual([2160, 2700]); expect(gap).toBeLessThan(0.01);
  await expect.poll(() => files.length).toBe(2);                         // the image and the only written back
  expect(outgoing).toEqual([]); expect(errors).toEqual([]);
  await named(page, 'Chụp lượt mới').click(); await expect(page.locator(stage('booth'))).toBeVisible();
});

/** Goes to the final screen and waits for the image to be ready. */
async function finish(page: Page) { await print(page); await named(page, 'Trang trí').click(); await page.locator('[data-composition]').waitFor(); await named(page, 'Xong').click(); await expect(named(page, 'Chia sẻ')).toBeEnabled({ timeout: 15_000 }); }

test('sharing on a computer: story, message or post, the image copied in the right format, bare addresses', async ({ page, context }) => {
  test.setTimeout(60_000); await context.grantPermissions(['clipboard-read', 'clipboard-write']); await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await finish(page); await named(page, 'Chia sẻ').click(); const d = page.getByRole('dialog'), seen: string[] = [];
  for (const [name, top, n] of [['Story', 1920, 1], ['Tin nhắn', 1350, 4], ['Bài đăng', 1350, 4]] as const) {
    await d.getByRole('button', { name: name, exact: true }).click({ timeout: 15_000 }); await expect(d.getByRole('status')).toHaveText('Đã sao chép ảnh. Bạn chọn app rồi dán vào nhé.', { timeout: 15_000 });
    expect(await page.evaluate(async () => { const [i] = await navigator.clipboard.read(), b = await createImageBitmap(await i.getType('image/png')); return [b.width, b.height]; })).toEqual([1080, top]);
    const l = await d.getByRole('link').evaluateAll((l) => l.map((a) => ({ url: (a as HTMLAnchorElement).href, rel: (a as HTMLAnchorElement).rel }))); expect(l).toHaveLength(n);
    for (const x of l) { const u = new URL(x.url); expect(u.protocol).toBe('https:'); expect(u.search + u.hash).toBe(''); expect(x.rel).toContain('noreferrer'); seen.push(u.href); }
  }
  expect(new Set(seen).size).toBe(seen.length);
  await context.route(/instagram\.com/, (r) => r.fulfill({ body: 'ok' })); const [f] = await Promise.all([page.waitForEvent('download'), d.getByRole('link', { name: 'Instagram' }).click()]); expect(f.suggestedFilename()).toMatch(/\.jpg$/);
});

test('sharing when copying is refused: saving is offered', async ({ page }) => {
  test.setTimeout(60_000); await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
  await finish(page); await named(page, 'Chia sẻ').click(); const d = page.getByRole('dialog'); await d.getByRole('button', { name: 'Tin nhắn' }).click(); await expect(d.getByRole('status')).toContainText('không cho sao chép');
  const [f] = await Promise.all([page.waitForEvent('download'), d.getByRole('button', { name: 'Lưu ảnh' }).click()]); expect(f.suggestedFilename()).toMatch(/\.jpg$/);
});

test('sharing on a phone: the system sheet gets the image in the chosen format', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only'); test.setTimeout(60_000);
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: () => true }); Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { const b = await createImageBitmap(d.files![0]); (window as never as { sent: unknown }).sent = { keys: Object.keys(d), n: d.files!.length, type: d.files![0].type, size: [b.width, b.height] }; } }); });
  await finish(page); await named(page, 'Chia sẻ').click(); const sent = () => page.evaluate(() => (window as never as { sent: unknown }).sent);
  await named(page, 'Story').click({ timeout: 15_000 }); await expect.poll(sent).toEqual({ keys: ['files'], n: 1, type: 'image/jpeg', size: [2160, 3840] });
  await named(page, 'Bài đăng').click(); await expect.poll(sent).toEqual({ keys: ['files'], n: 1, type: 'image/jpeg', size: [2160, 2700] });
});

test('strip direction, strip moved and turned, everything can be undone', async ({ page }) => {
  test.setTimeout(60_000); await print(page); await named(page, 'Trang trí').click(); const c = page.locator('[data-composition]'); await c.waitFor(); await page.waitForTimeout(600);
  const view = () => c.evaluate((x: HTMLCanvasElement) => { const v = document.createElement('canvas'); v.width = 24; v.height = 30; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(x, 0, 0, 24, 30); return [...g.getImageData(0, 0, 24, 30).data].map((n) => n >> 4).join(); });
  const top = await view(); await named(page, 'Ngang').click(); await expect.poll(view).not.toBe(top); const wide = await view(); await named(page, 'Lưới').click(); await expect.poll(view).not.toBe(wide); await expect(named(page, 'Lưới')).toHaveAttribute('aria-pressed', 'true');
  await named(page, 'Hoàn tác').click(); await expect(named(page, 'Ngang')).toHaveAttribute('aria-pressed', 'true'); await named(page, 'Hoàn tác').click(); await expect.poll(view).toBe(top);
  // the left strip is grabbed like a sticker
  const b = (await c.boundingBox())!, x = b.x + b.width * 0.28, y = b.y + b.height * 0.5; await page.mouse.click(x, y); await expect(named(page, 'Về chỗ cũ')).toBeDisabled();
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 50, y + 24, { steps: 5 }); await page.mouse.up(); await expect(named(page, 'Về chỗ cũ')).toBeEnabled(); await expect.poll(view).not.toBe(top); const movedStrip = await view();
  await named(page, 'Xoay phải').click(); await expect.poll(view).not.toBe(movedStrip); await named(page, 'Hoàn tác').click(); await expect.poll(view).toBe(movedStrip); await named(page, 'Về chỗ cũ').click(); await expect.poll(view).toBe(top);
});

test('a moved strip goes in front of the other and stays there, its handle never leaves the image', async ({ page, isMobile }) => {
  test.setTimeout(60_000); await page.goto('/'); await page.locator('footer').waitFor(); await page.locator('input[type=file][multiple]').setInputFiles([5, 6, 7, 8, 9, 10, 11, 12].map((n) => `public/paintings/opt/bg-${n}-900.webp`));
  await named(page, 'In ảnh').click(); await page.locator('[data-finished="true"]').waitFor({ timeout: 15_000 }); await named(page, 'Trang trí').click(); const c = page.locator('[data-composition]'); await c.waitFor(); await page.waitForTimeout(700);
  const b = (await c.boundingBox())!, X = b.x + b.width * 0.28, Y = b.y + b.height * 0.42, dx = b.width * 0.44, average = (x: number, y: number) => c.evaluate((k: HTMLCanvasElement, [u, v]) => { const m = document.createElement('canvas'); m.width = m.height = 1; const g = m.getContext('2d')!, e = k.width / k.clientWidth; g.imageSmoothingQuality = 'high'; g.drawImage(k, (u - 14) * e, (v - 10) * e, 28 * e, 20 * e, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }, [x - b.x, y - b.y]);
  const near = (p: number[], q: number[]) => Math.max(...p.map((v, i) => Math.abs(v - q[i]))), left = await average(X, Y), right = await average(X + dx, Y); expect(near(left, right)).toBeGreaterThan(15);
  // during the gesture, the strip is a layer laid on the canvas: we read the screen, not the canvas
  const screen = async (x: number, y: number) => page.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const m = document.createElement('canvas'); m.width = m.height = 1; const g = m.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }, `data:image/png;base64,${(await page.screenshot({ clip: { x: x - 14, y: y - 10, width: 28, height: 20 } })).toString('base64')}`);
  await page.mouse.move(X, Y); await page.mouse.down(); await page.mouse.move(X + dx, Y, { steps: 6 }); await page.waitForTimeout(80); expect(near(await screen(X + dx, Y), left)).toBeLessThan(12);          // in front during the gesture
  await page.mouse.up(); await page.waitForTimeout(200); expect(near(await average(X + dx, Y), left)).toBeLessThan(8);                                                                                    // and after
  await page.keyboard.press('Escape'); await page.mouse.click(X + dx, Y); await expect(named(page, 'Về chỗ cũ')).toBeEnabled();      // it is indeed the one grabbed again
  for (const step of [1, 2, 3]) { await named(page, 'Xoay phải').click(); await page.waitForTimeout(500); const p = (await named(page, 'Xoay và phóng to').boundingBox())!; expect(p.x, `quarter ${step}`).toBeGreaterThanOrEqual(b.x - 1); expect(p.x + p.width).toBeLessThanOrEqual(b.x + b.width + 1); expect(p.y).toBeGreaterThanOrEqual(b.y - 1); expect(p.y + p.height).toBeLessThanOrEqual(b.y + b.height + 1); }
  // changing tab brings back the normal toolbar
  await page.getByRole('tab', { name: 'Nền' }).click(); await expect(named(page, 'Về chỗ cũ')).toHaveCount(0); await expect(named(page, 'Viết mặt sau')).toBeVisible();
  await page.getByRole('tab', { name: 'Khung' }).click(); const field = page.getByRole('textbox', { name: 'Dòng chữ dưới dải ảnh' }), direction = page.locator('.direction'), wide = async () => (await direction.boundingBox())!.width; await field.focus();
  if (isMobile) { await expect.poll(wide).toBeLessThan(1); await field.press('Enter'); } await expect.poll(wide).toBeGreaterThan(130);      // on a phone, the caption takes the line while typing
});

test('turning, enlarging or dragging a strip redraws nothing until release', async ({ page }) => {
  test.setTimeout(60_000); await print(page); await named(page, 'Trang trí').click(); const c = page.locator('[data-composition]'); await c.waitFor(); await page.waitForTimeout(900); const b = (await c.boundingBox())!;
  await page.mouse.click(b.x + b.width * 0.28, b.y + b.height * 0.5); const p = (await named(page, 'Xoay và phóng to').boundingBox())!, x = p.x + p.width / 2, y = p.y + p.height / 2; await page.waitForTimeout(500);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 12, y - 4, { steps: 3 }); await page.waitForTimeout(60);
  await page.evaluate(() => { const w = window as never as { drawings: number }; w.drawings = 0; for (const m of ['drawImage', 'fillRect', 'clearRect'] as const) { const f = CanvasRenderingContext2D.prototype[m] as (...a: unknown[]) => void; (CanvasRenderingContext2D.prototype as never as Record<string, unknown>)[m] = function (this: unknown, ...a: unknown[]) { w.drawings++; return f.apply(this, a); }; } });
  const drawings = () => page.evaluate(() => (window as never as { drawings: number }).drawings), angle = () => page.locator('.outline-seine').evaluate((e) => (e as HTMLElement).style.transform), before = await angle();
  await page.mouse.move(x - 60, y - 70, { steps: 12 }); await page.waitForTimeout(60); expect(await angle()).not.toBe(before); expect(await drawings()).toBe(0);
  await page.mouse.up(); await expect.poll(drawings).toBeGreaterThan(0); await expect(named(page, 'Về chỗ cũ')).toBeEnabled();
});

test('final screen: options above, two buttons, no credit; on iPhone the image goes to Photos', async ({ page }) => {
  test.setTimeout(60_000); const downloads: string[] = []; page.on('download', (d) => downloads.push(d.suggestedFilename()));
  await page.addInitScript(() => { Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)' }); Object.defineProperty(navigator, 'canShare', { value: () => true }); let n = 0; Object.defineProperty(navigator, 'share', { value: async () => { if (!n++) throw new DOMException('', 'AbortError'); } }); });
  await finish(page); const y = async (l: ReturnType<typeof named>) => (await l.boundingBox())!.y, options = page.locator('.panel-finish .switch'); expect(await options.count()).toBe(2); for (const o of await options.all()) expect(await y(o)).toBeLessThan(await y(named(page, 'Lưu ảnh')));
  await expect(page.locator('.panel-finish')).not.toContainText(/Nguyen Minh|máy của bạn/); await expect(named(page, 'Lưu ảnh')).toBeInViewport({ ratio: 1 }); await expect(named(page, 'Góp ý')).toBeInViewport({ ratio: 1 });
  await named(page, 'Lưu ảnh').click(); await page.waitForTimeout(300); await expect(named(page, 'Lưu ảnh')).toBeVisible();      // sheet closed without keeping anything: we do not say “saved”
  await named(page, 'Lưu ảnh').click(); await expect(named(page, 'Đã lưu ảnh')).toBeVisible(); await expect(named(page, 'Lưu ảnh')).toBeVisible(); expect(downloads).toEqual([]);
});

test('the site preview in a messaging app has an image', async ({ request }) => {
  const html = await (await request.get('/')).text(), url = /property="og:image" content="([^"]+)"/.exec(html)?.[1]; expect(url).toBeTruthy(); expect(html).toContain('summary_large_image');
  const r = await request.get(new URL(url!).pathname); expect(r.ok()).toBe(true); expect(r.headers()['content-type']).toBe('image/jpeg');
});
