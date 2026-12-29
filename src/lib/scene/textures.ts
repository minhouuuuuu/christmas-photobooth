// Texture backgrounds, drawn once at half size then enlarged: the same grain on screen and in the export.
import { inSeason, SEASON, type Season } from '@/config';
import { alpha, lacquer, paper, curtain, rng, weave, type Ctx } from '@/lib/skins/skins';

/** `inSteps`: the same drawing in slices, for what is computed point by point. */
type Texture = { season?: Season; name: [vi: string, fr: string, en: string]; light: boolean; draw: (c: Ctx, w: number, h: number) => void; inSteps?: (c: Ctx, w: number, h: number) => Generator<void, void> };
const velvet = (color: string, seed = 5) => { const o = { folds: 4.2, seed, res: 1, color }; return { draw: (c: Ctx, w: number, h: number) => curtain(c, w, h + 14, o), inSteps: (c: Ctx, w: number, h: number) => weave(c, w, h + 14, o) }; };
const gradient = (stops: [number, string][], dx = 0.35) => (c: Ctx, w: number, h: number) => {
  const g = c.createLinearGradient(w * dx, 0, w * (1 - dx), h); for (const [t, k] of stops) g.addColorStop(t, k); c.fillStyle = g; c.fillRect(0, 0, w, h);
  addGrain(c, w, h, 15);
};
/** A light grain: without it, a gradient shows steps once compressed by the networks. */
function addGrain(c: Ctx, w: number, h: number, strength: number) {
  const r = rng(9), t = document.createElement('canvas'); t.width = t.height = 128; const x = t.getContext('2d')!, d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = r() * 255; d.data[i + 3] = strength; } x.putImageData(d, 0, 0); c.fillStyle = c.createPattern(t, 'repeat')!; c.fillRect(0, 0, w, h);
}
/** Out-of-focus Christmas lights, on a night of fir trees. */
const lights = (c: Ctx, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16261F'); g.addColorStop(1, '#0E1814'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rng(21);
  for (let i = 0; i < 90; i++) { const R = w * (0.012 + r() * r() * 0.075), x = r() * w, y = r() * h, [a, b, k] = [[255, 205, 120], [255, 170, 92], [238, 92, 74], [255, 232, 190]][Math.floor(r() * 4)], o = 0.1 + r() * 0.3, f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, `rgba(${a},${b},${k},${o * 0.7})`); f.addColorStop(0.82, `rgba(${a},${b},${k},${o})`); f.addColorStop(1, `rgba(${a},${b},${k},0)`); c.fillStyle = f; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); }
};

