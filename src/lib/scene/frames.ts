// A frame is a piece of data: paper, edge, photo edging, ornaments, caption. Everything is drawn in print units.
import { alpha, deckleEdge, dahlia, garland, lacquer, mix, PALETTE, paper, rng, type Ctx } from '@/lib/skins/skins';
import { inSeason, type Season } from '@/config';
import { TET_FRAMES, TET_ORNAMENTS } from './frames-tet';
import { spots, SHAPES, type ShapeId } from './formats';

export type Box = { x: number; y: number; w: number; h: number };
export type Zone = { w: number; h: number; photos: Box[]; bottom: number; margin: number; columns: number };
export type Frame = {
  name: [vi: string, fr: string, en: string]; season?: Season;
  paper: (c: Ctx, z: Zone) => void;
  edge?: (z: Zone) => Path2D;
  over?: (c: Ctx, z: Zone) => void;
  /** `y`: share of the bottom margin. `inset`: width left to the corner ornaments, in print units. */
  caption: { color: string; size?: number; weight?: number; x?: number; y?: number; inset?: number };
};

const plain = (color: string) => (c: Ctx, z: Zone) => { c.fillStyle = color; c.fillRect(0, 0, z.w, z.h); };
const edging = (c: Ctx, z: Zone, color: string, e: number, gap = 0) => { c.strokeStyle = color; c.lineWidth = e; for (const p of z.photos) c.strokeRect(p.x - gap - e / 2, p.y - gap - e / 2, p.w + 2 * gap + e, p.h + 2 * gap + e); };

