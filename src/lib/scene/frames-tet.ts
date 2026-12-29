// The Tết frames and ornaments. Same principle as frames.ts: one piece of data per frame, everything in print units.
import { branch, petal } from '@/lib/skins/flowers';
import { alpha, lacquer, mix, rng, createCanvas, type Ctx } from '@/lib/skins/skins';
import { lantern } from '@/lib/skins/tet';
import { setFont } from '@/lib/font';
import type { Frame, Ornament, Zone } from './frames';

const SOUND = '#B3321F', DIEU = '#A3281E', HOE = '#D9A033', DIEP = '#F4EBD6', CHAM = '#2C4460', THAN = '#2A1D17', GOLD = '#DDB062';
const put = (c: Ctx, x: number, y: number, a: number, run: () => void) => { c.save(); c.translate(x, y); c.rotate(a); run(); c.restore(); };
const rule = (c: Ctx, z: Zone, color: string, e: number, gap = 0) => { c.strokeStyle = color; c.lineWidth = e; c.lineJoin = 'miter'; for (const p of z.photos) c.strokeRect(p.x - gap - e / 2, p.y - gap - e / 2, p.w + 2 * gap + e, p.h + 2 * gap + e); };
const isLying = (z: Zone) => z.w > z.h * 1.5;
/** The whole drawing casts a single shadow: laid piece by piece, it would dirty every petal. The box is in frame units. */
function relief(c: Ctx, x: number, y: number, w: number, h: number, drawing: (c: Ctx) => void) {
  const m = c.getTransform(), e = Math.hypot(m.a, m.b), [cv, k] = createCanvas(Math.ceil(w * e), Math.ceil(h * e)); k.scale(cv.width / w, cv.height / h); k.translate(-x, -y); drawing(k);
  c.save(); c.shadowColor = 'rgba(42,20,14,.38)'; c.shadowBlur = 16 * e; c.shadowOffsetX = -3 * e; c.shadowOffsetY = 9 * e; c.drawImage(cv, x, y, w, h); c.restore();
}

