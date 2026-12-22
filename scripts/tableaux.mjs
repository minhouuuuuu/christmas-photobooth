// Décline chaque tableau en AVIF et WebP (900, 1600, 2560) et écrit un placeholder de 24 px.
// L'original reste en place : il sert à découper les stickers.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const source = new URL('../public/paintings/', import.meta.url).pathname;
const sortie = source + 'opt/';
await mkdir(sortie, { recursive: true });
const flous = {};
await Promise.all(['bg-1', 'bg-2', 'bg-3', 'bg-4'].map(async (id) => {
  const base = sharp(`${source}${id}.jpg`);
  for (const l of [900, 1600, 2560]) {
    const im = base.clone().resize({ width: l });
    await im.clone().avif({ quality: 50, effort: 3 }).toFile(`${sortie}${id}-${l}.avif`);
    await im.clone().webp({ quality: 74 }).toFile(`${sortie}${id}-${l}.webp`);
  }
  const p = await base.clone().resize({ width: 24 }).webp({ quality: 50 }).toBuffer();
  flous[id] = `data:image/webp;base64,${p.toString('base64')}`;
}));
const trie = Object.fromEntries(Object.entries(flous).sort());
await writeFile(new URL('../src/lib/paintings/flous.json', import.meta.url), JSON.stringify(trie, null, 2) + '\n');
