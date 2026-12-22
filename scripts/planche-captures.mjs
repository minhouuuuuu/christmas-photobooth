// Assemble des captures côte à côte : node scripts/planche-captures.mjs sortie.png hauteur a.png b.png …
import sharp from 'sharp';
const [sortie, h, ...f] = process.argv.slice(2), l = await Promise.all(f.map((x) => sharp(x).resize({ height: +h }).toBuffer({ resolveWithObject: true })));
let x = 0; const composite = l.map(({ data, info }) => { const c = { input: data, left: x, top: 0 }; x += info.width + 8; return c; });
await sharp({ create: { width: x, height: +h, channels: 3, background: '#fff' } }).composite(composite).png().toFile(sortie);