/** Giấy điệp: glue and shell powder brushed on with a pine-needle broom. Short streaks that barely cross, a few flakes of mother-of-pearl. */
function giayDiep(c: Ctx, z: Zone, tint: string, seed: number, strength = 1) {
  const r = rng(seed); c.fillStyle = tint; c.fillRect(0, 0, z.w, z.h); c.lineCap = 'round';
  for (let i = 0; i < (z.w * z.h) / 4200; i++) { const x = r() * z.w, y = r() * z.h, l = 60 + r() ** 2 * 260, p = (r() - 0.5) * 0.14 * l; c.strokeStyle = r() < 0.6 ? alpha('#FFFFFF', (0.05 + r() * 0.16) * strength) : alpha('#8A5A2A', (0.015 + r() * 0.035) * strength); c.lineWidth = 1.5 + r() * 4; c.beginPath(); c.moveTo(x - l / 2, y); c.quadraticCurveTo(x, y + p, x + l / 2, y + p * 0.6); c.stroke(); }
  for (let i = 0; i < (z.w * z.h) / 5200; i++) { const x = r() * z.w, y = r() * z.h, q = 1.5 + r() * 4; c.fillStyle = r() < 0.7 ? alpha('#FFFFFF', 0.75 * strength) : alpha('#C9A46A', 0.4 * strength); c.beginPath(); c.moveTo(x - q, y); c.lineTo(x - q * 0.1, y - q * (0.4 + r() * 0.5)); c.lineTo(x + q, y + q * 0.1); c.lineTo(x + q * 0.2, y + q * 0.6); c.fill(); }
}
/** Red paper, with its fibre and, if wanted, scattered gold sequins. */
function giayDieu(c: Ctx, x: number, y: number, w: number, h: number, { tint = DIEU, seed = 5, vang = 0 }: { tint?: string; seed?: number; vang?: number } = {}) {
  const r = rng(seed); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = tint; c.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 420; i++) { const a = r() * 6.28, l = 5 + r() * 16, u = x + r() * w, v = y + r() * h; c.strokeStyle = r() < 0.5 ? alpha('#E8846A', 0.13) : alpha('#4E0F0A', 0.15); c.lineWidth = 1.3; c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u + Math.cos(a) * l, v + Math.sin(a) * l, u + Math.cos(a + 0.7) * l * 1.6, v + Math.sin(a + 0.7) * l * 1.6); c.stroke(); }
  for (let i = 0; i < ((w * h) / 2600) * vang; i++) { const u = x + r() * w, v = y + r() * h, q = 1.6 + r() ** 3 * 7; c.save(); c.translate(u, v); c.rotate(r() * 3); c.fillStyle = mix(GOLD, r() < 0.5 ? '#FBE3A8' : '#9A6A22', r() * 0.6); c.fillRect(-q, -q * 0.6, q * 2, q * (0.8 + r() * 0.6)); c.restore(); }
  c.restore();
}
/** Mai flower in line, as if hot-stamped in gold: five round, full petals. A notch at the tip would make it a cherry blossom. */
function goldFlower(c: Ctx, R: number, e: number, turn = 0) {
  c.save(); c.rotate(turn); c.strokeStyle = c.fillStyle = GOLD; c.lineWidth = e; c.lineJoin = c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-R * 0.08, -R * 0.24); c.bezierCurveTo(-R * 0.62, -R * 0.42, -R * 0.62, -R, 0, -R); c.bezierCurveTo(R * 0.62, -R, R * 0.62, -R * 0.42, R * 0.08, -R * 0.24); c.stroke(); c.rotate((2 * Math.PI) / 5); }
  const n = R > 45 ? 15 : 5; c.lineWidth = n > 5 ? e * 0.55 : e;
  for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n + Math.PI / 10, l = R * (n > 5 && i % 2 ? 0.36 : 0.48), x = Math.cos(a), y = Math.sin(a); c.beginPath(); c.moveTo(x * R * 0.14, y * R * 0.14); c.lineTo(x * l, y * l); c.stroke(); c.beginPath(); c.arc(x * l, y * l, e * 0.8, 0, 7); c.fill(); }
  c.beginPath(); c.arc(0, 0, R * 0.09, 0, 7); c.fill(); c.restore();
}