// ---------- Tết ----------
type RGB = [number, number, number];
/** The grain is designed for 540 points of width. The file has two or three times more: same drawing, finer. As a thumbnail, the scale is kept and a corner of the texture is seen. */
const unit = (w: number) => Math.max(1, w / 540);
/** Smooth noise, from 0 to 1: the clouds of the paper pulp and the layers of lacquer. */
const noise = (seed: number) => {
  const r = rng(seed), t = Float32Array.from({ length: 4096 }, r);
  return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (m: number, n: number) => t[((n & 63) << 6) | (m & 63)], h = q(i, j), l = q(i, j + 1); return (h + (q(i + 1, j) - h) * a) * (1 - b) + (l + (q(i + 1, j + 1) - l) * a) * b; };
};
/** Painted point by point on a separate canvas: `putImageData` ignores the context's scale and opacity. */
function* perPoint(c: Ctx, w: number, h: number, run: (x: number, y: number, s: RGB) => void): Generator<void, void> {
  const u = unit(w), W = Math.ceil(w), H = Math.ceil(h), t = document.createElement('canvas'); t.width = W; t.height = H; const g = t.getContext('2d')!, im = g.createImageData(W, H), d = im.data, s: RGB = [0, 0, 0];
  for (let y = 0, i = 0; y < H; y++) { for (let x = 0; x < W; x++, i += 4) { run(x / u, y / u, s); d[i] = s[0]; d[i + 1] = s[1]; d[i + 2] = s[2]; d[i + 3] = 255; } if (y % 60 === 59) yield; }
  g.putImageData(im, 0, 0); c.drawImage(t, 0, 0, W, H);
}
/** In one go for a thumbnail, in slices for the editor: a phone takes several frames to paint it all. */
const slices = (paint: (c: Ctx, w: number, h: number) => Generator<void, void>) => ({ draw: (c: Ctx, w: number, h: number) => { const step = paint(c, w, h); while (!step.next().done); }, inSteps: paint });
/** Long, supple fibres of dó paper. */
function fibers(c: Ctx, w: number, h: number, r: () => number, n: number, colors: string[], length: number, strength: number) {
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = length * (0.35 + r()), a = r() * 6.3, b = a + (r() - 0.5) * 1.7, k = a + (r() - 0.5) * 2.4; c.strokeStyle = alpha(colors[Math.floor(r() * colors.length)], strength * (0.35 + r() * 0.65)); c.lineWidth = 0.45 + r() * r() * 0.8; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + Math.cos(a) * l * 0.35, y + Math.sin(a) * l * 0.35, x + Math.cos(k) * l * 0.7, y + Math.sin(k) * l * 0.7, x + Math.cos(b) * l, y + Math.sin(b) * l); c.stroke(); }
}
/** A flake of gold leaf or mother-of-pearl: a small torn polygon. */
function flake(c: Ctx, x: number, y: number, R: number, r: () => number) { const n = 5 + Math.floor(r() * 3), a0 = r() * 6.3, e = 0.55 + r() * 0.45; c.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283, q = R * (0.55 + r() * 0.55); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * e); } c.closePath(); c.fill(); }
/** Slightly darker edges: the eye stays on the strips. */
function edges(c: Ctx, w: number, h: number, color: string, strength: number) { const g = c.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.45, Math.hypot(w, h) * 0.6); g.addColorStop(0, alpha(color, 0)); g.addColorStop(1, alpha(color, strength)); c.fillStyle = g; c.fillRect(0, 0, w, h); }

/** Giấy hồng điều: dyed dó paper, uneven pulp, fibres, and matt gold laid at random. */
function* hongDieu(c: Ctx, W: number, H: number): Generator<void, void> {
  const e = unit(W), w = W / e, h = H / e;
  const N = noise(11), g = rng(12);
  yield* perPoint(c, W, H, (x, y, s) => { const n = N(x / 92, y / 92) * 0.55 + N(x / 31 + 9, y / 31) * 0.3 + N(x / 9, y / 9 + 5) * 0.15 - 0.5, laid = Math.sin(y * 1.9) * 0.9, v = n * 34 + laid + (g() - 0.5) * 9; s[0] = 165 + v; s[1] = 41 + v * 0.62; s[2] = 31 + v * 0.5; });
  const r = rng(5); c.save(); c.scale(e, e); fibers(c, w, h, r, (w * h) / 330, ['#D9705A', '#E08A6C', '#5E130D'], 26, 0.3); fibers(c, w, h, r, (w * h) / 5200, ['#EBA98A'], 52, 0.42);
  // one cell in three carries gold: it stays rare and never piles up
  const p = 46; for (let j = 0; j * p < h; j++) for (let i = 0; i * p < w; i++) { const x = (i + r()) * p, y = (j + r()) * p, t = r(), R = 1.1 + r() ** 2.4 * 5.2, k = r(); if (t > 0.3) continue; c.fillStyle = alpha(k > 0.5 ? '#D9A64A' : '#C18D3A', 0.55 + k * 0.3); flake(c, x, y, R, r); if (R > 2) { c.fillStyle = alpha('#F0CE84', 0.35); flake(c, x - R * 0.2, y - R * 0.25, R * 0.45, r); } }
  edges(c, w, h, '#4A0F0A', 0.42); c.restore();
}

