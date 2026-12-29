import { print, neighbourPrint } from '@/lib/film/film';
import type { FilmSetting } from '@/lib/film/presets';
import { reduced } from '@/lib/image';
import { PAINTINGS } from '@/lib/paintings';
import { fitText, setFont } from '@/lib/font';
import { APP_NAME } from '@/config';
import { alpha, dahlia, PALETTE, paper, type Ctx } from '@/lib/skins/skins';
import { frame, zoneOf } from './frames';
import { stackOrder, places, canvasSize } from './layout';
import { CENTER, cutOut } from '@/lib/crop';
import { spots, SHAPES, type ShapeId } from './formats';
import { TEXTURES, type TextureId } from './textures';
import { silhouetteKey, drawPattern } from './patterns';
import type { Resources } from './resources';
import type { Strip, Item, Scene } from './schema';
import { lightness, autoColor, ratioSticker } from './stickers';
import { isSilhouette } from './silhouettes';

// ---------- cache: what is costly and does not change from one frame to the next ----------
const cache = new Map<string, HTMLCanvasElement>(), layers = new Map<string, HTMLCanvasElement>();
const PIXELS = 24e6;      // in all: about 96 MB, a strip at file size weighing nine
function save(key: string, run: () => HTMLCanvasElement, max = 26, store = cache, pixels = PIXELS) {
  let c = store.get(key); if (c) { store.delete(key); store.set(key, c); return c; }
  c = run(); store.set(key, c); let total = 0; for (const x of store.values()) total += x.width * x.height;
  for (const [k, x] of store) { if (x === c || (store.size <= max && total <= pixels)) break; store.delete(k); total -= x.width * x.height; } return c;
}
export const clearCache = () => { cache.clear(); layers.clear(); };
const makeCanvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; return [c, x]; };

const stripKey = (b: Strip, format: ShapeId, film: FilmSetting, r: Resources, e: number) => `b|${e.toFixed(4)}|${format}|${JSON.stringify([b.frame, b.caption, film])}|${b.photoIds.map((id) => { const p = r.photos.get(id); return p ? `${p.id}${JSON.stringify(p.crop)}` : '-'; }).join()}`;
/**
 * The paper and the ornaments of a frame, without photos: they change neither with the film nor with the caption. Drawn in tiers, three per doubling of size:
 * a strip that is turned, enlarged or reduced reuses those that exist. If there are only smaller ones, they are shown, and `todo` receives the drawing to make.
 */