/** Cooked lá dong, leaning towards olive. The midrib goes under a tie, never under the caption. */
function laDong(c: Ctx, z: Zone) {
  const r = rng(21), l = z.w, slope = 0.72 * Math.min(l, 1500), g = c.createLinearGradient(0, 0, l, z.h * 0.3); g.addColorStop(0, '#6B7840'); g.addColorStop(0.5, '#59683A'); g.addColorStop(1, '#46552D'); c.fillStyle = g; c.fillRect(0, 0, l, z.h);
  for (let i = 0; i < (z.w * z.h) / 210000; i++) { const x = r() * l, y = r() * z.h, q = 120 + r() * 260, t = c.createRadialGradient(x, y, 0, x, y, q), light = r() < 0.5; t.addColorStop(0, light ? 'rgba(168,160,82,.26)' : 'rgba(44,56,26,.3)'); t.addColorStop(1, light ? 'rgba(168,160,82,0)' : 'rgba(44,56,26,0)'); c.fillStyle = t; c.fillRect(x - q, y - q, 2 * q, 2 * q); }      // cooking marbles the leaf
  for (let y = -slope - 20; y < z.h + 40; y += 13) { const strong = r() < 0.13, d = r() * 8; c.strokeStyle = r() < 0.5 ? alpha('#C3C588', strong ? 0.34 : 0.13) : alpha('#27331A', strong ? 0.4 : 0.2); c.lineWidth = strong ? 3.6 : 1.7; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(l * 0.3, y + slope * 0.14, l * 0.7, y + slope * 0.5, l * 1.02, y + slope + d); c.stroke(); }
}
/** A bánh chưng seen from above, `q` wide, centred on 0,0: folded leaves, ties two by two. */
function cake(c: Ctx, q: number) {
  const m = q / 2, r = rng(4), t = c.getTransform(), k = Math.hypot(t.a, t.b); c.save(); c.shadowColor = 'rgba(18,24,8,.55)'; c.shadowBlur = 14 * k; c.shadowOffsetY = 6 * k; c.beginPath(); c.roundRect(-m, -m, q, q, q * 0.055); const g = c.createLinearGradient(m, -m, -m, m); g.addColorStop(0, '#A3AC5C'); g.addColorStop(1, '#75853F'); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent'; c.clip();
  for (let i = -26; i < 26; i++) { c.strokeStyle = i % 2 ? 'rgba(54,68,28,.28)' : 'rgba(226,224,160,.3)'; c.lineWidth = q * 0.007; c.beginPath(); c.moveTo(i * q * 0.04 - m, -m); c.lineTo(i * q * 0.04 + m * 0.4 + r() * 4, m); c.stroke(); }
  c.fillStyle = 'rgba(48,60,24,.3)'; c.beginPath(); c.moveTo(-m, -m); c.lineTo(m * 0.1, -m); c.lineTo(-m * 0.06, m); c.lineTo(-m, m); c.fill(); c.strokeStyle = 'rgba(42,54,20,.7)'; c.lineWidth = q * 0.012; c.beginPath(); c.moveTo(m * 0.1, -m); c.lineTo(-m * 0.06, m); c.stroke(); c.restore();
  const e = q * 0.05; [-0.36, 0.36].forEach((k, i) => { lat(c, -m, k * m, m, k * m, e, i + 3); }); [-0.36, 0.36].forEach((k, i) => lat(c, k * m, -m, k * m, m, e, i + 5));
}
/** A lạt tie: a flat strip of split bamboo, with its shadow on the leaf. */
function lat(c: Ctx, x1: number, y1: number, x2: number, y2: number, e: number, seed: number) {
  const r = rng(seed), L = Math.hypot(x2 - x1, y2 - y1); put(c, x1, y1, Math.atan2(y2 - y1, x2 - x1), () => {
    c.fillStyle = 'rgba(20,28,12,.38)'; c.fillRect(0, -e / 2 + 4, L, e + 3); const g = c.createLinearGradient(0, -e / 2, 0, e / 2); g.addColorStop(0, '#F1E2B0'); g.addColorStop(0.55, '#DCC488'); g.addColorStop(1, '#B99A5C'); c.fillStyle = g; c.fillRect(0, -e / 2, L, e);
    c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const y = (r() - 0.5) * e * 0.8; c.strokeStyle = r() < 0.5 ? 'rgba(255,250,222,.55)' : 'rgba(120,88,36,.35)'; c.beginPath(); c.moveTo(0, y); c.lineTo(L, y + (r() - 0.5) * 3); c.stroke(); }
    for (let x = 240 + r() * 400; x < L; x += 500 + r() * 500) { c.fillStyle = 'rgba(120,88,36,.4)'; c.fillRect(x, -e / 2, 3.5, e); }      // the knots of the bamboo
  });
}

