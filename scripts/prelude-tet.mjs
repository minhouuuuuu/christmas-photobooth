// The preloader's sprigs and lantern, taken from the site's own drawings: the preloader shows before any script, so it needs images.
// Run again if src/lib/skins/flowers.ts or tet.ts changes. Server on :3217.
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const n = await chromium.launch(), p = await n.newPage(); await p.goto('http://localhost:3217/dev/catalogue?what=prelude');
await p.waitForFunction(() => { const l = [...document.querySelectorAll('canvas')]; return l.length === 3 && l.every((c) => c.dataset.ready); });
for (const [name, url] of await p.locator('canvas').evaluateAll((l) => l.map((c) => [c.dataset.name, c.toDataURL()]))) {
  const im = sharp(Buffer.from(url.split(',')[1], 'base64')), f = `public/paintings/prelude/${name}`;
  await im.clone().avif({ quality: 55 }).toFile(`${f}.avif`); await im.clone().webp({ quality: 82 }).toFile(`${f}.webp`);
}
await n.close();
