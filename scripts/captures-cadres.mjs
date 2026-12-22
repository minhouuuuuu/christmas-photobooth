// Les sept cadres et les pellicules N&B, à l'échelle de l'écran. Serveur sur :3217
import { chromium } from '@playwright/test';
const n = await chromium.launch(), p = await n.newPage({ viewport: { width: 1440, height: 1300 } }); p.setDefaultTimeout(20000);
const photos = [1, 2, 3, 4, 1, 2, 3, 4].map((i) => process.argv[2] ?? `public/paintings/opt/bg-${i}-900.webp`);
await p.goto('http://localhost:3217'); await p.getByRole('button', { name: 'Vào chụp' }).waitFor(); await p.locator('input[type=file][multiple]').setInputFiles(photos);
await p.getByRole('button', { name: 'In ảnh' }).click(); await p.locator('[data-fini="true"]').waitFor(); await p.getByRole('button', { name: 'Trang trí' }).click();
const c = p.locator('[data-composition]'); await c.waitFor();
for (const [k, nom] of ['Vòng lá thông', 'Dây đèn', 'Bánh gừng', 'Len đan', 'Đêm tuyết', 'Thiệp Noel cũ', 'Trắng'].entries()) { await p.getByRole('button', { name: nom, exact: true }).first().click(); await p.waitForTimeout(450); await c.screenshot({ path: `captures/cadre-${k}.png` }); }
await p.getByRole('tab', { name: 'Phim' }).click();
for (const nom of ['Phố cổ 3200', 'Tiệm ảnh']) { await p.getByRole('button', { name: nom }).click(); await p.waitForTimeout(450); await c.screenshot({ path: `captures/film-${nom.slice(0, 2)}.png` }); }
await n.close();
