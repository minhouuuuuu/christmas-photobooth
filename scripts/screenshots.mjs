// Screenshots at the five control sizes, in screenshots/ (kept out of Git). Server expected on :3217
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('screenshots', { recursive: true });
const n = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
await Promise.all([[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]].map(async ([width, height]) => {
  const p = await (await n.newContext({ viewport: { width, height }, extraHTTPHeaders: { 'x-vercel-ip-country': 'VN' }, deviceScaleFactor: 1 })).newPage(), name = (s) => `screenshots/${width}-${s}.png`;
  p.on('pageerror', (e) => console.log(width, 'ERROR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(width, m.text()));
  p.setDefaultTimeout(8000); await p.goto('http://localhost:3217', { waitUntil: 'networkidle' }); await p.waitForTimeout(700);
  await p.screenshot({ path: name('home') });
  await p.getByRole('button', { name: 'Vào chụp' }).click();
  await p.waitForSelector('main[data-stage="booth"]'); await p.waitForTimeout(1150);
  await p.screenshot({ path: name('curtain') });
  await p.getByRole('button', { name: 'Quay lại' }).waitFor(); await p.waitForTimeout(300);
  await p.screenshot({ path: name('viewfinder') });
}));
const p = await n.newPage({ viewport: { width: 1500, height: 900 } });
await p.goto('http://localhost:3217/dev', { waitUntil: 'networkidle' }); await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
await p.screenshot({ path: 'screenshots/dev.png', fullPage: true });
await n.close();
