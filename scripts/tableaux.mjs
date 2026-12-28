// Décline chaque tableau en AVIF et WebP (900, 1600, 2560), avec une vignette carrée et un placeholder de 24 px.
// bg-1 à bg-4 viennent de public/paintings/. Les autres sont téléchargés s'ils manquent, dans captures/tableaux/, hors du dépôt : au Met (Open Access, CC0) ou à la National Gallery of Art (CC0).
// Avant d'en ajouter un : au Met, isPublicDomain doit être vrai sur la fiche (collectionapi.metmuseum.org), à la NGA openaccess doit valoir 1 (published_images.csv de leur dépôt opendata). Un peintre mort depuis longtemps ne suffit pas.
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const racine = new URL('..', import.meta.url).pathname, sortie = `${racine}public/paintings/opt/`, reserve = `${racine}captures/tableaux/`;
const MET = (f) => `https://images.metmuseum.org/CRDImages/${f}.jpg`, NGA = (id) => `https://api.nga.gov/iiif/${id}/full/4000,/0/default.jpg`;
// identifiant : [adresse, part à couper sur chaque bord (la photo du musée montre le fond noir ou le papier nu)]
const SOURCES = {
  'bg-5': [MET('ep/original/DP-33708-001'), 0.036], 'bg-6': [MET('ep/original/DP-21959-001'), 0.036], 'bg-7': [MET('ep/original/DP-42549-001'), 0.042], 'bg-8': [MET('ep/original/DP-25465-001'), 0.05],
  'bg-9': [MET('ep/original/DP346474'), 0.006], 'bg-10': [MET('ep/original/DP346475'), 0.006], 'bg-11': [MET('ep/original/DT1494'), 0.016], 'bg-12': [MET('as/original/DP130155'), 0.006],
  'bg-13': [MET('ad/original/DT232799'), 0.03], 'bg-14': [NGA('73f10a5d-7d60-4d8f-916e-1ad76ef25421'), 0.008], 'bg-15': [MET('ep/original/DP-14936-045'), 0.042],
};
await mkdir(sortie, { recursive: true }); await mkdir(reserve, { recursive: true });
const choix = process.argv.slice(2), ids = choix.length ? choix : ['bg-1', 'bg-2', 'bg-3', 'bg-4', ...Object.keys(SOURCES)];
const fichierFlous = `${racine}src/lib/paintings/flous.json`, flous = JSON.parse(await readFile(fichierFlous, 'utf8'));

async function originale(id) {
  if (!SOURCES[id]) return sharp(`${racine}public/paintings/${id}.jpg`);
  const f = `${reserve}${id}.jpg`, [adresse, bord] = SOURCES[id];
  if (!existsSync(f)) { const r = await fetch(adresse); if (!r.ok) throw new Error(`${id} : ${r.status}`); await writeFile(f, Buffer.from(await r.arrayBuffer())); }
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