function layer(what: 'paper' | 'top', b: Strip, format: ShapeId, scale: number, todo?: (() => void)[]): { cv: HTMLCanvasElement; exact: boolean } {
  const f = SHAPES[format], C = frame(b.frame), z = zoneOf(format), n = Math.ceil(Math.log2(scale) * 3 - 1e-6), key = (k: number) => `${what}|${b.frame}|${format}|${k}`;
  const run = () => save(key(n), () => { const e = 2 ** (n / 3), [cv, c] = makeCanvas(f.w * e, f.h * e); c.scale(e, e); if (what === 'paper') C.paper(c, z); else C.over?.(c, z); return cv; }, 12, layers, 9e6);
  for (let k = n; k <= n + 4; k++) { const cv = layers.get(key(k)); if (cv) return { cv: save(key(k), () => cv, 12, layers), exact: true }; }
  if (todo) for (let k = n - 1; k >= n - 6; k--) { const cv = layers.get(key(k)); if (cv) { todo.push(run); return { cv, exact: false }; } }
  return { cv: run(), exact: true };
}
/** A finished strip. `e`: scale, 1 for printing. */
export function drawStrip(b: Strip, format: ShapeId, film: FilmSetting, r: Resources, e: number, kept = true): HTMLCanvasElement {
  const step = stripInSteps(b, format, film, r, e, kept); for (;;) { const x = step.next(); if (x.done) return x.value; }
}
/** The same, one photo at a time. */
function* stripInSteps(b: Strip, format: ShapeId, film: FilmSetting, r: Resources, e: number, wanted = true): Generator<void, HTMLCanvasElement> {
  const kept = wanted && !r.flatFill;
  const f = SHAPES[format], C = frame(b.frame), z = zoneOf(format), key = stripKey(b, format, film, r, e), already = kept ? cache.get(key) : undefined; if (already) return save(key, () => already);
  const [cv, c] = makeCanvas(f.w * e, f.h * e), byLayers = kept && e < 0.6; let complete = true;      // at print size, a layer weighs as much as the strip: draw directly
  c.save(); c.scale(e, e); const edge = C.edge?.(z); if (edge) c.clip(edge);
  const put = (what: 'paper' | 'top') => { if (byLayers) { const l = layer(what, b, format, e, r.todo); complete &&= l.exact; c.drawImage(l.cv, 0, 0, f.w, f.h); } else { c.save(); if (what === 'paper') C.paper(c, z); else C.over?.(c, z); c.restore(); } };
  put('paper'); yield;
  for (const [i, p] of spots(format).entries()) {
    if (r.flatFill) { c.fillStyle = r.flatFill; c.fillRect(p.x, p.y, p.w, p.h); continue; }
    const ph = r.photos.get(b.photoIds[i]); if (!ph) continue; const w = Math.max(2, Math.round(p.w * e)), h = Math.max(2, Math.round(p.h * e)), v = r.todo ? neighbourPrint(ph, film, w, h) : null;
    if (v) { complete = false; r.todo!.push(() => print(ph, film, w, h)); }
    c.drawImage(v ?? print(ph, film, w, h), p.x, p.y, p.w, p.h); yield;
  }
  if (C.over) put('top');
  if (b.caption) {
    const L = C.caption, wide = f.w - 2 * f.margin - (L.inset ?? 40); c.fillStyle = L.color; c.textAlign = 'center'; c.textBaseline = 'middle';
    fitText(c, b.caption, wide, L.size ?? 52, L.weight, 0.01, 20);
    c.fillText(b.caption, f.w * (L.x ?? 0.5), f.h - f.bottom * (1 - (L.y ?? 0.5)));
  }
  c.restore(); return kept && complete ? save(key, () => cv) : cv;
}
/** What is left to prepare to show this scene in one go, in small pieces: a photo, a paper, then a strip. */
export function stripSteps(s: Scene, r: Resources, scale: number): (() => void)[] {
  const l = places(s), f = SHAPES[s.format], bare = { ...r, todo: undefined };
  return s.strips.flatMap((b, i) => {
    const e = (l[i].w * scale) / f.w; if (cache.has(stripKey(b, s.format, s.film, r, e))) return [];
    const photos = spots(s.format).flatMap((p, k) => { const ph = r.photos.get(b.photoIds[k]); return ph ? [() => void print(ph, s.film, Math.max(2, Math.round(p.w * e)), Math.max(2, Math.round(p.h * e)))] : []; });
    return [...photos, () => void layer('paper', b, s.format, e), () => void layer('top', b, s.format, e), () => void drawStrip(b, s.format, s.film, bare, e)];
  });
}

/** The back: yellowed paper, dahlia watermark, stamp, message. */
export function drawBack(b: Strip, format: ShapeId, date: string, e: number): HTMLCanvasElement {
  const f = SHAPES[format], layer = f.w > f.h * 1.25, [cv, c] = makeCanvas(f.w * e, f.h * e); c.scale(e, e);
  paper(c, f.w, f.h, { tint: '#F1E8CF', seed: 17, age: 0.55 });
  c.save(); c.globalAlpha = 0.07; for (let y = 300, i = 0; y < f.h; y += 620, i++) for (let x = i % 2 ? 80 : 380; x < f.w + 200; x += 620) { c.save(); c.translate(x, y); c.rotate(0.4); dahlia(c, 150, { color: PALETTE.foliage, dark: PALETTE.ink, light: PALETTE.cloud }); c.restore(); } c.restore();
  // inked stamp, slightly askew
  c.save(); c.translate(layer ? f.w - 430 : f.w / 2, layer ? f.h / 2 : f.h - 460); c.rotate(-0.07); c.globalAlpha = 0.72; c.strokeStyle = c.fillStyle = PALETTE.seine; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 250, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 228, 0, 7); c.stroke();
  c.save(); c.translate(0, -104); dahlia(c, 74, { color: PALETTE.seine, dark: PALETTE.seine, light: '#A9C0CE' }); c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, APP_NAME, 372, 44, 600); c.fillText(APP_NAME, 0, 24); setFont(c, 38, 500, 0.06); c.fillText(date, 0, 96); c.restore();
  if (b.back.message) {
    const wide = f.w - (layer ? 1000 : 260), top = layer ? f.h - 420 : f.h - 1240; let size = layer ? 120 : 84, lines: string[] = [];
    for (; size > 40; size -= 4) { setFont(c, size, 400); lines = wrapText(c, b.back.message, wide); if (lines.length * size * 1.45 < top) break; }
    c.fillStyle = '#2B3A52'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; lines.forEach((l, i) => c.fillText(l, 130, (layer ? 290 : 330) + i * size * 1.45));
  }
  return cv;
}
export function wrapText(c: Pick<Ctx, 'measureText'>, text: string, wide: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    let l = '';
    for (const word of paragraph.split(' ')) {
      let m = word; const attempt = l ? `${l} ${m}` : m;
      if (c.measureText(attempt).width <= wide) { l = attempt; continue; }
      if (l) out.push(l);
      while (c.measureText(m).width > wide && m.length > 1) { let k = m.length - 1; while (k > 1 && c.measureText(m.slice(0, k)).width > wide) k--; out.push(m.slice(0, k)); m = m.slice(k); }     // word longer than the line
      l = m;
    }
    out.push(l);
  }
  return out;
}