/** Fir sprig, from foot to tip, with a few berries. */
export function sprig(c: Ctx, x: number, y: number, length: number, angle: number, seed = 1, berries = 3) {
  const r = rng(seed); c.save(); c.translate(x, y); c.rotate(angle); c.lineCap = 'round';
  const stem = (L: number, breadth: number, n: number) => {
    c.strokeStyle = '#4B3A28'; c.lineWidth = breadth; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.5, -L * 0.06, L, 0); c.stroke();
    for (let i = 0; i < n; i++) {
      const t = i / n, px = L * (0.04 + t * 0.96), py = -4 * L * 0.03 * t * (1 - t), s = i % 2 ? 1 : -1, l = L * 0.2 * (1 - t * 0.55) * (0.8 + r() * 0.4), a = s * (0.62 + r() * 0.35);
      c.strokeStyle = mix(PALETTE.fir, r() > 0.45 ? '#8FA36B' : '#14240F', r() * 0.55); c.lineWidth = breadth * 0.6; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); c.stroke();
    }
  };
  stem(length, length * 0.018, 110);
  for (const [t, a, k] of [[0.16, 0.6, 0.52], [0.24, -0.62, 0.5], [0.46, 0.55, 0.38], [0.54, -0.55, 0.36]]) { c.save(); c.translate(length * t, -length * 0.03 * 4 * t * (1 - t)); c.rotate(a); stem(length * k, length * 0.013, 64); c.restore(); }
  for (let i = 0; i < berries; i++) { const bx = length * (0.07 + r() * 0.16), by = (r() - 0.5) * length * 0.13, q = length * 0.026; berry(c, bx, by, q); }
  c.restore();
}
function berry(c: Ctx, x: number, y: number, q: number) { const g = c.createRadialGradient(x - q * 0.3, y - q * 0.4, 0, x, y, q); g.addColorStop(0, '#F0937C'); g.addColorStop(0.5, PALETTE.dahlia); g.addColorStop(1, '#4E120C'); c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
function flower(c: Ctx, x: number, y: number, R: number, color?: string) { c.save(); c.translate(x, y); c.shadowColor = 'rgba(38,40,29,.4)'; c.shadowBlur = R * 0.16; c.shadowOffsetY = R * 0.08; c.fillStyle = '#4E120C'; c.beginPath(); c.arc(0, 0, R * 0.8, 0, 7); c.fill(); c.shadowColor = 'transparent'; dahlia(c, R, color ? { color, dark: mix(color, '#26281D', 0.6), light: mix(color, '#FFFFFF', 0.5) } : {}); c.restore(); }

/** Line of icing: a regular wave, with its relief. */
function icing(c: Ctx, b: Box, step: number, e: number) {
  const stroke = (dx: number, dy: number, hue: string, l: number) => {
    c.strokeStyle = hue; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    const side = (x1: number, y1: number, x2: number, y2: number, nx: number, ny: number, start: boolean) => { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.round(L / step); if (start) c.moveTo(x1 + dx, y1 + dy); for (let i = 0; i < n; i++) { const m = (i + 0.5) / n, f = (i + 1) / n; c.quadraticCurveTo(x1 + (x2 - x1) * m + nx * e + dx, y1 + (y2 - y1) * m + ny * e + dy, x1 + (x2 - x1) * f + dx, y1 + (y2 - y1) * f + dy); } };
    const { x, y, w, h } = b; side(x, y, x + w, y, 0, -1, true); side(x + w, y, x + w, y + h, 1, 0, false); side(x + w, y + h, x, y + h, 0, 1, false); side(x, y + h, x, y, -1, 0, false); c.stroke();
  };
  stroke(2, 5, 'rgba(60,30,12,.45)', 13); stroke(0, 0, '#F4EFE4', 12); stroke(-1, -2, '#FFFFFF', 5);
}
function peppermint(c: Ctx, x: number, y: number, R: number) {
  c.save(); c.translate(x, y); c.shadowColor = 'rgba(50,24,10,.5)'; c.shadowBlur = 8; c.shadowOffsetY = 4; c.fillStyle = '#F7F2E8'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = PALETTE.dahlia;
  for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(R * 0.62, -R * 0.05, R * 0.98, -R * 0.12); c.arc(0, 0, R, -0.12, 0.42); c.quadraticCurveTo(R * 0.5, R * 0.34, 0, 0); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-R * 0.35, -R * 0.45, R * 0.28, R * 0.14, -0.7, 0, 7); c.fill(); c.restore();
}
function holly(c: Ctx, x: number, y: number, R: number, angle: number) {
  c.save(); c.translate(x, y); c.rotate(angle);
  for (const [a, k] of [[-0.55, 1], [0.55, 1], [0, 0.82]]) {
    c.save(); c.rotate(a); const L = R * 1.5 * k, l = R * 0.42 * k; c.beginPath(); c.moveTo(0, 0);
    const n = 4; for (let i = 0; i < n; i++) { const t = (i + 1) / n, e = Math.sin(Math.PI * Math.min(0.94, t)) * l; c.quadraticCurveTo(L * (t - 0.13), -e * 0.42, L * t, i === n - 1 ? 0 : -e - l * 0.22); }
    for (let i = n - 1; i >= 0; i--) { const t = i / n, e = Math.sin(Math.PI * t) * l; c.quadraticCurveTo(L * (t + 0.13), e * 0.42, L * t, i ? e + l * 0.22 : 0); }
    const g = c.createLinearGradient(0, -l, L, l); g.addColorStop(0, '#3F5F3A'); g.addColorStop(1, '#223A24'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(217,220,200,.55)'; c.lineWidth = R * 0.03; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.92, 0); c.stroke(); c.restore();
  }
  for (const [bx, by] of [[-0.02, -0.16], [0.16, 0.05], [-0.12, 0.12]]) berry(c, bx * R, by * R, R * 0.17); c.restore();
}

/** Wool stitches. `tint` gives the colour of the stitch (column, row). */
function knit(c: Ctx, w: number, h: number, m: number, tint: (i: number, j: number) => string) {
  const r = rng(6), hm = m * 0.82, nx = Math.ceil(w / m), ny = Math.ceil(h / hm) + 1; c.lineCap = 'round';
  c.fillStyle = mix(tint(0, 0), '#26140F', 0.55); c.fillRect(0, 0, w, h);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * m + m / 2, y = j * hm, t = mix(tint(i, j), r() > 0.5 ? '#FFFFFF' : '#26140F', r() * 0.09);
    for (const s of [-1, 1]) { c.strokeStyle = t; c.lineWidth = m * 0.4; c.beginPath(); c.moveTo(x + s * m * 0.29, y - hm * 0.36); c.lineTo(x + s * m * 0.1, y + hm * 0.42); c.stroke(); c.strokeStyle = alpha('#FFFFFF', 0.13); c.lineWidth = m * 0.09; c.beginPath(); c.moveTo(x + s * m * 0.33, y - hm * 0.3); c.lineTo(x + s * m * 0.16, y + hm * 0.3); c.stroke(); }
  }
}
const PATTERN = ['X.......', '.X.....X', '..X...X.', 'X..X.X..', '.X..X..X', 'X..X.X..', '..X...X.', '.X.....X'];

