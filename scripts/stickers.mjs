// Découpe les stickers dans les tableaux d'origine : public/stickers/<id>.webp, transparents, bord blanc compris.
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const l = JSON.parse(await readFile('src/lib/paintings/decoupes.json', 'utf8')); await mkdir('public/stickers', { recursive: true });
const tailles = {};
await Promise.all(l.map(async ({ id, tableau, contour }) => {
  const f = `public/paintings/${tableau}.jpg`, { width: W, height: H } = await sharp(f).metadata();
  const p = contour.map(([x, y]) => [x * W, y * H]), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), w = Math.ceil(Math.max(...xs)) - x0, h = Math.ceil(Math.max(...ys)) - y0;
  const taille = Math.min(820, Math.round(Math.max(w, h) * 2.5)), e = taille / Math.max(w, h), bord = taille * 0.028, m = Math.ceil(bord) + 2;
  const cw = Math.round(w * e), ch = Math.round(h * e), q = p.map(([x, y]) => [(x - x0) * e + m, (y - y0) * e + m]), n = q.length, t = 0.16;
  // même courbe de Catmull-Rom que contourLisse()
  let d = `M${q[0]}`; for (let i = 0; i < n; i++) { const a = q[(i - 1 + n) % n], b = q[i], c = q[(i + 1) % n], s = q[(i + 2) % n]; d += `C${b[0] + (c[0] - a[0]) * t} ${b[1] + (c[1] - a[1]) * t} ${c[0] - (s[0] - b[0]) * t} ${c[1] - (s[1] - b[1]) * t} ${c[0]} ${c[1]}`; }
  const TW = cw + 2 * m, TH = ch + 2 * m, svg = (x) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}"><path d="${d}Z" ${x}/></svg>`);
  const im = await sharp(f).extract({ left: x0, top: y0, width: Math.min(w, W - x0), height: Math.min(h, H - y0) }).resize(cw, ch, { fit: 'fill', kernel: 'lanczos3' }).extend({ top: m, bottom: m, left: m, right: m, background: '#FBFBF6' }).ensureAlpha().png().toBuffer();
  const peint = await sharp(im).composite([{ input: svg('fill="#000"'), blend: 'dest-in' }]).png().toBuffer();
  await sharp(svg(`fill="#FBFBF6" stroke="#FBFBF6" stroke-width="${2 * bord}" stroke-linejoin="round"`)).composite([{ input: peint }]).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/stickers/${id}.webp`);
  tailles[id] = [TW, TH];
}));
await writeFile('src/lib/scene/stickers.json', JSON.stringify(Object.fromEntries(l.map(({ id }) => [id, tailles[id]]))) + '\n');
