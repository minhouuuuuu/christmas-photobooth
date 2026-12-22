// Découpe les personnages du préchargement dans des tableaux de la Renaissance (National Gallery of Art, CC0). Sur Mac seulement : le détourage vient de Vision.
// Les détails téléchargés et les détourages restent dans captures/renaissance/, hors du dépôt. usage : node scripts/decoupes.mjs
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';

const racine = new URL('..', import.meta.url).pathname, reserve = `${racine}captures/renaissance/`, sortie = `${racine}public/paintings/prelude/`;
const REINE = 'ffb111b5-5cc1-41f8-918f-c8a973709d0c', NGA = 'https://api.nga.gov/iiif/';
// `detail` : la partie du tableau, en pour cent. `garde` : le contour du personnage, en millièmes, quand des voisins le touchent. `retire` : ce qui dépasse.
const PIECES = {
  vielle: { uuid: REINE, detail: '78,0,22,31', h: 940, retire: [[0, 0, 200, 33, 110, 47, 55, 58, 40, 75, 42, 92, 65, 105, 82, 142, 0, 187], [200, 33, 216, 38, 236, 50, 246, 78, 300, 59, 370, 33, 400, 32, 420, 50, 440, 0, 0, 0], [0, 216, 100, 216, 125, 222, 140, 222, 155, 245, 175, 262, 150, 285, 133, 299, 120, 306, 95, 341, 66, 391, 80, 435, 180, 437, 200, 463, 186, 520, 150, 610, 118, 690, 120, 735, 206, 822, 250, 851, 300, 872, 345, 886, 367, 896, 330, 912, 300, 930, 0, 1000]] },
  luth: { uuid: REINE, detail: '78,41,22,36', h: 940, garde: [395, 139, 470, 106, 505, 93, 540, 85, 585, 82, 625, 83, 670, 100, 698, 116, 676, 84, 661, 57, 692, 33, 738, 0, 884, 0, 890, 28, 915, 46, 918, 78, 932, 101, 938, 138, 938, 183, 930, 229, 915, 252, 896, 280, 930, 299, 968, 319, 1000, 385, 975, 456, 884, 451, 876, 477, 880, 568, 876, 660, 862, 697, 847, 733, 826, 779, 806, 807, 801, 822, 822, 873, 780, 903, 700, 948, 640, 972, 560, 990, 540, 1000, 490, 1000, 478, 970, 430, 974, 375, 971, 335, 957, 290, 941, 240, 929, 212, 912, 168, 885, 137, 845, 122, 815, 102, 796, 118, 770, 137, 745, 157, 722, 180, 702, 218, 680, 252, 667, 290, 666, 347, 665, 356, 642, 374, 588, 416, 543, 434, 519, 490, 496, 498, 458, 508, 412, 470, 402, 400, 406, 330, 412, 294, 401, 272, 371, 264, 353, 286, 323, 328, 311, 368, 304, 398, 286, 427, 258, 462, 242, 484, 232, 455, 225, 442, 216, 440, 204, 414, 186, 395, 170, 388, 151], tampon: [430, 458, 140, 42, 0, 44] },
  flute: { uuid: REINE, detail: '0,0,16,30', h: 760, garde: [322, 42, 275, 3, 230, 0, 200, 12, 165, 45, 130, 80, 104, 112, 125, 146, 170, 156, 230, 150, 262, 160, 200, 165, 100, 200, 60, 330, 100, 430, 150, 505, 200, 600, 100, 760, 200, 840, 300, 852, 380, 852, 404, 862, 411, 836, 470, 832, 540, 828, 600, 824, 646, 815, 677, 800, 694, 766, 738, 736, 780, 708, 818, 684, 814, 640, 806, 570, 772, 500, 748, 380, 742, 300, 700, 200, 645, 120, 600, 30, 420, 0] },
  toque: { uuid: 'fb441731-b7ea-4972-a1f4-51184adaddc9', detail: '0,3,100,75', h: 330 },
  eleonore: { uuid: '36cf52bf-6879-447f-b331-60f937d96053', detail: '9,5,82,63', h: 330 },
  voile: { uuid: '513e34ae-b923-4aed-a85d-453d1a3b4fa3', detail: '0,0,100,74', h: 330 },
  bindo: { uuid: 'b567bff1-506c-4c08-9689-c801fc55a35e', detail: '0,5,100,74', h: 330 },
};
await mkdir(reserve, { recursive: true }); await mkdir(sortie, { recursive: true });
const outil = `${reserve}detoure`; if (!existsSync(outil)) execFileSync('swiftc', ['-O', ...(process.env.SDK ? ['-sdk', process.env.SDK] : []), '-module-cache-path', `${reserve}modules`, `${racine}scripts/detoure.swift`, '-o', outil], { stdio: 'inherit' });
const trace = (l, w, h, fond) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1000 1000" preserveAspectRatio="none">${fond ? '<rect width="1000" height="1000"/>' : ''}${l.map((p) => `<polygon points="${p.join(' ')}" fill="${fond ? '#fff' : '#000'}" stroke-linejoin="round"/>`).join('')}</svg>`);

for (const [nom, { uuid, detail, h: haut, garde, retire, tampon }] of Object.entries(PIECES)) {
  const jpg = `${reserve}${nom}.jpg`, png = `${reserve}${nom}.png`;
  if (!existsSync(jpg)) { const r = await fetch(`${NGA}${uuid}/pct:${detail}/!1800,1800/0/default.jpg`, { headers: { 'User-Agent': 'curl/8' } }); if (!r.ok) throw new Error(`${nom} : ${r.status}`); await writeFile(jpg, Buffer.from(await r.arrayBuffer())); }
  if (!existsSync(png)) execFileSync(outil, [jpg, png], { stdio: 'inherit' });
  const { width: w, height: h } = await sharp(png).metadata(), k = (v, t) => Math.round((v * t) / 1000), couches = [];
  if (tampon) {         // une plume du voisin barre la robe : le même tissu, pris plus bas, la recouvre
    const [x, y, l, b, dx, dy] = tampon, L = k(l, w), B = k(b, h), masque = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${B}"><defs><filter id="f"><feGaussianBlur stdDeviation="${B * 0.1}"/></filter></defs><rect x="${B * 0.2}" y="${B * 0.2}" width="${L - B * 0.4}" height="${B * 0.6}" rx="${B * 0.2}" filter="url(#f)"/></svg>`);
    couches.push({ input: await sharp(await sharp(png).extract({ left: k(x + dx, w), top: k(y + dy, h), width: L, height: B }).png().toBuffer()).composite([{ input: masque, blend: 'dest-in' }]).png().toBuffer(), left: k(x, w), top: k(y, h) });
  }
  if (garde) couches.push({ input: await sharp(trace([garde], w, h)).blur(1.2).png().toBuffer(), blend: 'dest-in' });
  if (retire) couches.push({ input: await sharp(trace(retire, w, h)).blur(1.2).png().toBuffer(), blend: 'dest-out' });
  const net = await sharp(await sharp(png).ensureAlpha().composite(couches).png().toBuffer()).trim({ threshold: 1 }).resize({ height: haut }).png().toBuffer(), m = await sharp(net).metadata();
  const a = await sharp(net).avif({ quality: 52, effort: 6 }).toFile(`${sortie}${nom}.avif`), b = await sharp(net).webp({ quality: 76, alphaQuality: 88 }).toFile(`${sortie}${nom}.webp`);
  console.log(nom, `${m.width}x${m.height}`, `avif ${Math.round(a.size / 1024)} Ko`, `webp ${Math.round(b.size / 1024)} Ko`);
}
