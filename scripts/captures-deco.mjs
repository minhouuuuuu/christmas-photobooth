// Déco à plusieurs tailles, photos importées. node scripts/captures-deco.mjs [largeurs]. Serveur sur :3217
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('captures', { recursive: true });
const n = await chromium.launch(), choix = process.argv[2]?.split(',').map(Number);
const TAILLES = [[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]].filter(([w]) => !choix || choix.includes(w));
const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((i) => `public/paintings/opt/bg-${i}-900.webp`);
await Promise.all(TAILLES.map(async ([width, height]) => {
  const p = await (await n.newContext({ viewport: { width, height }, deviceScaleFactor: 1, acceptDownloads: true })).newPage(), cap = (s) => p.screenshot({ path: `captures/${width}-${s}.png` });
  p.setDefaultTimeout(25000); p.on('pageerror', (e) => console.log(width, 'ERREUR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(width, m.text()));
  await p.goto('http://localhost:3217'); await p.getByRole('button', { name: 'Vào chụp' }).waitFor();
  await p.locator('input[type=file][multiple]').setInputFiles(photos);
  await p.locator('main[data-etape="review"]').waitFor(); await p.waitForTimeout(700); await cap('planche'); await p.getByRole('button', { name: 'In ảnh' }).click();
  await p.locator('[data-fini="true"]').waitFor(); await p.waitForTimeout(300); await cap('bac'); await p.getByRole('button', { name: 'Trang trí' }).click();
  await p.locator('[data-composition]').waitFor(); await p.waitForTimeout(1800); await cap('deco-cadres');
  for (const [o, f] of [['Sticker', 'stickers'], ['Chữ', 'texte'], ['Phim', 'film'], ['Nền', 'fond']]) { await p.getByRole('tab', { name: o }).click(); await p.waitForTimeout(1300); await cap(`deco-${f}`); }
  await p.getByRole('tab', { name: 'Sticker' }).click(); await p.locator('.contenu .tuile').nth(2).click(); await p.waitForTimeout(400); await cap('deco-choisi');
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Viết mặt sau' }).click(); await p.locator('textarea').fill('Cái Tết đầu tiên của hai đứa mình.'); await p.waitForTimeout(500); await cap('deco-dos');
  await p.getByRole('button', { name: 'Xong' }).click();                      // le premier referme le dos, le second finit
  await p.getByRole('button', { name: 'Xong' }).click(); await p.locator('[data-resultat]').waitFor(); await p.waitForTimeout(1200); await cap('fin');
}));
await n.close();
