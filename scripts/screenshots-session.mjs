// Session, board and printing at five sizes, with test images instead of the webcam. Server on :3217
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('screenshots', { recursive: true });
const n = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const choice = process.argv[2]?.split(',').map(Number);
await Promise.all([[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]].filter(([w]) => !choice || choice.includes(w)).map(async ([width, height]) => {
  const p = await (await n.newContext({ viewport: { width, height }, extraHTTPHeaders: { 'x-vercel-ip-country': 'VN' } })).newPage(), cap = (s) => p.screenshot({ path: `screenshots/${width}-${s}.png` });
  p.setDefaultTimeout(30000); p.on('pageerror', (e) => console.log(width, 'ERROR', e.message));
  await p.goto('http://localhost:3217');
  await p.getByRole('button', { name: 'Vào chụp' }).click();
  // the green test card hides the grain: play a moving painting into the video instead
  await p.getByRole('button', { name: 'Bắt đầu chụp' }).waitFor();
  await p.evaluate(async () => {
    const i = new Image(); i.src = '/paintings/opt/bg-2-1600.webp'; await i.decode(); const c = document.createElement('canvas'); c.width = 1280; c.height = 960; const x = c.getContext('2d');
    const d = (t) => { x.drawImage(i, 100 + Math.sin(t / 900) * 60, 330, 900, 675, 0, 0, 1280, 960); requestAnimationFrame(d); }; d(0); const v = document.querySelector('video'); v.srcObject = c.captureStream(30); await v.play();
  });
  await p.waitForTimeout(500); await cap('studio');
  await p.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await p.locator('.digit').first().waitFor(); await p.waitForTimeout(2900); await cap('session');
  await p.locator('main[data-stage="review"]').waitFor(); await p.waitForTimeout(900); await cap('board');
  await p.locator('main[data-stage="print"]').waitFor(); await p.waitForTimeout(2600); await cap('printing');
  await p.locator('[data-finished="true"]').waitFor(); await p.waitForTimeout(200); await cap('tray');
  await p.getByRole('button', { name: 'Dải để giữ' }).click(); await p.waitForTimeout(600); await cap('in-hand');
}));
const p = await n.newPage({ viewport: { width: 1400, height: 900 } }); await p.goto('http://localhost:3217/dev/film'); await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/dev-film.png', fullPage: true });
await n.close();
