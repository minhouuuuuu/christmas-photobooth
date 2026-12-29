import { SEASON, type Season } from '@/config';
import type { Photo } from '@/lib/film/film';
import { seedOf, setting, type FilmId } from '@/lib/film/presets';
import { rng } from '@/lib/skins/skins';
import { places, canvasSize, faces, captions } from './layout';
import { FORMATS, type FormatId } from './formats';
import type { FrameId } from './frames';
import { box, inBox, gapBetween, scatter, type Pose, type Rect } from './gestures';
import type { Background, Item, Scene } from './schema';
import type { SilhouetteId } from './silhouettes';
import { ratioSticker, STICKER_IDS } from './stickers';

let n = 0;
export const newId = () => `i${Date.now().toString(36)}${(n++).toString(36)}`;

/** At Tết, one ornament in colour and one or two silhouettes, no more. The empty space around is part of the drawing. The background and the frame go with it: between two tight strips, they are mostly what is seen changing. */
export type Assortment = { ornament?: 'nhanh-dao' | 'nhanh-mai' | 'day-long-den'; patterns: SilhouetteId[]; background?: Background; frame?: FrameId };
/** Four assortments per season. “Đổi kiểu” goes from one to the next. */
export const ASSORTMENTS: Record<Season, Assortment[]> = {
  tet: [
    // never the same ornament twice in a row: it is sometimes all that shows around two strips
    { ornament: 'nhanh-dao', patterns: ['cau-doi'], background: { kind: 'texture', id: 'giay-dieu' }, frame: 'hoa-dao' },               // miền Bắc
    { ornament: 'day-long-den', patterns: ['mam-qua'], background: { kind: 'texture', id: 'canh-gian' }, frame: 'banh-chung' },           // the table on the first day of Tết
    { ornament: 'nhanh-mai', patterns: ['dua-hau'], background: { kind: 'texture', id: 'giay-diep' }, frame: 'li-xi' },                   // miền Nam
    { ornament: 'day-long-den', patterns: ['de', 'li-xi'], background: { kind: 'color', id: '#1E2B4A' }, frame: 'dong-ho' },           // the year of the goat: it is on the frame as well
  ],
  christmas: [
    { patterns: ['no', 'cay-thong', 'bong-tuyet', 'nhua-ruoi', 'lap-lanh', 'keo-gay', 'qua'] },
    { patterns: ['thuoc-duoc', 'cuc-hoa-mi', 'canh-la', 'hoa-dao', 'bo-cuc', 'chum-lap-lanh'] },
    { patterns: ['no-dai', 'tim', 'tim-ren', 'cherry', 'khan-ren', 'lap-lanh', 'no-manh'] },
    { patterns: ['tho', 'gau', 'meo', 'hoa-cuoi', 'tra-sua', 'tim-nho', 'sao-tron'] },
  ],
};

const T = 4;
/** What the site placed by itself, and how many items at a time: one fewer, and the person has started their own work. */
const adornments = new WeakMap<Item, number>(), pristineSets = new WeakSet<Item[]>();
const pristine = (l: Item[]) => { const s = l.filter((i) => i.kind !== 'text'); return pristineSets.has(l) || (s.length > 0 && s.every((i) => adornments.get(i) === s.length)); };
/** The next seed: another layout, the next assortment. */
export const nextSeed = (seed: number) => ((seed * 31 + 7919) % 25000) * T + ((seed + 1) % T);
/** Another format, direction or layout: the strips take their places back. As long as no sticker has been touched or removed, the adornments are redone; otherwise the person's work is kept. */
export function layOut(s: Scene, p: Partial<Pick<Scene, 'canvas' | 'format' | 'layout'>>): Scene {
  const x = { ...s, ...p, front: undefined, strips: s.strips.map((b) => ({ ...b, pose: undefined })) };
  return pristine(s.items) ? adorn(x, s.seed) : x;
}

const sticker = (ref: string, p: Pose, flip = false, behindStrip = false): Item => ({ id: newId(), kind: 'sticker', ref, x: p.x, y: p.y, scale: p.scale, rotation: p.rotation, flip, behindStrip });
/** The signature, bottom centre. */
const SIGNATURE: Rect = { x: 0.36, y: 0.955, w: 0.28, h: 0.045 };

/** “Giáng sinh bên sông”: velvet, garland and scattered silhouettes. */
function adornChristmas(s: Scene, seed: number): Item[] {
  const [W, H] = canvasSize(s), aspect = W / H, fixed = s.canvas === 'alone' ? [] : [sticker('day-den', { x: 0.5, y: 0.036 + 0.026 * aspect, scale: 1.04, rotation: 0 })];
  const scattered = scatter(ASSORTMENTS.christmas[seed % T].patterns, Object.fromEntries(STICKER_IDS.map((id) => [id, ratioSticker(id)])), { seed: seed, count: 8, sizes: [0.18, 0.13, 0.09], bleed: 0.16, protectedZones: [...faces(s), ...captions(s), SIGNATURE], aspect, taken: [{ x: 0.5, y: 0, scale: 0.1, rotation: 0 }] });
  // the largest go behind the strip: that is what gives depth
  const strips = places(s), behind = (x: number, scale: number) => scale > 0.15 && strips.some((p) => Math.abs(x * W - p.x) < p.w / 2 + scale * W * 0.4);
  return [...fixed, ...scattered.map((p) => sticker(p.id, p, p.flip, behind(p.x, p.scale)))];
}

