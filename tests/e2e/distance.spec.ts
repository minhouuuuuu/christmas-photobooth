import { expect, test, type Page } from '@playwright/test';

const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), stage = (e: string) => `main[data-stage="${e}"]`;
async function session(page: Page) { await expect(page.locator(stage('booth'))).toBeVisible({ timeout: 15_000 }); await expect(named(page, 'Bắt đầu chụp')).toBeEnabled({ timeout: 15_000 }); await named(page, 'Bắt đầu chụp').click(); await expect(page.locator(stage('review'))).toBeVisible({ timeout: 60_000 }); await expect(page.locator('.thumb')).toHaveCount(8); }
/** The average colour of each half of a photo on the board. */
const halves = (page: Page) => page.locator('.thumb canvas').first().evaluate((c: HTMLCanvasElement) => { const v = document.createElement('canvas'); v.width = 2; v.height = 1; const x = v.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 2, 1); const d = x.getImageData(0, 0, 2, 1).data; return [d[1] - d[0], d[5] - d[4]]; });

test('from afar: a half each, one link, and the photos joined on both sides', async ({ page, browser, isMobile }) => {
  test.skip(!isMobile, 'one screen is enough, the journey is long'); test.setTimeout(150_000);
  const uploads: { url: string; body: Buffer | null }[] = []; page.on('request', (r) => { if (!/^(blob:|data:)/.test(r.url()) && (r.method() !== 'GET' || !r.url().startsWith('http://localhost:3217'))) uploads.push({ url: r.url(), body: r.postDataBuffer() }); });
  await page.goto('/'); await page.locator('.prelude').waitFor({ state: 'detached' }); await named(page, 'Chụp chung từ xa').click(); const d = page.getByRole('dialog'); await d.getByLabel('Bên phải').check(); await d.getByRole('button', { name: 'Vào chụp' }).click();
  await session(page); expect(uploads).toHaveLength(0);      // nothing leaves before it is asked for
  await expect.poll(async () => (await halves(page)).map((v) => v > 60)).toEqual([false, true]);      // the test camera is green: it only takes up the right
  await named(page, 'Gửi link').click(); const address = d.locator('.address'); await expect(address).toBeVisible({ timeout: 20_000 }); const link = `http://${await address.textContent()}`, key = link.split('.').pop()!;
  const upload = uploads.filter((e) => e.body); expect(upload).toHaveLength(1); expect(upload[0].url).toMatch(/^http:\/\/localhost:3217\/api\/duo\/[\w-]+\/a$/); expect(upload[0].body!.includes('JFIF')).toBe(false); expect(uploads.every((e) => !e.url.includes(key) && !e.body?.includes(key))).toBe(true);      // encrypted, and the key stays here

  const other = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:3217' })).newPage(); await other.goto(link); await expect(other.getByRole('dialog')).toContainText('Tới lượt bạn', { timeout: 20_000 }); await named(other, 'Chụp nửa còn lại').click(); await expect(other.locator('[data-half="second"]')).toBeVisible({ timeout: 15_000 });
  await session(other); await expect.poll(async () => (await halves(other)).every((v) => v > 60)).toBe(true); await named(other, 'In ảnh').click(); await expect(other.getByText('Đã gửi ảnh qua link')).toBeVisible({ timeout: 20_000 });

  await expect(d).toContainText('Ảnh đôi xong rồi', { timeout: 45_000 }); await d.getByRole('button', { name: 'Xem ảnh' }).click(); await expect(page.locator(stage('review'))).toBeVisible(); await expect.poll(async () => (await halves(page)).every((v) => v > 60)).toBe(true);
  await named(page, 'In ảnh').click(); await expect(page.locator(stage('print'))).toBeVisible();
});

test('from afar: an expired or made-up link says so, and the ordinary booth is still there', async ({ page }) => {
  await page.goto(`/#d=g00-${'a'.repeat(16)}.${'b'.repeat(22)}`); const d = page.getByRole('dialog'); await expect(d).toContainText('Link này đã hết hạn', { timeout: 15_000 }); await d.getByRole('button', { name: 'Đóng' }).click(); await named(page, 'Vào chụp').click(); await expect(page.locator(stage('booth'))).toBeVisible();
});

test('from afar: the server refuses another origin, an oversized packet, a place already taken', async ({ request, page }) => {
  await page.goto('/'); const id = `${Math.floor(Date.now() / 864e5).toString(36)}-${Array.from({ length: 16 }, () => 'abcdefghij'[Math.floor(Math.random() * 10)]).join('')}`, body = Buffer.alloc(2000, 7), url = (p: string) => `/api/duo/${id}/${p}`, h = { origin: 'http://localhost:3217', 'content-type': 'application/octet-stream' };
  expect((await request.put(url('a'), { data: body, headers: { ...h, origin: 'https://elsewhere.example' } })).status()).toBe(403); expect((await request.put(url('b'), { data: body, headers: h })).status()).toBe(404); expect((await request.put(url('a'), { data: Buffer.alloc(4_300_000), headers: h })).status()).toBe(413);
  expect((await request.put(url('a'), { data: body, headers: h })).status()).toBe(204); expect((await request.put(url('a'), { data: body, headers: h })).status()).toBe(409); const r = await request.get(url('a')); expect(r.status()).toBe(200); expect((await r.body()).equals(body)).toBe(true); expect(r.headers()['cache-control']).toBe('no-store');
  expect((await request.get('/api/duo/..%2F..%2Fetc/a')).status()).toBe(404); expect((await request.get(url('c'))).status()).toBe(404);
});