// ---------- folk print: flat colours laid under a black line, slightly off as in woodblock printing ----------
const inkShape = (c: Ctx, trace: string, background: string | null, e = 5.4) => { const p = new Path2D(trace); if (background) { c.save(); c.translate(1.6, 1.4); c.fillStyle = background; c.fill(p); c.restore(); } c.strokeStyle = THAN; c.lineWidth = e; c.lineJoin = c.lineCap = 'round'; c.stroke(p); };
/** A goat for the year of Mùi, chewing a flower stem. Box of 256 by 206, hooves at the bottom. */
function from(c: Ctx) {
  inkShape(c, 'M44 96C28 92 20 76 27 60C40 64 50 76 54 88', DIEP);
  for (const x of [84, 136]) { inkShape(c, `M${x} 136L${x + 3} 198L${x + 18} 198L${x + 21} 136`, '#E2CFA6'); inkShape(c, `M${x + 2} 185L${x + 3} 198L${x + 18} 198L${x + 19} 185Z`, CHAM); }
  inkShape(c, 'M38 106C36 78 62 68 98 71C124 73 140 66 150 42L182 60C184 88 178 106 170 124L169 199L150 199L147 150C126 158 98 158 80 151L74 199L55 199L53 146C42 138 38 122 38 106Z', DIEP);
  inkShape(c, 'M55 185L55 199L74 199L76 185Z', CHAM); inkShape(c, 'M150 185L150 199L169 199L170 185Z', CHAM);
  for (const [x, y, s] of [[66, 98, 1], [96, 92, 1], [82, 122, 1], [114, 116, 1], [140, 100, 1], [64, 132, 0.7], [110, 140, 0.7], [138, 128, 0.7]]) { c.beginPath(); c.strokeStyle = SOUND; c.lineWidth = 4; for (let t = 0; t < 5.4; t += 0.3) { const q = (1.5 + t * 1.75) * s; c.lineTo(x + Math.cos(t + x) * q, y + Math.sin(t + x) * q); } c.stroke(); }      // the wool, in curls
  inkShape(c, 'M139 63C152 78 168 84 184 82L183 94C164 96 146 88 131 72Z', SOUND); inkShape(c, 'M160 90C151 96 151 110 162 111C173 110 173 97 166 91Z', HOE, 4.4);
  inkShape(c, 'M160 26C156 2 134 -6 114 6C132 8 142 18 147 34Z', CHAM); inkShape(c, 'M172 24C174 6 160 -8 142 -8C156 0 160 10 161 24Z', CHAM);
  inkShape(c, 'M192 68C195 82 190 94 181 101C183 89 179 80 175 71Z', DIEP);
  inkShape(c, 'M146 48C143 30 158 20 175 24C192 28 207 42 215 53C220 62 212 71 201 70C187 69 176 76 164 71C152 66 148 58 146 48Z', DIEP);
  inkShape(c, 'M155 40C140 34 126 39 118 50C132 58 147 56 157 49Z', '#E58A9B'); inkShape(c, 'M172 43C177 36 187 37 192 45C185 50 177 50 172 43Z', '#FFFDF4', 4); c.fillStyle = THAN; c.beginPath(); c.arc(183, 43.5, 3.6, 0, 7); c.fill();
  c.lineWidth = 4; c.beginPath(); c.moveTo(203, 62); c.quadraticCurveTo(209, 63, 214, 60); c.moveTo(207, 51); c.lineTo(209, 53); c.stroke();
  inkShape(c, 'M206 64C218 70 226 68 234 60', null, 5); inkShape(c, 'M218 69C220 80 230 84 240 80C238 71 229 66 218 69Z', '#6F7F3C', 4.2); put(c, 238, 50, 0.3, () => flatFlower(c, 18, HOE, SOUND, 4.4));
}
function flatFlower(c: Ctx, R: number, color: string, heart: string, e: number) {
  for (let i = 0; i < 5; i++) { c.save(); c.rotate((i * 2 * Math.PI) / 5); inkShape(c, `M0 ${-R * 0.1}C${-R * 0.72} ${-R * 0.4} ${-R * 0.56} ${-R * 1.04} 0 ${-R}C${R * 0.56} ${-R * 1.04} ${R * 0.72} ${-R * 0.4} 0 ${-R * 0.1}Z`, color, e); c.restore(); }
  c.fillStyle = heart; c.beginPath(); c.arc(0, 0, R * 0.27, 0, 7); c.fill(); c.strokeStyle = THAN; c.lineWidth = e; c.stroke();
}