// ---------- items ----------
/** Blur, offsets and strength, as a share of the width. Light from the top left; two layers under a strip. */
type Shadow = [blur: number, x: number, y: number, strength: number];
const SHADOWS: Record<'item' | 'strip', Shadow[]> = { item: [[0.008, 0.002, 0.005, 0.42]], strip: [[0.004, 0.0009, 0.0015, 0.45], [0.022, 0.0066, 0.011, 0.38]] };
function castShadow(c: Ctx, [f, x, y, a]: Shadow, W: number) { c.shadowColor = alpha(PALETTE.ink, a); c.shadowBlur = W * f; c.shadowOffsetX = W * x; c.shadowOffsetY = W * y; }
let measure: Ctx | null = null;
function textBox(i: Extract<Item, { kind: 'text' }>) {
  measure ??= document.createElement('canvas').getContext('2d')!; setFont(measure, 100, 600, -0.01);
  const l = i.text.split('\n'), w = Math.max(20, ...l.map((x) => measure!.measureText(x).width)) + 40; return { lines: l, w, h: l.length * 128 + 24 };
}
/** A strip is grabbed like a sticker: it joins the list of items, between those behind and those in front. */
export type Element = Item | { id: string; kind: 'strip'; x: number; y: number; scale: number; rotation: number; ratio: number };
function strips(s: Scene): Element[] { if (s.canvas === 'alone') return []; const [W, H] = canvasSize(s), l = places(s); return stackOrder(s).map((i) => { const p = l[i]; return { id: `strip-${i}`, kind: 'strip', x: p.x / W, y: p.y / H, scale: p.w / W, rotation: p.a, ratio: p.h / p.w }; }); }
export function ratioItem(i: Element) { if (i.kind === 'strip') return i.ratio; if (i.kind === 'sticker') return ratioSticker(i.ref); const b = textBox(i); return b.h / b.w; }

/** `wide`: the width of the item when it is drawn apart, without its shadow. */
function drawItem(c: Ctx, i: Item, r: Resources, W: number, H: number, auto: string, wide?: number) {
  const w = wide ?? i.scale * W, flatFill = i.kind === 'sticker' && isSilhouette(i.ref); c.save();
  if (!flatFill && !wide) castShadow(c, SHADOWS.item[0], W);      // a silhouette is a printed flat colour: no shadow
  c.translate(i.x * W, i.y * H); c.rotate(i.rotation); if (i.flip) c.scale(-1, 1);
  if (i.kind === 'sticker') { const im = r.images.get(flatFill ? silhouetteKey(i.ref, i.color ?? auto) : `s:${i.ref}`); if (im) { const h = w * ratioSticker(i.ref); c.drawImage(reduced(im, w), -w / 2, -h / 2, w, h); } }
  else {
    const b = textBox(i), k = w / b.w; c.scale(k, k); setFont(c, 100, 600, -0.01); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (!i.outline) c.shadowColor = 'transparent';
    b.lines.forEach((l, n) => { const y = (n - (b.lines.length - 1) / 2) * 128; if (i.outline) { c.strokeStyle = '#FBFBF6'; c.lineWidth = 22; c.strokeText(l, 0, y); c.shadowColor = 'transparent'; } c.fillStyle = i.color; c.fillText(l, 0, y); });
  }
  c.restore();
}

