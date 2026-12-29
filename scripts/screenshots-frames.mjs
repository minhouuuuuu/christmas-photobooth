// The seven frames and the black-and-white films, at screen scale. Server on :3217
import { chromium } from '@playwright/test';
const n = await chromium.launch(), p = await n.newPage({ viewport: { width: 1440, height: 1300 }, extraHTTPHeaders: { 'x-vercel-ip-country': 'VN' } }); p.setDefaultTimeout(20000);
const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((i) => process.argv[2] ?? `public/paintings/opt/bg-${i}-900.webp`);
await p.goto('http://localhost:3217'); await p.getByRole('button', { name: 'Vào chụp' }).waitFor(); await p.locator('input[type=file][multiple]').setInputFiles(photos);
await p.getByRole('button', { name: 'In ảnh' }).click(); await p.locator('[data-finished="true"]').waitFor(); await p.getByRole('button', { name: 'Trang trí' }).click();
const c = p.locator('[data-composition]'); await c.waitFor();
for (const [k, name] of ['Cành đào', 'Cành mai', 'Bánh chưng', 'Bao lì xì', 'Tranh Đông Hồ', 'Câu đối đỏ', 'Trắng'].entries()) { await p.getByRole('button', { name: name, exact: true }).first().click(); await p.waitForTimeout(450); await c.screenshot({ path: `screenshots/frame-${k}.png` }); }
await p.getByRole('tab', { name: 'Phim' }).click();
for (const name of ['Phố cổ 3200', 'Tiệm ảnh']) { await p.getByRole('button', { name: name }).click(); await p.waitForTimeout(450); await c.screenshot({ path: `screenshots/film-${name.slice(0, 2)}.png` }); }
await n.close();
