import { expect, test } from '@playwright/test';

const stage = (e: string) => `main[data-stage="${e}"]`;

test('goes in, sees the camera, comes out with the back button', async ({ page }) => {
  await page.goto('/');
  const url = page.url();
  await page.getByRole('button', { name: 'Vào chụp' }).click();
  await expect(page.locator(stage('booth'))).toBeVisible();
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Quay lại' })).toBeVisible();
  expect(page.url()).toBe(url);
  await page.goBack();
  await expect(page.locator(stage('home'))).toBeVisible();
  await expect(page.getByRole('button', { name: 'Vào chụp' })).toBeVisible();
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.srcObject)).toBeNull();
});

for (const [name, text] of [['NotAllowedError', 'Camera đang bị chặn'], ['NotFoundError', 'Máy này không có camera'], ['NotReadableError', 'App khác đang dùng camera']] as const) {
  test(`camera error: ${name}`, async ({ page }) => {
    await page.addInitScript((n) => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', n)); }, name);
    await page.goto('/');
    await page.getByRole('button', { name: 'Vào chụp' }).click();
    await expect(page.getByRole('alert').filter({ hasText: text })).toBeVisible();
    const importPhotos = page.getByRole('dialog').getByRole('button', { name: 'Tải ảnh lên' }); await expect(importPhotos).toBeVisible();
    if (name === 'NotAllowedError') { await expect(importPhotos).toHaveClass(/secondary/); await page.getByRole('button', { name: 'Thử lại' }).click(); await expect(importPhotos).toHaveClass(/primary/); }      // second refusal: importing comes first
  });
}

test('in-app browser without a camera: copy the link, photo, import', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Vào chụp' }).click();
  for (const name of ['Sao chép link', 'Chụp một tấm', 'Tải ảnh lên']) await expect(page.getByRole('dialog').getByRole('button', { name })).toBeVisible();
});

test('remembers the language and the sound', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').selectOption('fr');
  await expect(page.getByRole('button', { name: 'Entrer' })).toBeVisible();
  await page.getByRole('button', { name: 'Couper le son' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Activer le son' })).toBeVisible();
});

test('reduced motion: the viewfinder is still reached', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Vào chụp' }).click();
  await expect(page.getByRole('button', { name: 'Quay lại' })).toBeVisible();
});

test('fits in one screen, without scrolling', async ({ page }) => {
  for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Vào chụp' })).toBeInViewport();
    expect(await page.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth])).toEqual([height, width]);
  }
});