function drawBackground(c: Ctx, s: Scene, r: Resources, W: number, H: number) {
  if (s.canvas === 'alone') return;
  const b = s.background;
  if (b.kind === 'color') { c.fillStyle = b.id; c.fillRect(0, 0, W, H); return; }
  if (b.kind === 'pattern') { drawPattern(c, b.id, r.images, W, H); return; }
  if (b.kind === 'painting' || b.kind === 'image') {
    const im = r.images.get(`${b.kind === 'image' ? 'f' : 't'}:${b.id}`); c.fillStyle = PALETTE.cloud; c.fillRect(0, 0, W, H); if (!im) return;
    if (b.kind === 'image') { const f = cutOut(im.width, im.height, W / H, b.crop ?? CENTER); c.drawImage(im, f.x, f.y, f.w, f.h, 0, 0, W, H); return; }
    const e = Math.max(W / im.width, H / im.height), [px, py] = PAINTINGS[b.id].mobile.split(' ').map((v) => parseFloat(v) / 100); c.drawImage(im, (W - im.width * e) * px, (H - im.height * e) * py, im.width * e, im.height * e); return;
  }
  // textures drawn at a fixed size then enlarged: the same velvet grain on screen and in the export
  c.drawImage(texture(b.id, canvasSize(s)), 0, 0, W, H);
}
const texture = (id: TextureId, [tw, th]: [number, number]) => save(`f|${id}|${tw}x${th}`, () => { const [cv, x] = makeCanvas(tw / 2, th / 2); TEXTURES[id].draw(x, tw / 2, th / 2); return cv; });
const hasTexture = (s: Scene) => (s.canvas !== 'alone' && s.background.kind === 'texture' ? s.background.id : null);
export const backgroundReady = (s: Scene) => { const id = hasTexture(s); return !id || cache.has(`f|${id}|${canvasSize(s).join('x')}`); };
/** Draws the background texture ahead of time, in slices. No effect on a painting, a pattern or a plain colour. */
export function* backgroundInSteps(s: Scene): Generator<void, void> {
  const id = hasTexture(s); if (!id || backgroundReady(s)) return; const [tw, th] = canvasSize(s), M = TEXTURES[id]; if (!M.inSteps) { texture(id, [tw, th]); return; }
  const [cv, x] = makeCanvas(tw / 2, th / 2); yield* M.inSteps(x, tw / 2, th / 2); save(`f|${id}|${tw}x${th}`, () => cv);
}

function drawStrips(c: Ctx, s: Scene, r: Resources, e: number, track: (id: string, run: () => void) => void) {
  const l = places(s);
  for (const i of stackOrder(s)) track(`strip-${i}`, () => {
    const p = l[i], w = p.w * e, h = p.h * e, cv = drawStrip(s.strips[i], s.format, s.film, r, w / SHAPES[s.format].w);
    c.save(); c.translate(p.x * e, p.y * e); c.rotate(p.a);
    if (s.canvas !== 'alone') {
      // the first shadow alone, the image being out of frame: drawn twice, a tilted strip loses its smoothed edge
      const [edging, cast] = SHADOWS.strip, W = canvasSize(s)[0] * e, far = 3 * W, m = c.getTransform(); castShadow(c, edging, W); c.shadowOffsetX += far; c.setTransform(m.a, m.b, m.c, m.d, m.e - far, m.f); c.drawImage(cv, -w / 2, -h / 2, w, h);
      c.setTransform(m); castShadow(c, cast, W); c.drawImage(cv, -w / 2, -h / 2, w, h);
    }
    else c.drawImage(cv, -w / 2, -h / 2, w, h);
    c.restore();
  });
}
/** On a texture or a plain colour: the sticker ink and a slight halo. On a pattern or an image: a paper label, otherwise it gets lost there. */
function drawSignature(c: Ctx, s: Scene, W: number, H: number, ink: string) {
  if (!s.signature || s.canvas === 'alone') return;
  c.save(); setFont(c, W * 0.0175, 500, 0.01); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  if (s.background.kind !== 'texture' && s.background.kind !== 'color') {
    const w = c.measureText(APP_NAME).width + W * 0.034, h = W * 0.042, y = H - W * 0.012 - h; c.shadowColor = alpha(PALETTE.ink, 0.35); c.shadowBlur = W * 0.004; c.shadowOffsetY = W * 0.001; c.fillStyle = PALETTE.paper; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, W * 0.004); c.fill();
    c.shadowColor = 'transparent'; c.fillStyle = PALETTE.ink; c.fillText(APP_NAME, W / 2, y + h * 0.68); c.restore(); return;
  }
  c.shadowColor = lightness(ink) > 0.55 ? alpha(PALETTE.ink, 0.85) : alpha(PALETTE.paper, 1); c.shadowBlur = W * 0.006; c.fillStyle = ink;
  for (let k = lightness(ink) > 0.55 ? 1 : 3; k--;) c.fillText(APP_NAME, W / 2, H - W * 0.014);
  c.restore();
}

/**
 * The only function that draws a composition, on screen as in the export. `scale` 1: export size.
 * `layer` keeps only a part, to redraw just the grabbed item during a gesture.
 */
