import { spots, SHAPES } from './formats';
import type { Rect } from './gestures';
import type { Scene } from './schema';

const CANVASES = { '4:5': [2160, 2700], '9:16': [2160, 3840], '1:1': [2160, 2160] } as const;
/** Export size, in pixels. Always under iOS's 16 million pixels. */
export function canvasSize(s: Pick<Scene, 'canvas' | 'format' | 'strips'>): [number, number] {
  if (s.canvas !== 'alone') return [...CANVASES[s.canvas]];
  const f = SHAPES[s.format], n = s.strips.length; return isWide(s) ? [f.w + 200, n * f.h + (n - 1) * 60 + 200] : [n * f.w + (n - 1) * 60 + 200, f.h + 200];
}
/** A shape wider than tall: two strips are laid one above the other. */
const isWide = (s: Pick<Scene, 'format'>) => SHAPES[s.format].w > SHAPES[s.format].h;
export type Place = { x: number; y: number; w: number; h: number; a: number };       // centre, size, angle

/** Where each strip is laid, in export pixels. */
export function places(s: Pick<Scene, 'canvas' | 'format' | 'strips' | 'layout'>): Place[] {
  const [W, H] = canvasSize(s), r = SHAPES[s.format].w / SHAPES[s.format].h, l = layoutPlaces(s);
  return s.canvas === 'alone' ? l : l.map((p, i) => { const q = s.strips[i].pose; return q ? { x: q.x * W, y: q.y * H, w: q.scale * W, h: (q.scale * W) / r, a: q.rotation } : p; });
}
/** The strips from back to front. */
export const stackOrder = (s: Pick<Scene, 'strips' | 'front'>) => s.strips.map((_, i) => i).sort((a, b) => Number(a === s.front) - Number(b === s.front));
/** What the chosen layout gives, before a strip is moved by hand. */
function layoutPlaces(s: Pick<Scene, 'canvas' | 'format' | 'strips' | 'layout'>): Place[] {
  const [W, H] = canvasSize(s), f = SHAPES[s.format], r = f.w / f.h, n = s.strips.length;
  if (isWide(s)) return stacked(s, W, H, r);
  if (s.canvas === 'alone') return s.strips.map((_, i) => ({ x: 100 + f.w / 2 + i * (f.w + 60), y: H / 2, w: f.w, h: f.h, a: 0 }));
  if (n === 1) { const h = Math.min(H * 0.88, (W * 0.8) / r), a = s.layout === 'tilted' ? -0.075 : 0; return [{ x: W / 2, y: H / 2, w: h * r * (a ? 0.96 : 1), h: h * (a ? 0.96 : 1), a }]; }
  const h = Math.min(H * 0.87, (W * 0.4) / r), w = h * r;
  if (s.layout === 'crossed') return [{ x: W / 2 - w * 0.12, y: H / 2, w: w * 0.94, h: h * 0.94, a: 0.2 }, { x: W / 2 + w * 0.12, y: H / 2, w: w * 0.94, h: h * 0.94, a: -0.17 }];
  if (s.layout === 'fan') return [{ x: W / 2 - w * 0.6, y: H / 2, w: w * 0.95, h: h * 0.95, a: -0.12 }, { x: W / 2 + w * 0.6, y: H / 2, w: w * 0.95, h: h * 0.95, a: 0.12 }];
  return [{ x: W / 2 - w * 0.56, y: H / 2 - H * 0.008, w, h, a: -0.026 }, { x: W / 2 + w * 0.56, y: H / 2 + H * 0.008, w, h, a: 0.022 }];
}

/** The lying shapes: one in the middle, or two one above the other. */
function stacked(s: Pick<Scene, 'canvas' | 'format' | 'strips' | 'layout'>, W: number, H: number, r: number): Place[] {
  const n = s.strips.length, f = SHAPES[s.format];
  if (s.canvas === 'alone') return s.strips.map((_, i) => ({ x: W / 2, y: 100 + f.h / 2 + i * (f.h + 60), w: f.w, h: f.h, a: 0 }));
  const leaning = s.layout === 'tilted' || s.layout === 'crossed', w = Math.min(W * (leaning ? 0.88 : 0.9), H * (n === 2 ? 0.41 : 0.84) * r), h = w / r;
  if (n === 1) return [{ x: W / 2, y: H / 2, w, h, a: s.layout === 'tilted' ? -0.05 : 0 }];
  if (s.layout === 'crossed') return [{ x: W / 2, y: H / 2 - h * 0.42, w: w * 0.96, h: h * 0.96, a: -0.1 }, { x: W / 2, y: H / 2 + h * 0.42, w: w * 0.96, h: h * 0.96, a: 0.08 }];
  if (s.layout === 'fan') return [{ x: W / 2 - W * 0.02, y: H / 2 - h * 0.54, w: w * 0.92, h: h * 0.92, a: -0.06 }, { x: W / 2 + W * 0.02, y: H / 2 + h * 0.54, w: w * 0.92, h: h * 0.92, a: 0.06 }];
  return [{ x: W / 2 - W * 0.006, y: H / 2 - h * 0.54, w, h, a: -0.018 }, { x: W / 2 + W * 0.006, y: H / 2 + h * 0.54, w, h, a: 0.014 }];
}

type Views = Pick<Scene, 'canvas' | 'format' | 'strips' | 'layout'>;
/** Rectangles of a strip, in strip pixels, brought onto the canvas tilt included. Coordinates from 0 to 1. */
function toCanvas(s: Views, zones: Rect[]): Rect[] {
  const [W, H] = canvasSize(s), f = SHAPES[s.format];
  return places(s).flatMap((p) => zones.map((z) => {
    const k = p.w / f.w, pts = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => { const x = (z.x + z.w * u - f.w / 2) * k, y = (z.y + z.h * v - f.h / 2) * k; return [p.x + x * Math.cos(p.a) - y * Math.sin(p.a), p.y + x * Math.sin(p.a) + y * Math.cos(p.a)]; });
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys);
    return { x: x / W, y: y / H, w: (Math.max(...xs) - x) / W, h: (Math.max(...ys) - y) / H };
  }));
}
/** Areas where no automatic sticker lands: the heart of each photo, where the faces are. */
export const faces = (s: Views) => toCanvas(s, spots(s.format).map((e) => ({ x: e.x + e.w * 0.08, y: e.y, w: e.w * 0.84, h: e.h * 0.88 })));
/** Same protection for the caption: it is often a name or a date. */
export const captions = (s: Views) => { const f = SHAPES[s.format]; return toCanvas(s, [{ x: f.w * 0.1, y: f.h - f.bottom * 0.85, w: f.w * 0.8, h: f.bottom * 0.7 }]); };