/** Where the flowers and buds of each sprig are in its box: we count what shows. The foot must stay hidden. */
const SPRIGS: Record<'nhanh-dao' | 'nhanh-mai', { foot: [number, number]; flowers: [number, number][] }> = {
  'nhanh-dao': { foot: [0.05, 0.7], flowers: [[0.21, 0.66], [0.38, 0.68], [0.49, 0.52], [0.52, 0.68], [0.64, 0.76], [0.77, 0.31], [0.77, 0.15], [0.42, 0.89], [0.33, 0.48], [0.42, 0.42], [0.68, 0.55], [0.9, 0.3], [0.31, 0.9]] },
  'nhanh-mai': { foot: [0.95, 0.76], flowers: [[0.12, 0.5], [0.24, 0.42], [0.49, 0.36], [0.41, 0.17], [0.62, 0.43], [0.51, 0.63], [0.45, 0.75], [0.73, 0.74], [0.07, 0.31], [0.56, 0.88], [0.2, 0.3], [0.03, 0.46]] },
};
/** A sprig comes out from behind the strip, at the top of one side, or enters through the edge of the image: the place and tilt that show the most flowers, without anything sticking out on the other side. `side`: 1 on the right, -1 on the left. */
type Sprig = { pose: Pose; flip: boolean; busy: Rect[] } | null;
const searched = new Map<string, Sprig>();
function sprig(s: Scene, ref: keyof typeof SPRIGS, side: number): Sprig {
  const [W, H] = canvasSize(s), strips = places(s), key = JSON.stringify([ref, side, W, H, strips]), known = searched.get(key); if (known !== undefined) return known;
  const q = ratioSticker(ref), { foot, flowers: F } = SPRIGS[ref], reversed = foot[0] > 0.5;        // computed with the foot on the left, coming out on the right; the rest is a mirror
  let best: Sprig = null, note = -Infinity, shown = 0;
  for (const scale of [0.36, 0.43, 0.5, 0.6, 0.72, 0.86]) for (const rotation of [-1.25, -0.9, -0.6, -0.3, 0, 0.3]) for (let i = 0; i <= 18; i++) for (let j = 0; j <= 12; j++) {
    const w = scale * W, x = W * (0.6 + i * 0.04), y = H * (j * 0.04), c = Math.cos(rotation), t = Math.sin(rotation), r = w * 0.085;
    const real = ([u, v]: [number, number]) => { const a = (reversed ? 0.5 - u : u - 0.5) * w, b = (v - 0.5) * w * q; return [side > 0 ? x + a * c - b * t : W - (x + a * c - b * t), y + a * t + b * c]; };
    const view = (X: number, Y: number, m: number) => X > m && X < W - m && Y > m && Y < H - m && !strips.some((p) => inBox(p, X, Y, -m));
    const edge = Math.max(...strips.map((p) => (side > 0 ? p.x : W - p.x))), cache = (X: number, Y: number) => X < 0 || X > W || Y < 0 || Y > H || strips.some((p) => inBox(p, X, Y, W * 0.02));
    const [px, py] = real(foot); if (!cache(px, py)) continue;      // a foot in plain view never does
    const flowers = F.map(real), views = flowers.filter(([X, Y]) => view(X, Y, r)), clipped = flowers.filter(([X, Y]) => !view(X, Y, r) && view(X, Y, 0));
    const k = (views.length - clipped.length * 0.5) * scale - flowers.filter(([X, Y]) => (side > 0 ? X : W - X) < edge && !cache(X, Y)).length * 0.6 - (y / H) * 1.2 - Math.abs(rotation) * 0.2;
    if (k > note) { note = k; shown = views.length; best = { pose: { x: (side > 0 ? x : W - x) / W, y: y / H, scale, rotation: rotation * side }, flip: reversed === side > 0, busy: [...views, ...clipped].map(([X, Y]) => ({ x: (X - 1.15 * r) / W, y: (Y - 1.15 * r) / H, w: (2.3 * r) / W, h: (2.3 * r) / H })) }; }
  }
  if (searched.size > 60) searched.clear();
  const found = shown >= 3 ? best : null; searched.set(key, found); return found;      // without three whole flowers, only stains are left along the strip
}