export function drawScene(c: Ctx, s: Scene, r: Resources, scale: number, layer?: { before?: string; alone?: string; after?: string }) {
  const [tw, th] = canvasSize(s), W = tw * scale, H = th * scale, target = layer?.before ?? layer?.alone ?? layer?.after; let phase: 'before' | 'only' | 'after' = 'before';
  const active = () => !layer || (phase === 'before' && layer.before) || (phase === 'only' && layer.alone) || (phase === 'after' && layer.after);
  const track = (id: string, run: () => void) => { if (id === target) phase = 'only'; if (active()) run(); if (id === target) phase = 'after'; };
  const auto = autoColor(s.background), items = (l: Item[]) => l.forEach((i) => track(i.id, () => drawItem(c, i, r, W, H, auto)));
  c.imageSmoothingQuality = 'high';
  if (active()) drawBackground(c, s, r, W, H);
  items(s.items.filter((i) => i.behindStrip)); drawStrips(c, s, r, scale, track);
  items(s.items.filter((i) => !i.behindStrip)); if (active()) drawSignature(c, s, W, H, auto);
}
/** An item apart, upright, and its shadow: for the time of a gesture, they are moved without redrawing anything. Measures in canvas pixels. `shift`: where the shadow falls, `margin`: how far it sticks out. */
export type Piece = { image: HTMLCanvasElement; shadow: HTMLCanvasElement | null; shift: [number, number]; margin: number };
/** An empty border around the image: Safari does not smooth the edge of a tilted layer, it smooths what is inside. */
const EMPTY = 2;
export function detach(s: Scene, i: Element, r: Resources, scale: number): Piece {
  const W = canvasSize(s)[0] * scale, w = i.scale * W, h = w * ratioItem(i), [image, c] = makeCanvas(w + 2 * EMPTY, h + 2 * EMPTY), l0 = image.width - 2 * EMPTY, k = l0 / w; c.translate(EMPTY, EMPTY);
  if (i.kind === 'strip') c.drawImage(drawStrip(s.strips[Number(i.id.slice(6))], s.format, s.film, r, w / SHAPES[s.format].w), 0, 0, l0, image.height - 2 * EMPTY);
  else { c.scale(k, k); drawItem(c, { ...i, x: 0.5, y: 0.5, rotation: 0 }, r, w, h, autoColor(s.background), w); }
  const bare = i.kind === 'sticker' ? isSilhouette(i.ref) : i.kind === 'text' ? !i.outline : s.canvas === 'alone'; if (bare) return { image, shadow: null, shift: [0, 0], margin: 0 };
  const l = SHADOWS[i.kind === 'strip' ? 'strip' : 'item'], [, x0, y0] = l[l.length - 1], margin = Math.ceil(W * l[l.length - 1][0] * 1.6), [shadow, o] = makeCanvas(w + 2 * margin, h + 2 * margin), far = shadow.width + image.width, a = -i.rotation;
  // the image is out of frame, only its shadow falls on the canvas
  for (const [f, x, y, strength] of l) { const dx = (x - x0) * W, dy = (y - y0) * W; castShadow(o, [f, 0, 0, strength], W); o.shadowOffsetX = far + dx * Math.cos(a) - dy * Math.sin(a); o.shadowOffsetY = dx * Math.sin(a) + dy * Math.cos(a); o.drawImage(image, margin - EMPTY - far, margin - EMPTY); }
  return { image, shadow, shift: [x0 * W, y0 * W], margin };
}
/** The real display order, from back to front. */
export const order = (s: Scene): Element[] => [...s.items.filter((i) => i.behindStrip), ...strips(s), ...s.items.filter((i) => !i.behindStrip)];

export function exportImage(s: Scene, r: Resources): HTMLCanvasElement { const [w, h] = canvasSize(s), [cv, c] = makeCanvas(w, h); drawScene(c, s, r, 1); return cv; }
/** The same image as `exportImage`, in small steps: in between, the page responds and the animations go on. */
export function* exportInSteps(s: Scene, r: Resources): Generator<void, HTMLCanvasElement> {
  yield* backgroundInSteps(s); yield; yield* stripsInSteps(s, r); yield; return exportImage(s, r);
}
/** The strips at file size, one photo at a time. They serve as long as neither the photo, nor the frame, nor the film changes. */
export function* stripsInSteps(s: Scene, r: Resources): Generator<void, void> {
  for (const [i, p] of places(s).entries()) yield* stripInSteps(s.strips[i], s.format, s.film, r, p.w / SHAPES[s.format].w);
}
