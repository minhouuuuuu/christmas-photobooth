import { expect, test } from '@playwright/test';

const etape = (e: string) => `main[data-etape="${e}"]`;

test('entre, voit la caméra, ressort avec le bouton retour', async ({ page }) => {
  await page.goto('/');
  const url = page.url();
  await page.getByRole('button', { name: 'Vào chụp' }).click();
  await expect(page.locator(etape('booth'))).toBeVisible();
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Quay lại' })).toBeVisible();
  expect(page.url()).toBe(url);
  await page.goBack();
  await expect(page.locator(etape('home'))).toBeVisible();
  await expect(page.getByRole('button', { name: 'Vào chụp' })).toBeVisible();
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.srcObject)).toBeNull();
});

for (const [nom, texte] of [['NotAllowedError', 'Camera đang bị chặn'], ['NotFoundError', 'Máy này không có camera'], ['NotReadableError', 'App khác đang dùng camera']] as const) {
  test(`caméra en erreur : ${nom}`, async ({ page }) => {
    await page.addInitScript((n) => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', n)); }, nom);
    await page.goto('/');
    await page.getByRole('button', { name: 'Vào chụp' }).click();
    await expect(page.getByRole('alert').filter({ hasText: texte })).toBeVisible();
    const importer = page.getByRole('dialog').getByRole('button', { name: 'Tải ảnh lên' }); await expect(importer).toBeVisible();
    if (nom === 'NotAllowedError') { await expect(importer).toHaveClass(/secondaire/); await page.getByRole('button', { name: 'Thử lại' }).click(); await expect(importer).toHaveClass(/principal/); }      // deuxième refus : l'import passe devant
  });
}

test('navigateur intégré sans caméra : copier le lien, photo, import', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Vào chụp' }).click();
  for (const name of ['Sao chép link', 'Chụp một tấm', 'Tải ảnh lên']) await expect(page.getByRole('dialog').getByRole('button', { name })).toBeVisible();
});

test('mémorise la langue et le son', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').selectOption('fr');
  await expect(page.getByRole('button', { name: 'Entrer' })).toBeVisible();
  await page.getByRole('button', { name: 'Couper le son' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Activer le son' })).toBeVisible();
});

test('mouvement réduit : on arrive quand même au viseur', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Vào chụp' }).click();
  await expect(page.getByRole('button', { name: 'Quay lại' })).toBeVisible();
});

test('tient dans un écran, sans défilement', async ({ page }) => {
  for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Vào chụp' })).toBeInViewport();
    expect(await page.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth])).toEqual([height, width]);
  }
});