export const FRAMES = {
  ...TET_FRAMES,
  trang: { name: ['Trắng', 'Blanc', 'White'], paper: plain('#FBFBF6'), caption: { color: PALETTE.ink } },
  'vong-la-thong': {
    name: ['Vòng lá thông', 'Branches de sapin', 'Pine branches'], season: 'christmas', paper: (c, z) => paper(c, z.w, z.h, { tint: '#F7F4E8', seed: 7, age: 0.12 }),
    over(c, z) {
      edging(c, z, alpha(PALETTE.foliage, 0.75), 4, 8);
      c.save(); c.shadowColor = 'rgba(38,40,29,.35)'; c.shadowBlur = 12; c.shadowOffsetY = 6;
      sprig(c, 10, 34, 400, 0.12, 3, 4); sprig(c, 30, 8, 420, 1.42, 5, 3); sprig(c, z.w - 10, z.h - 40, 390, Math.PI - 0.02, 8, 4); sprig(c, z.w - 34, z.h - 12, 440, -1.7, 9, 3); c.restore();
      flower(c, 66, 62, 74); flower(c, 150, 118, 44, '#C4552F'); flower(c, z.w - 66, z.h - 66, 82); flower(c, z.w - 166, z.h - 104, 46, '#C4552F');
    },
    caption: { color: PALETTE.foliage, x: 0.43, y: 0.42, inset: 330 },
  },
  'day-den': {
    name: ['Dây đèn', 'Guirlande', 'Fairy lights'], season: 'christmas', paper: (c, z) => lacquer(c, z.w, z.h, { base: '#34402B', seed: 14 }),
    over(c, z) {
      edging(c, z, '#B79A5B', 5);
      const rows = [...new Set(z.photos.map((p) => p.y))];
      c.save(); rows.forEach((y, i) => { c.save(); c.translate(0, y - 18); c.scale(3.4, 3.4); garland(c, [[-6, 0], [z.w / 6.8, -2], [z.w / 3.4 + 6, 0]], { bulbs: 5, arrow: 13, seed: 3 + i }); c.restore(); }); c.restore();
    },
    caption: { color: '#FFE2A6' },
  },
  'banh-gung': {
    name: ['Bánh gừng', 'Pain d’épices', 'Gingerbread'], season: 'christmas',
    paper(c, z) { c.fillStyle = '#9A6233'; c.fillRect(0, 0, z.w, z.h); const r = rng(12); for (let i = 0; i < (z.w * z.h) / 700; i++) { c.fillStyle = r() > 0.5 ? `rgba(70,36,12,${0.05 + r() * 0.12})` : `rgba(255,214,150,${0.04 + r() * 0.08})`; c.beginPath(); c.arc(r() * z.w, r() * z.h, 1 + r() * 5, 0, 7); c.fill(); } const g = c.createLinearGradient(0, 0, z.w, 0); g.addColorStop(0, 'rgba(60,28,8,.35)'); g.addColorStop(0.08, 'rgba(60,28,8,0)'); g.addColorStop(0.92, 'rgba(60,28,8,0)'); g.addColorStop(1, 'rgba(60,28,8,.35)'); c.fillStyle = g; c.fillRect(0, 0, z.w, z.h); },
    over(c, z) {
      for (const p of z.photos) { c.strokeStyle = '#F4EFE4'; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeRect(p.x, p.y, p.w, p.h); }
      icing(c, { x: 30, y: 30, w: z.w - 60, h: z.h - 60 }, 44, 26);
      for (const [x, y] of [[72, 72], [z.w - 72, 72]]) peppermint(c, x, y, 54);
      const y = z.h - z.bottom * 0.5; peppermint(c, 116, y, 50); peppermint(c, z.w - 116, y, 50);
    },
    caption: { color: '#FFF8EA', weight: 600, inset: 330 },
  },
  'len-dan': {
    name: ['Len đan', 'Tricot', 'Knitwear'], season: 'christmas',
    paper(c, z) {
      const m = 30, hm = m * 0.82, bottom = Math.floor((z.h - z.bottom) / hm) + 1, end = Math.floor(z.h / hm), rows = z.bottom < 220 ? 1 : 2;      // narrow bottom margin: a single light row, the caption stays on the red
      knit(c, z.w, z.h, m, (i, j) => { if (j >= bottom && j < bottom + rows) return '#E9E5D6'; if (j >= end - rows && j < end) return '#E9E5D6'; const side = i < 2 || i >= Math.ceil(z.w / m) - 2; return side && PATTERN[j % 8][i < 2 ? i : 7 - (Math.ceil(z.w / m) - 1 - i)] === 'X' ? '#E9E5D6' : '#8E2C22'; });
    },
    over(c, z) { edging(c, z, '#E9E5D6', 10); },
    caption: { color: '#FBF7EA', weight: 600 },
  },
  'dem-tuyet': {
    name: ['Đêm tuyết', 'Nuit de neige', 'Snowy night'], season: 'christmas',
    paper(c, z) { const g = c.createLinearGradient(0, 0, 0, z.h); g.addColorStop(0, '#1E3344'); g.addColorStop(1, '#3E6079'); c.fillStyle = g; c.fillRect(0, 0, z.w, z.h); },
    over(c, z) {
      const r = rng(23);
      z.photos.forEach((p) => {              // snowdrift laid at the bottom of each photo
        for (const [d, hue] of [[0, 'rgba(180,199,212,.95)'], [16, '#F3F5EC']] as const) { c.save(); c.beginPath(); c.rect(p.x - 14, p.y, p.w + 28, p.h + 14); c.clip(); c.fillStyle = hue; c.beginPath(); c.moveTo(p.x - 14, p.y + p.h + 14); let x = p.x - 14; c.lineTo(x, p.y + p.h - 44 + d); while (x < p.x + p.w + 14) { const l = 130 + r() * 190, a = 22 + r() * 56; c.quadraticCurveTo(x + l / 2, p.y + p.h - 30 - a + d, Math.min(p.x + p.w + 14, x + l), p.y + p.h - 34 + d + r() * 14); x += l; } c.lineTo(p.x + p.w + 14, p.y + p.h + 14); c.fill(); c.restore(); }
      });
      for (let i = 0; i < (z.w * z.h) / 15000; i++) { const x = r() * z.w, y = r() * z.h, R = 2 + r() ** 3 * 12; const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; const p = z.photos.find((q) => x > q.x + q.w * 0.16 && x < q.x + q.w * 0.84 && y > q.y + q.h * 0.08 && y < q.y + q.h * 0.8); if (!p) { c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); } }
    },
    caption: { color: '#F3F5EC' },
  },
  'thiep-cu': {
    name: ['Thiệp Noel cũ', 'Carte ancienne', 'Vintage card'], season: 'christmas', edge: (z) => deckleEdge(z.w, z.h, { step: 40, hollow: 8 }),
    paper: (c, z) => paper(c, z.w, z.h, { tint: '#EFE3C4', seed: 31, age: 0.5 }),
    over(c, z) {
      c.strokeStyle = PALETTE.dahlia; c.lineWidth = 7; c.strokeRect(34, 34, z.w - 68, z.h - 68); c.strokeStyle = '#3F5F3A'; c.lineWidth = 3; c.strokeRect(47, 47, z.w - 94, z.h - 94); edging(c, z, '#6B4A32', 3);
      holly(c, 66, 66, 96, 0.78); holly(c, z.w - 66, 66, 96, Math.PI - 0.78); holly(c, 74, z.h - 74, 88, -0.6); holly(c, z.w - 74, z.h - 74, 88, Math.PI + 0.6);
    },
    caption: { color: '#5A2418', y: 0.46, inset: 330 },
  },
} satisfies Record<string, Frame>;
export type FrameId = keyof typeof FRAMES;
export const FRAME_IDS = Object.keys(FRAMES) as FrameId[];
/** The ones on offer: the season first, white last. */
export const SHOWN_FRAMES: FrameId[] = [...FRAME_IDS.filter((id) => id !== 'trang' && inSeason(FRAMES[id])), 'trang'];
export const frame = (id: FrameId): Frame => FRAMES[id];
export function zoneOf(format: ShapeId): Zone { const f = SHAPES[format]; return { w: f.w, h: f.h, photos: spots(format), bottom: f.bottom, margin: f.margin, columns: f.columns }; }

/** The stickers in several colours. */
export type Ornament = { season?: Season; name: [vi: string, fr: string, en: string]; w: number; h: number; draw: (c: Ctx) => void };
export const ORNAMENTS: Record<string, Ornament> = {
  ...TET_ORNAMENTS,
  'day-den': { season: 'christmas', name: ['Dây đèn', 'Guirlande lumineuse', 'String lights'], w: 1600, h: 270, draw: (c) => { c.scale(4, 4); garland(c, [[0, 4], [133, 6], [266, 6], [400, 4]], { bulbs: 5, arrow: 15, seed: 8 }); } },
};
export const SHOWN_ORNAMENTS = Object.keys(ORNAMENTS).filter((id) => inSeason(ORNAMENTS[id]));
