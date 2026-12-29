// Decoration at several sizes, imported photos. node scripts/screenshots-decorate.mjs [widths]. Server on :3217
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('screenshots', { recursive: true });
const n = await chromium.launch(), choice = process.argv[2]?.split(',').map(Number);
const SIZES = [[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]].filter(([w]) => !choice || choice.includes(w));
const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((i) => `public/paintings/opt/bg-${i}-900.webp`);
await Promise.all(SIZES.map(async ([width, height]) => {
  const p = await (await n.newContext({ viewport: { width, height }, extraHTTPHeaders: { 'x-vercel-ip-country': 'VN' }, deviceScaleFactor: 1, acceptDownloads: true })).newPage(), cap = (s) => p.screenshot({ path: `screenshots/${width}-${s}.png` });
  p.setDefaultTimeout(25000); p.on('pageerror', (e) => console.log(width, 'ERROR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(width, m.text()));
  await p.goto('http://localhost:3217'); await p.getByRole('button', { name: 'Vào chụp' }).waitFor();
  await p.locator('input[type=file][multiple]').setInputFiles(photos);
  await p.locator('main[data-stage="review"]').waitFor(); await p.waitForTimeout(700); await cap('board'); await p.getByRole('button', { name: 'In ảnh' }).click();
  await p.locator('[data-finished="true"]').waitFor(); await p.waitForTimeout(300); await cap('tray'); await p.getByRole('button', { name: 'Trang trí' }).click();
  await p.locator('[data-composition]').waitFor(); await p.waitForTimeout(1800); await cap('deco-frames');
  for (const [o, f] of [['Sticker', 'stickers'], ['Chữ', 'caption'], ['Phim', 'film'], ['Nền', 'background']]) { await p.getByRole('tab', { name: o }).click(); await p.waitForTimeout(1300); await cap(`deco-${f}`); }
  await p.getByRole('tab', { name: 'Sticker' }).click(); await p.locator('.panel-body .tile').nth(2).click(); await p.waitForTimeout(400); await cap('deco-chosen');
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Viết mặt sau' }).click(); await p.locator('textarea').fill('Cái Tết đầu tiên của hai đứa mình.'); await p.waitForTimeout(500); await cap('deco-back');
  await p.getByRole('button', { name: 'Xong' }).click();                      // the first closes the back, the second finishes
  await p.getByRole('button', { name: 'Xong' }).click(); await p.locator('[data-result]').waitFor(); await p.waitForTimeout(1200); await cap('finish');
}));
await n.close();