export const TET_FRAMES = {
  'hoa-dao': {
    name: ['Cành đào', 'Branche de pêcher', 'Peach branch'], season: 'tet', paper: (c, z) => giayDiep(c, z, DIEP, 7),
    over(c, z) {
      rule(c, z, alpha('#8A4A3A', 0.55), 3, 9);
      if (isLying(z)) relief(c, z.w - 1800, 0, 1800, 330, (k) => put(k, z.w + 40, 34, Math.PI - 0.035, () => branch(k, 'dao', 1560, { seed: 3, flowers: 9, spread: 0.3, size: 0.62, thick: 0.6 })));
      else relief(c, z.w - 330, 0, 330, 1700, (k) => put(k, z.w - 62, -50, Math.PI / 2 + 0.022, () => branch(k, 'dao', 1440, { seed: 3, flowers: 9, spread: 0.3, size: 0.66, thick: 0.62 })));
      relief(c, 0, z.h - z.bottom - 150, 520, z.bottom + 150, (k) => put(k, -30, z.h - z.bottom * 0.24, -0.5, () => branch(k, 'dao', 350, { seed: 8, flowers: 3, spread: 0.6, size: 1 })));
    },
    caption: { color: '#6A2620', x: 0.56, inset: 330 },
  },
  'hoa-mai': {
    name: ['Cành mai', 'Branche d’abricotier', 'Apricot branch'], season: 'tet',
    paper(c, z) { lacquer(c, z.w, z.h, { base: '#4A241A', seed: 14 }); const r = rng(9); for (let i = 0; i < (z.w * z.h) / 9000; i++) { c.fillStyle = alpha(GOLD, 0.12 + r() * 0.5); c.fillRect(r() * z.w, r() * z.h, 1.5 + r() * 3.5, 1.5 + r() * 3); } },
    over(c, z) {
      rule(c, z, GOLD, 4, 6);
      if (isLying(z)) relief(c, 0, z.h - z.bottom - 180, 1900, z.bottom + 180, (k) => put(k, -40, z.h - z.bottom * 0.62, -0.02, () => branch(k, 'mai', Math.min(1300, z.w * 0.3), { seed: 5, flowers: 9, spread: 0.4, size: 0.7, thick: 0.7 })));
      else relief(c, 0, z.h - 1750, 330, 1750, (k) => put(k, 40, z.h + 40, -Math.PI / 2 + 0.03, () => branch(k, 'mai', 1500, { seed: 5, flowers: 10, spread: 0.3, size: 0.62, thick: 0.6 })));
      const r = rng(31); relief(c, z.w - 300, 0, 300, z.h, (k) => { for (let i = 0; i < 7; i++) put(k, z.w - 26 - r() * 90, 70 + ((z.h - 200) * (i + r() * 0.7)) / 7, r() * 6.3, () => petal(k, 'mai', 42 + r() * 16, { seed: i + 3 })); });      // falling petals, along the opposite edge
    },
    caption: { color: '#F6DFA4', x: 0.55, inset: 300 },
  },
  'banh-chung': {
    name: ['Bánh chưng', 'Gâteau de riz', 'Rice cake'], season: 'tet', paper: (c, z) => laDong(c, z),
    over(c, z) {
      rule(c, z, '#26381C', 5); const xs = [...new Set(z.photos.map((p) => p.x))], ys = [...new Set(z.photos.map((p) => p.y))], p = z.photos[0], bottom = ys[ys.length - 1] + p.h, between = xs[1] ? xs[1] - xs[0] - p.w : ys[1] - ys[0] - p.h, e = 19; let s = 1;
      for (const x of [z.margin / 2, ...xs.slice(1).map((x) => x - between / 2), z.w - z.margin / 2]) lat(c, x, 0, x, x > z.margin && x < z.w - z.margin ? bottom + z.margin / 2 : z.h, e, s++);      // the middle ones stop before the caption
      for (const y of [z.margin / 2, ...ys.slice(1).map((y) => y - between / 2), bottom + z.margin / 2 - 8]) lat(c, 0, y, z.w, y, e, s++);
      const q = z.bottom * 0.62; put(c, z.margin + 34 + q / 2, z.h - z.bottom * 0.4, -0.09, () => cake(c, q));
    },
    caption: { color: '#F6EFCF', weight: 600, x: 0.57, y: 0.6, inset: 270 },
  },
  'li-xi': {
    name: ['Bao lì xì', 'Enveloppe rouge', 'Red envelope'], season: 'tet', paper: (c, z) => giayDieu(c, 0, 0, z.w, z.h, { tint: '#7E1D14' }),
    over(c, z) {
      // darker than giấy điều, and edged with gold: the strip stands out from it
      c.strokeStyle = GOLD; c.lineWidth = 6; c.strokeRect(16, 16, z.w - 32, z.h - 32); rule(c, z, GOLD, 4, 5); const top = z.h - z.bottom - 104, hollow = z.h - z.bottom + 34, edge = (d: number) => { const p = new Path2D(); p.moveTo(-20, top + d); p.bezierCurveTo(z.w * 0.2, top + 16 + d, z.w * 0.3, hollow + d, z.w / 2, hollow + d); p.bezierCurveTo(z.w * 0.7, hollow + d, z.w * 0.8, top + 16 + d, z.w + 20, top + d); return p; };
      const pocket = edge(0); pocket.lineTo(z.w + 20, z.h + 20); pocket.lineTo(-20, z.h + 20); pocket.closePath();
      relief(c, 0, top - 60, z.w, z.bottom + 164, (k) => { k.save(); k.clip(pocket); giayDieu(k, 0, top, z.w, z.h - top, { tint: SOUND, seed: 8 }); k.restore(); k.strokeStyle = GOLD; k.lineWidth = 7; k.stroke(edge(3)); k.lineWidth = 2.5; k.stroke(edge(20)); });      // the pocket the strip comes out of
      const q = z.bottom / 252; for (const s of [-1, 1]) { const x = s < 0 ? 0 : z.w; put(c, x - s * 104, z.h - 104 * q, s * 0.3, () => goldFlower(c, 68 * q, 4.5)); put(c, x - s * 206, z.h - 54 * q, s * 0.9, () => goldFlower(c, 32 * q, 3.6)); put(c, x - s * 48, z.h - 208 * q, s * 0.5, () => goldFlower(c, 30 * q, 3.6)); }
    },
    caption: { color: '#FBE6B4', weight: 600, y: 0.6, inset: 400 },
  },
  'dong-ho': {
    name: ['Tranh Đông Hồ', 'Estampe populaire', 'Folk print'], season: 'tet', paper: (c, z) => giayDiep(c, z, '#DDA848', 12, 0.7),
    over(c, z) {
      rule(c, z, THAN, 10); rule(c, z, THAN, 3, 16);
      const k = (z.bottom + 40) / 214; put(c, 34, z.h - 24 - 199 * k, 0, () => { c.scale(k, k); from(c); });
      put(c, z.w - 84, 86, 0.2, () => { put(c, -78, 26, -2, () => inkShape(c, 'M0 0C-24 -22 -24 -56 0 -84C24 -56 24 -22 0 0Z', '#6F7F3C', 7)); put(c, 22, 74, 3, () => inkShape(c, 'M0 0C-24 -22 -24 -56 0 -84C24 -56 24 -22 0 0Z', '#6F7F3C', 7)); flatFlower(c, 78, '#E58A9B', SOUND, 8); });
    },
    caption: { color: THAN, weight: 600, x: 0.61, inset: 360 },
  },
  'cau-doi': {
    name: ['Câu đối đỏ', 'Sentences parallèles', 'Red couplets'], season: 'tet',
    paper(c, z) { lacquer(c, z.w, z.h, { base: '#241A15', seed: 6 }); },
    over(c, z) {
      rule(c, z, alpha('#0F0A08', 0.6), 4);
      const strip = (x: number, y: number, w: number, h: number, seed: number, vang = 1) => relief(c, x - 20, y - 20, w + 40, h + 40, (k) => { giayDieu(k, x, y, w, h, { tint: '#B3301F', seed, vang }); k.strokeStyle = GOLD; k.lineWidth = 2.5; k.strokeRect(x + 4, y + 4, w - 8, h - 8); });
      const l = 62, m = (z.margin - l) / 2, top = 34, end = z.h - z.bottom + 12;
      // a wish in two halves, one letter under the other: that is how câu đối are recognised
      for (const [x, words] of [[m, ['AN', 'KHANG']], [z.w - z.margin + m, ['THỊNH', 'VƯỢNG']]] as [number, string[]][]) {
        strip(x, top, l, end - top, x + 2, 0.4); for (const y of [top, end]) { c.fillStyle = THAN; c.beginPath(); c.roundRect(x - 5, y - 9, l + 10, 18, 9); c.fill(); c.fillStyle = GOLD; c.fillRect(x - 5, y - 9, 6, 18); c.fillRect(x + l - 1, y - 9, 6, 18); }
        const letters = words.join(' ').split(''), step = Math.min(124, (end - top - 260) / letters.length), y0 = (top + end) / 2 - ((letters.length - 1) * step) / 2; setFont(c, 50, 700); c.fillStyle = '#F2CD7E'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        letters.forEach((k, i) => (k === ' ' ? put(c, x + l / 2, y0 + i * step, 0, () => goldFlower(c, 21, 3)) : c.fillText(k, x + l / 2, y0 + i * step + 18)));
        for (const y of [top + 66, end - 66]) put(c, x + l / 2, y, 0, () => goldFlower(c, 23, 3));
      }
      strip(m + 20, z.h - z.bottom + 50, z.w - 2 * m - 40, z.bottom - 84, 9, 0); for (const x of [m + 92, z.w - m - 92]) put(c, x, z.h - z.bottom / 2 + 8, 0, () => goldFlower(c, (z.bottom - 84) * 0.26, 3.6));      // no sequins: under the caption, they read as accents
    },
    caption: { color: '#FBE6B4', weight: 600, y: 0.532, inset: 190 },
  },
} satisfies Record<string, Frame>;

