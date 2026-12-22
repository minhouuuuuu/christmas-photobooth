// Décline chaque tableau en AVIF et WebP (900, 1600, 2560), avec une vignette carrée et un placeholder de 24 px.
// bg-1 à bg-4 viennent de public/paintings/. Les autres sont téléchargés au Met (Open Access, CC0) s'ils manquent, dans captures/tableaux/, hors du dépôt.
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const racine = new URL('..', import.meta.url).pathname, sortie = `${racine}public/paintings/opt/`, reserve = `${racine}captures/tableaux/`;
// identifiant : [adresse au Met, part à couper sur chaque bord (la photo du musée montre le fond noir)]
const MET = {
  'bg-5': ['ep/original/DP-33708-001', 0.036], 'bg-6': ['ep/original/DP-21959-001', 0.036], 'bg-7': ['ep/original/DP-42549-001', 0.042], 'bg-8': ['ep/original/DP-25465-001', 0.05],
  'bg-9': ['ep/original/DP346474', 0.006], 'bg-10': ['ep/original/DP346475', 0.006], 'bg-11': ['ep/original/DT1494', 0.016], 'bg-12': ['as/original/DP130155', 0.006],
};
await mkdir(sortie, { recursive: true }); await mkdir(reserve, { recursive: true });
const choix = process.argv.slice(2), ids = choix.length ? choix : ['bg-1', 'bg-2', 'bg-3', 'bg-4', ...Object.keys(MET)];
const fichierFlous = `${racine}src/lib/paintings/flous.json`, flous = JSON.parse(await readFile(fichierFlous, 'utf8'));

async function originale(id) {
  if (!MET[id]) return sharp(`${racine}public/paintings/${id}.jpg`);
  const f = `${reserve}${id}.jpg`, [adresse, bord] = MET[id];
  if (!existsSync(f)) { const r = await fetch(`https://images.metmuseum.org/CRDImages/${adresse}.jpg`); if (!r.ok) throw new Error(`${id} : ${r.status}`); await writeFile(f, Buffer.from(await r.arrayBuffer())); }
  const { width: w, height: h } = await sharp(f).metadata(), dx = Math.round(w * bord), dy = Math.round(h * bord);
  return sharp(await sharp(f).extract({ left: dx, top: dy, width: w - 2 * dx, height: h - 2 * dy }).toBuffer());
}
await Promise.all(ids.map(async (id) => {
  const base = await originale(id);
  for (const l of [900, 1600, 2560]) {
    const im = base.clone().resize({ width: l });
    await im.clone().avif({ quality: 50, effort: 3 }).toFile(`${sortie}${id}-${l}.avif`);
    await im.clone().webp({ quality: 74 }).toFile(`${sortie}${id}-${l}.webp`);
  }
  await base.clone().resize(192, 192, { fit: 'cover' }).webp({ quality: 72 }).toFile(`${sortie}${id}-mini.webp`);
  flous[id] = `data:image/webp;base64,${(await base.clone().resize({ width: 24 }).webp({ quality: 50 }).toBuffer()).toString('base64')}`;
}));
await writeFile(fichierFlous, JSON.stringify(Object.fromEntries(Object.entries(flous).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))), null, 2) + '\n');
