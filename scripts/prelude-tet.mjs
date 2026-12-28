// Les rameaux et le lampion du préchargement, tirés des dessins du site : le préchargement s'affiche avant tout script, il lui faut des images.
// À relancer si src/lib/skins/fleurs.ts ou tet.ts change. Serveur sur :3217.
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const n = await chromium.launch(), p = await n.newPage(); await p.goto('http://localhost:3217/dev/catalogue?quoi=prelude');
await p.waitForFunction(() => { const l = [...document.querySelectorAll('canvas')]; return l.length === 3 && l.every((c) => c.dataset.pret); });
for (const [nom, url] of await p.locator('canvas').evaluateAll((l) => l.map((c) => [c.dataset.nom, c.toDataURL()]))) {
  const im = sharp(Buffer.from(url.split(',')[1], 'base64')), f = `public/paintings/prelude/${nom}`;
  await im.clone().avif({ quality: 55 }).toFile(`${f}.avif`); await im.clone().webp({ quality: 82 }).toFile(`${f}.webp`);
}
await n.close();