/** `w` and `h`: the box of the drawing. */
export const TET_ORNAMENTS = {
  'nhanh-dao': { name: ['Nhành đào', 'Rameau de pêcher', 'Peach sprig'], season: 'tet', w: 1000, h: 800, draw(c) { c.translate(50, 560); c.rotate(-0.36); branch(c, 'dao', 890, { seed: 3, flowers: 8 }); } },
  'nhanh-mai': { name: ['Nhành mai', 'Rameau d’abricotier', 'Apricot sprig'], season: 'tet', w: 1000, h: 800, draw(c) { c.translate(950, 610); c.scale(-1, 1); c.rotate(-0.38); branch(c, 'mai', 920, { seed: 5, flowers: 8 }); } },
  'day-long-den': {
    name: ['Dây lồng đèn', 'Guirlande de lampions', 'Lantern string'], season: 'tet', w: 1600, h: 420,
    draw(c) {
      const y = (x: number) => 14 + 96 * (1 - ((x - 800) / 800) ** 2); c.strokeStyle = '#4A241A'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let x = 4; x <= 1596; x += 16) c.lineTo(x, y(x)); c.stroke();
      [[170, 62, SOUND], [480, 76, '#E0A63A'], [800, 88, SOUND], [1120, 76, '#D9808F'], [1430, 62, SOUND]].forEach(([x, R, color]) => { c.save(); c.translate(x as number, y(x as number)); lantern(c, R as number, { color: color as string, lit: 0.35 }); c.restore(); });
    },
  },
} satisfies Record<string, Ornament>;