/** Tết: every item has its place. The sprig at the top of one side, the silhouettes in the space that is left, whole, never on a strip. */
function adornTet(s: Scene, seed: number): Item[] {
  if (s.canvas === 'alone') return [];             // the strip alone has no background to put anything on: its frame is enough
  const { ornament: wanted, patterns } = ASSORTMENTS.tet[seed % T], [W, H] = canvasSize(s), r = rng(seed + 1), side = r() < 0.5 ? -1 : 1, poses: Item[] = [], strips = places(s), taken: Rect[] = [SIGNATURE, ...faces(s), ...captions(s)];
  // between two tight strips, a sprig would only show cut petals: the lanterns hang above
  const branch = wanted && wanted !== 'day-long-den' ? sprig(s, wanted, side) : null, ornament = branch ? wanted : 'day-long-den';
  if (ornament === 'day-long-den') { const h = ratioSticker(ornament) * (W / H); poses.push(sticker(ornament, { x: 0.5, y: h / 2 - 0.004, scale: 1.02, rotation: 0 }, side < 0, true)); taken.push({ x: 0, y: 0, w: 1, h: h * 1.05 }); }
  else if (branch) { poses.push(sticker(ornament!, branch.pose, branch.flip, true)); taken.push(...branch.busy); }
  // first the corner opposite the sprig, then the other side lower down. Without room to be seen large, a silhouette stays in the panel: small, it would be a crumb
  const anchors = [[-side, 0.8], [side, 0.62]];
  for (const [k, id] of patterns.entries()) {
    const [c, y0] = anchors[k], ax = c > 0 ? 0.88 : 0.12, ay = y0 + (r() - 0.5) * 0.12, q = ratioSticker(id), rotation = (r() - 0.5) * 0.24; let best: Pose | null = null, note = -Infinity;
    for (const t of k ? [0.16, 0.14] : [0.21, 0.18, 0.15]) for (let i = 0; i <= 120; i++) for (let j = 0; j <= 48; j++) {
      const p = { x: i / 120, y: j / 48, scale: t / Math.sqrt(q), rotation }, b = box(p, q, W / H), note1 = t * 6 - Math.abs(p.x - ax) * 1.1 - Math.abs(p.y - ay) * 1.4;
      if (note1 <= note || b.x < 0.012 || b.x + b.w > 0.988 || b.y < 0.018 || b.y + b.h > 0.982 || taken.some((z) => gapBetween(b, z) < 0) || strips.some((g) => touches(g, b, W, H, 0.006 * W))) continue;
      note = note1; best = p;
    }
    // a text is not mirrored
    if (best) { const b = box(best, q, W / H); poses.push(sticker(id, best, id !== 'cau-doi' && c > 0 && r() < 0.5)); const e = 0.04 * (W / H); taken.push({ x: b.x - 0.04, y: b.y - e, w: b.w + 0.08, h: b.h + 2 * e }); }
  }
  return poses;
}
/** Does an upright rectangle, from 0 to 1, touch a tilted strip? We look at its perimeter, more closely spaced than a strip. */
function touches(g: { x: number; y: number; w: number; h: number; a: number }, b: Rect, W: number, H: number, margin: number) {
  for (let i = 0; i <= 6; i++) for (const [u, v] of [[i / 6, 0], [i / 6, 1], [0, i / 6], [1, i / 6]]) if (inBox(g, (b.x + b.w * u) * W, (b.y + b.h * v) * H, -margin)) return true;
  return false;
}

/** One set of adornments per season. */
export const ADORNERS: Record<Season, (s: Scene, seed: number) => Item[]> = { tet: adornTet, christmas: adornChristmas };
/** The seed gives the layout and the assortment. The texts stay. */
export function adorn(s: Scene, seed: number, season = SEASON): Scene {
  const poses = ADORNERS[season](s, seed), items = [...s.items.filter((i) => i.kind === 'text'), ...poses]; for (const i of poses) adornments.set(i, poses.length); pristineSets.add(items);
  return { ...s, seed, items };
}
/** “Đổi kiểu”: the next assortment. The background and the frame follow as long as the person has not chosen others. */
export function changeStyle(s: Scene, season = SEASON): Scene {
  const seed = nextSeed(s.seed), here = ASSORTMENTS[season][s.seed % T], there = ASSORTMENTS[season][seed % T], f = s.background;
  return adorn({ ...s, background: here.background?.kind === f.kind && here.background.id === f.id ? there.background ?? f : f, strips: s.strips.map((b) => (b.frame === here.frame ? { ...b, frame: there.frame ?? b.frame } : b)) }, seed, season);
}
export const DEFAULTS: Record<Season, { background: Background; frame: FrameId }> = { tet: { background: ASSORTMENTS.tet[0].background!, frame: ASSORTMENTS.tet[0].frame! }, christmas: { background: { kind: 'texture', id: 'velvet' }, frame: 'vong-la-thong' } };
export function createScene(photos: Photo[], format: FormatId, film: FilmId, caption: string, message = ''): Scene {
  const f = FORMATS[format], seed = (seedOf(photos[0]?.id ?? 'x') % 25000) * T, { background, frame } = DEFAULTS[SEASON];
  return adorn({
    v: 1, format, canvas: '4:5', layout: f.strips === 2 ? 'sideBySide' : 'tilted', film: setting(film), background: background,
    strips: Array.from({ length: f.strips }, (_, i) => ({ photoIds: photos.slice(i * f.perStrip, (i + 1) * f.perStrip).map((p) => p.id), frame: frame, caption: caption, back: { message: i ? '' : message } })),
    items: [], signature: true, seed,
  }, seed);
}