/** Giấy điệp: ground mother-of-pearl brushed on with a needle broom, which leaves its streaks. */
function* diep(c: Ctx, W: number, H: number): Generator<void, void> {
  const e = unit(W), w = W / e, h = H / e;
  const N = noise(21), g = rng(22);
  yield* perPoint(c, W, H, (x, y, s) => { const o = y + 26 * N(x / 170, y / 240) + 5 * N(x / 45 + 3, y / 90), n = (N(x / 105, o / 2.3) - 0.5) * 7 + (N(x / 60 + 7, o / 6) - 0.5) * 7 + (N((x + y) / 130, (y - x) / 130 + 20) - 0.5) * 12 + (g() - 0.5) * 7; s[0] = 243 + n; s[1] = 233 + n; s[2] = 213 + n * 1.15; });
  const r = rng(23); c.save(); c.scale(e, e); fibers(c, w, h, r, (w * h) / 1500, ['#B79A6A', '#FFFFFF', '#CDB58A'], 24, 0.4);
  for (let i = 0; i < (w * h) / 420; i++) { c.fillStyle = r() > 0.35 ? alpha('#FFFFFF', 0.45 + r() * 0.55) : alpha(r() > 0.5 ? '#E3C3BE' : '#BFD0CD', 0.6); flake(c, r() * w, r() * h, 0.5 + r() ** 3 * 1.7, r); }
  edges(c, w, h, '#B08A54', 0.26); c.restore();
}

/** Sơn mài cánh gián: brown lacquer sanded down to the red and golden layers, eggshell inlaid in two corners. */
function* canhGian(c: Ctx, W: number, H: number): Generator<void, void> {
  const e0 = unit(W), w = W / e0, h = H / e0;
  const N = noise(31), g = rng(32), r = rng(33), T = 8.6, L = Math.ceil(w / T) + 3, pts = Array.from({ length: L * (Math.ceil(h / T) + 3) }, () => [r() * 0.92, r() * 0.92, r()] as const);
  yield* perPoint(c, W, H, (x, y, s) => {
    // noise turned then twisted: straight, it would show its grid
    const p1 = N((x + y) / 90, (y - x) / 90 + 30) * 1.6, p2 = N((x - y) / 80 + 30, (x + y) / 80) * 1.6, n = N((x + 0.6 * y) / 105 + p1, (y - 0.6 * x) / 105 + 20 + p2) * 0.6 + N((0.8 * x - y) / 34 + 40 + p2, (0.8 * y + x) / 34 + p1) * 0.4, f = N((x + 0.4 * y) / 7, (y - 0.4 * x) / 7 + 60), red = Math.max(0, Math.min(1, (n - 0.4) * 2.4)) * (0.72 + f * 0.28), b = (g() - 0.5) * 5;
    s[0] = 66 + red * 34 + b; s[1] = 28 + red * 7 + b * 0.7; s[2] = 20 + red * 3 + b * 0.6;
    // the shell: dense in the corner, then isolated chips
    const bottom = 1 - Math.hypot(x / w, (h - y) / w) / 0.47, top = 1 - Math.hypot((w - x) / w, y / w) / 0.33, z = Math.max(bottom, top); if (z <= -0.1) return;
    const u = x / T, v = y / T, i0 = Math.floor(u), j0 = Math.floor(v); let d1 = 9, d2 = 9, q = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = (j0 + j + 1) * L + i0 + i + 1, p = pts[k], dx = i0 + i + p[0] - u, dy = j0 + j + p[1] - v, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; q = k; } else if (d < d2) d2 = d; }
    const [, , a] = pts[q], cx = (q % L) - 1, cy = Math.floor(q / L) - 1, density = z * 2.3 + (N((cx + cy) / 5.5, (cy - cx) / 5.5 + 30) - 0.5) * 1.1; if (density < a * 0.8 + 0.12) return;
    const e = Math.max(0, Math.min(1, (d2 - d1 - 0.05) * 9)) * (0.7 + 0.2 * Math.min(1, density)), t = (a - 0.5) * 26 + (f - 0.5) * 14; s[0] += (214 + t - s[0]) * e; s[1] += (190 + t - s[1]) * e; s[2] += (152 + t - s[2]) * e;
  });
  // the powdered gold, sprinkled around the shell
  c.save(); c.scale(e0, e0); for (let i = 0; i < (w * h) / 420; i++) { const t = r() * r(), a = r() * 1.7 - 0.1, h1 = r() > 0.42, l = w * (0.3 + t * 0.5) * (h1 ? 1 : 0.75), x = h1 ? Math.cos(a) * l : w - Math.cos(a) * l, y = h1 ? h - Math.sin(a) * l : Math.sin(a) * l; c.fillStyle = alpha('#D9A64A', (0.2 + r() * 0.5) * (1 - t * 0.7)); flake(c, x, y, 0.5 + r() ** 5 * 1.8, r); }
  // the polish: a wide glow, without an edge
  const v = c.createLinearGradient(0, 0, w, h * 0.8); v.addColorStop(0.2, 'rgba(255,226,196,0)'); v.addColorStop(0.5, 'rgba(255,226,196,.10)'); v.addColorStop(0.8, 'rgba(255,226,196,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h); edges(c, w, h, '#180805', 0.45); c.restore();
}

