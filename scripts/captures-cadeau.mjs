// Lien cadeau : formulaire, enseigne au prénom, note sur le bac, dos. node scripts/captures-cadeau.mjs [largeurs]. Serveur sur :3217
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('captures', { recursive: true });
const n = await chromium.launch(), choix = process.argv[2]?.split(',').map(Number), photos = [1, 2, 3, 4, 1, 2, 3, 4].map((i) => `public/paintings/opt/bg-${i}-900.webp`);
const mot = 'Thược dược ở Đà Lạt, trời đẹp lắm. Nắng ấm, gió nhẹ. Giáng sinh vui vẻ nhé!', lien = `http://localhost:3217/#t=${Buffer.from(JSON.stringify({ v: 1, n: 'Thùy Dương', m: mot, p: 'bg-4', d: '2026-12-25' })).toString('base64url')}`;
await Promise.all([[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]].filter(([w]) => !choix || choix.includes(w)).map(async ([width, height]) => {
  const p = await (await n.newContext({ viewport: { width, height } })).newPage(), cap = (s) => p.screenshot({ path: `captures/${width}-cadeau-${s}.png` }); p.setDefaultTimeout(20000); p.on('pageerror', (e) => console.log(width, 'ERREUR', e.message));
  await p.goto(lien); await p.getByRole('button', { name: 'Vào chụp' }).waitFor(); await p.waitForTimeout(900); await cap('accueil');
  await p.getByRole('button', { name: 'Tặng bạn bè' }).click(); await p.getByLabel('Tên người nhận').fill('Linh'); await p.getByLabel('Lời nhắn').fill(mot); await p.waitForTimeout(600); await cap('offrir'); await p.getByRole('button', { name: 'Đóng' }).click();
  await p.locator('input[type=file][multiple]').setInputFiles(photos); await p.getByRole('button', { name: 'In ảnh' }).click(); await p.locator('[data-fini="true"]').waitFor(); await p.waitForTimeout(500); await cap('bac');
  await p.getByRole('button', { name: 'Có lời nhắn ở mặt sau' }).click(); await p.waitForTimeout(500); await cap('dos');
}));
await n.close();
