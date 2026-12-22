// Séance, planche et impression à cinq tailles, avec des images de test à la place de la webcam. Serveur sur :3217
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('captures', { recursive: true });
const n = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const choix = process.argv[2]?.split(',').map(Number);
await Promise.all([[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]].filter(([w]) => !choix || choix.includes(w)).map(async ([width, height]) => {
  const p = await (await n.newContext({ viewport: { width, height } })).newPage(), cap = (s) => p.screenshot({ path: `captures/${width}-${s}.png` });
  p.setDefaultTimeout(30000); p.on('pageerror', (e) => console.log(width, 'ERREUR', e.message));
  await p.goto('http://localhost:3217');
  await p.getByRole('button', { name: 'Vào chụp' }).click();
  // la mire verte cache le grain : on rejoue un tableau qui bouge dans la vidéo
  await p.getByRole('button', { name: 'Bắt đầu chụp' }).waitFor();
  await p.evaluate(async () => {
    const i = new Image(); i.src = '/paintings/opt/bg-2-1600.webp'; await i.decode(); const c = document.createElement('canvas'); c.width = 1280; c.height = 960; const x = c.getContext('2d');
    const d = (t) => { x.drawImage(i, 100 + Math.sin(t / 900) * 60, 330, 900, 675, 0, 0, 1280, 960); requestAnimationFrame(d); }; d(0); const v = document.querySelector('video'); v.srcObject = c.captureStream(30); await v.play();
  });
  await p.waitForTimeout(500); await cap('studio');
  await p.getByRole('button', { name: 'Bắt đầu chụp' }).click();
  await p.locator('.chiffre').first().waitFor(); await p.waitForTimeout(2900); await cap('seance');
  await p.locator('main[data-etape="review"]').waitFor(); await p.waitForTimeout(900); await cap('planche');
  await p.locator('main[data-etape="print"]').waitFor(); await p.waitForTimeout(2600); await cap('impression');
  await p.locator('[data-fini="true"]').waitFor(); await p.waitForTimeout(200); await cap('bac');
  await p.getByRole('button', { name: 'Một cho bạn' }).click(); await p.waitForTimeout(600); await cap('en-main');
}));
const p = await n.newPage({ viewport: { width: 1400, height: 900 } }); await p.goto('http://localhost:3217/dev/film'); await p.waitForTimeout(1500); await p.screenshot({ path: 'captures/dev-film.png', fullPage: true });
await n.close();