/** Blurs without `filter`, missing from Safari: reduce by halves, then go back up by doubles. */
function fade(im: HTMLCanvasElement, n: number) {
  let t = im; const sizes: [number, number][] = [[im.width, im.height]]; for (let i = 0; i < n; i++) sizes.push([Math.ceil(sizes[i][0] / 2), Math.ceil(sizes[i][1] / 2)]);
  for (const [w, h] of [...sizes.slice(1), ...sizes.slice(0, -1).reverse()]) { const u = document.createElement('canvas'); u.width = w; u.height = h; const x = u.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, w, h); t = u; }
  return t;
}
/** Out-of-focus Hội An lanterns: ribbed silk bulbs hanging in the warm night. The strips cover the middle, so they stay at the top and on the edges. */
function denLong(c: Ctx, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#43180F'); g.addColorStop(0.6, '#38130E'); g.addColorStop(1, '#220D0B'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const lantern = (x: Ctx, px: number, py: number, R: number, [a, b, k]: RGB, o: number, top: number) => {
    x.save(); x.translate(px * w, py * h); let f = x.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 2.7); f.addColorStop(0, `rgba(${a},${b},${k},.34)`); f.addColorStop(1, `rgba(${a},${b},${k},0)`); x.fillStyle = f; x.fillRect(-R * 3, -R * 3, R * 6, R * 6);
    x.globalAlpha = o; x.strokeStyle = '#1C0B08'; x.lineWidth = R * 0.05; x.beginPath(); x.moveTo(0, -R * 9); x.lineTo(0, -R * top); x.stroke();
    const bulb = new Path2D(`M${-R * 0.3} ${-R * top}C${-R * 0.75} ${-R * top * 0.95} ${-R} ${-R * 0.5} ${-R} ${-R * 0.1}C${-R} ${R * 0.45} ${-R * 0.5} ${R * 0.6} ${-R * 0.26} ${R * 0.95}H${R * 0.26}C${R * 0.5} ${R * 0.6} ${R} ${R * 0.45} ${R} ${-R * 0.1}C${R} ${-R * 0.5} ${R * 0.75} ${-R * top * 0.95} ${R * 0.3} ${-R * top}Z`);
    f = x.createRadialGradient(0, 0, 0, 0, 0, R * 1.1); f.addColorStop(0, '#FFE0A0'); f.addColorStop(0.38, `rgb(${Math.min(255, a + 14)},${b + 40},${k + 22})`); f.addColorStop(0.75, `rgb(${a},${b},${k})`); f.addColorStop(1, `rgb(${Math.round(a * 0.68)},${Math.round(b * 0.6)},${Math.round(k * 0.6)})`); x.fillStyle = f; x.fill(bulb);
    x.save(); x.clip(bulb); x.strokeStyle = `rgba(${Math.round(a * 0.5)},${Math.round(b * 0.35)},${Math.round(k * 0.35)},.5)`; x.lineWidth = R * 0.055; for (const e of [0.34, 0.7]) { x.beginPath(); x.ellipse(0, 0, R * e, R * 1.12, 0, 0, 7); x.stroke(); } x.restore();
    x.fillStyle = '#2B120C'; x.fillRect(-R * 0.32, -R * (top + 0.1), R * 0.64, R * 0.16); x.fillRect(-R * 0.28, R * 0.88, R * 0.56, R * 0.13);
    x.strokeStyle = `rgb(${a},${Math.round(b * 0.9)},${k})`; x.lineWidth = R * 0.075; x.beginPath(); for (let i = -2; i < 3; i++) { x.moveTo(i * R * 0.085, R); x.lineTo(i * R * 0.105, R * 1.62); } x.stroke(); x.restore();
  };
  const R: RGB = [204, 58, 34], A: RGB = [224, 136, 48], P: RGB = [214, 100, 98], plans: [number, [number, number, number, RGB, number][]][] = [
    [4, [[0.24, 0.3, 0.036, A, 0.6], [0.42, 0.2, 0.03, P, 0.55], [0.58, 0.27, 0.034, R, 0.6], [0.77, 0.36, 0.032, A, 0.55], [0.14, 0.62, 0.034, R, 0.5], [0.88, 0.68, 0.036, P, 0.45]]],
    [3, [[0.095, 0.2, 0.12, R, 0.95], [0.335, 0.085, 0.072, A, 0.85], [0.66, 0.1, 0.08, P, 0.85], [0.91, 0.24, 0.135, A, 0.92], [0.02, 0.53, 0.07, P, 0.75], [0.985, 0.57, 0.075, R, 0.8]]],
  ];
  for (const [n, l] of plans) { const t = document.createElement('canvas'); t.width = Math.ceil(w); t.height = Math.ceil(h); const x = t.getContext('2d')!; for (const [px, py, e, k, o] of l) lantern(x, px, py, e * w, k, o, 0.86); c.drawImage(fade(t, n + Math.round(Math.log2(unit(w)))), 0, 0, t.width, t.height); }
  addGrain(c, w, h, 12);
}

