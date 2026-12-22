// Captures aux cinq tailles de contrôle, dans captures/ (hors de Git). Serveur attendu sur :3217
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('captures', { recursive: true });
const n = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
await Promise.all([[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]].map(async ([width, height]) => {
  const p = await (await n.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage(), nom = (s) => `captures/${width}-${s}.png`;
  p.on('pageerror', (e) => console.log(width, 'ERREUR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(width, m.text()));
  p.setDefaultTimeout(8000); await p.goto('http://localhost:3217', { waitUntil: 'networkidle' }); await p.waitForTimeout(700);
  await p.screenshot({ path: nom('accueil') });
  await p.getByRole('button', { name: 'Vào chụp' }).click();
  await p.waitForSelector('main[data-etape="booth"]'); await p.waitForTimeout(1150);
  await p.screenshot({ path: nom('rideau') });
  await p.getByRole('button', { name: 'Quay lại' }).waitFor(); await p.waitForTimeout(300);
  await p.screenshot({ path: nom('viseur') });
}));
const p = await n.newPage({ viewport: { width: 1500, height: 900 } });
await p.goto('http://localhost:3217/dev', { waitUntil: 'networkidle' }); await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
await p.screenshot({ path: 'captures/dev.png', fullPage: true });
await n.close();
