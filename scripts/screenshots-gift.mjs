// Gift link: form, sign with the name, note on the tray, back. node scripts/screenshots-gift.mjs [widths]. Server on :3217
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('screenshots', { recursive: true });
const n = await chromium.launch(), choice = process.argv[2]?.split(',').map(Number), photos = [1, 2, 3, 4, 1, 2, 3, 4].map((i) => `public/paintings/opt/bg-${i}-900.webp`);
const word = 'Thược dược ở Đà Lạt, trời đẹp lắm. Nắng ấm, gió nhẹ. Ăn Tết vui nhé!', link = `http://localhost:3217/#t=${Buffer.from(JSON.stringify({ v: 1, n: 'Thùy Dương', m: word, p: 'bg-4', d: '2027-02-06' })).toString('base64url')}`;
await Promise.all([[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]].filter(([w]) => !choice || choice.includes(w)).map(async ([width, height]) => {
  const p = await (await n.newContext({ viewport: { width, height }, extraHTTPHeaders: { 'x-vercel-ip-country': 'VN' } })).newPage(), cap = (s) => p.screenshot({ path: `screenshots/${width}-gift-${s}.png` }); p.setDefaultTimeout(20000); p.on('pageerror', (e) => console.log(width, 'ERROR', e.message));
  await p.goto(link); await p.getByRole('button', { name: 'Vào chụp' }).waitFor(); await p.waitForTimeout(900); await cap('home');
  await p.getByRole('button', { name: 'Tặng bạn bè' }).click(); await p.getByLabel('Tên người nhận').fill('Linh'); await p.getByLabel('Lời nhắn').fill(word); await p.waitForTimeout(600); await cap('gift'); await p.getByRole('button', { name: 'Đóng' }).click();
  await p.locator('input[type=file][multiple]').setInputFiles(photos); await p.getByRole('button', { name: 'In ảnh' }).click(); await p.locator('[data-finished="true"]').waitFor(); await p.waitForTimeout(500); await cap('tray');
  await p.getByRole('button', { name: 'Có lời nhắn ở mặt sau' }).click(); await p.waitForTimeout(500); await cap('back');
}));
await n.close();