const M = {
  'giay-dieu': { season: 'tet', name: ['Giấy điều', 'Papier rouge', 'Red paper'], light: false, ...slices(hongDieu) },
  'giay-diep': { season: 'tet', name: ['Giấy điệp', 'Papier nacré', 'Pearl paper'], light: true, ...slices(diep) },
  'canh-gian': { season: 'tet', name: ['Sơn mài cánh gián', 'Laque brune', 'Brown lacquer'], light: false, ...slices(canhGian) },
  'den-long': { season: 'tet', name: ['Đèn lồng', 'Lampions', 'Lantern glow'], light: false, draw: denLong },
  velvet: { name: ['Nhung đỏ', 'Velours rouge', 'Red velvet'], light: false, ...velvet('#9A2F22') },
  'velvet-pink': { name: ['Nhung hồng', 'Velours rose', 'Pink velvet'], light: false, ...velvet('#C9707C', 8) },
  'velvet-green': { name: ['Nhung xanh lá', 'Velours vert', 'Green velvet'], light: false, ...velvet('#2F5A41', 12) },
  'velvet-blue': { name: ['Nhung xanh lam', 'Velours bleu', 'Blue velvet'], light: false, ...velvet('#2B4C86', 3) },
  'den-dem': { season: 'christmas', name: ['Đèn đêm', 'Lumières de nuit', 'Night lights'], light: false, draw: lights },
  'hoang-hon': { name: ['Hoàng hôn', 'Crépuscule', 'Sunset'], light: false, draw: gradient([[0, '#3B4A78'], [0.45, '#B77A8C'], [0.75, '#E9A27C'], [1, '#F2C78F']]) },
  'suong-mai': { name: ['Sương mai', 'Brume du matin', 'Morning mist'], light: true, draw: gradient([[0, '#C9D9E6'], [0.5, '#EFE3E4'], [1, '#F3D9CE']]) },
  lacquer: { name: ['Sơn mài', 'Laque', 'Lacquer'], light: false, draw: (c, w, h) => lacquer(c, w, h, { seed: 4 }) },
  paper: { name: ['Giấy', 'Paper', 'Paper'], light: true, draw: (c, w, h) => paper(c, w, h, { tint: '#EFE9D8', seed: 4 }) },
} satisfies Record<string, Texture>;
export type TextureId = keyof typeof M;
export const TEXTURES: Record<TextureId, Texture> = M;
export const TEXTURE_BACKGROUNDS = Object.keys(M) as [TextureId, ...TextureId[]];
/** The season's choice, in order. Without a list, everything that does not belong to another season. A background missing from here stays valid in a composition. */
const PICKS: Partial<Record<Season, TextureId[]>> = { tet: ['giay-dieu', 'giay-diep', 'canh-gian', 'den-long', 'velvet', 'suong-mai'] };
export const SHOWN_TEXTURES = PICKS[SEASON] ?? TEXTURE_BACKGROUNDS.filter((id) => inSeason(TEXTURES[id]));
