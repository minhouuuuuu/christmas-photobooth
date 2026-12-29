// Produces every painting in AVIF and WebP (900, 1600, 2560), with a square thumbnail and a 24 px placeholder.
// bg-1 to bg-4 come from public/paintings/. The others are downloaded if missing, into screenshots/paintings/, outside the repository: from the Met (Open Access, CC0) or the National Gallery of Art (CC0).
// Before adding one: at the Met, isPublicDomain must be true on the record (collectionapi.metmuseum.org), at the NGA openaccess must be 1 (published_images.csv in their opendata repository). A painter long dead is not enough.
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('..', import.meta.url).pathname, output = `${root}public/paintings/opt/`, cacheDir = `${root}screenshots/paintings/`;
const MET = (f) => `https://images.metmuseum.org/CRDImages/${f}.jpg`, NGA = (id) => `https://api.nga.gov/iiif/${id}/full/4000,/0/default.jpg`;
// id: [address, share to cut off each edge (the museum's photo shows the black background or the bare paper)]
const SOURCES = {
  'bg-5': [MET('ep/original/DP-33708-001'), 0.036], 'bg-6': [MET('ep/original/DP-21959-001'), 0.036], 'bg-7': [MET('ep/original/DP-42549-001'), 0.042], 'bg-8': [MET('ep/original/DP-25465-001'), 0.05],
  'bg-9': [MET('ep/original/DP346474'), 0.006], 'bg-10': [MET('ep/original/DP346475'), 0.006], 'bg-11': [MET('ep/original/DT1494'), 0.016], 'bg-12': [MET('as/original/DP130155'), 0.006],
  'bg-13': [MET('ad/original/DT232799'), 0.03], 'bg-14': [NGA('73f10a5d-7d60-4d8f-916e-1ad76ef25421'), 0.008], 'bg-15': [MET('ep/original/DP-14936-045'), 0.042],
};
await mkdir(output, { recursive: true }); await mkdir(cacheDir, { recursive: true });
const choice = process.argv.slice(2), ids = choice.length ? choice : ['bg-1', 'bg-2', 'bg-3', 'bg-4', ...Object.keys(SOURCES)];
const blursFile = `${root}src/lib/paintings/blurs.json`, blurs = JSON.parse(await readFile(blursFile, 'utf8'));

async function original(id) {
  if (!SOURCES[id]) return sharp(`${root}public/paintings/${id}.jpg`);
  const f = `${cacheDir}${id}.jpg`, [address, edge] = SOURCES[id];
  if (!existsSync(f)) { const r = await fetch(address); if (!r.ok) throw new Error(`${id} : ${r.status}`); await writeFile(f, Buffer.from(await r.arrayBuffer())); }
  const { width: w, height: h } = await sharp(f).metadata(), dx = Math.round(w * edge), dy = Math.round(h * edge);
  return sharp(await sharp(f).extract({ left: dx, top: dy, width: w - 2 * dx, height: h - 2 * dy }).toBuffer());
}
await Promise.all(ids.map(async (id) => {
  const base = await original(id);
  for (const l of [900, 1600, 2560]) {
    const im = base.clone().resize({ width: l });
    await im.clone().avif({ quality: 50, effort: 3 }).toFile(`${output}${id}-${l}.avif`);
    await im.clone().webp({ quality: 74 }).toFile(`${output}${id}-${l}.webp`);
  }
  await base.clone().resize(192, 192, { fit: 'cover' }).webp({ quality: 72 }).toFile(`${output}${id}-mini.webp`);
  blurs[id] = `data:image/webp;base64,${(await base.clone().resize({ width: 24 }).webp({ quality: 50 }).toBuffer()).toString('base64')}`;
}));
await writeFile(blursFile, JSON.stringify(Object.fromEntries(Object.entries(blurs).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))), null, 2) + '\n');
