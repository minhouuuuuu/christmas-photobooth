import { emplacements, FORMATS } from './formats';
import type { Rect } from './gestes';
import type { Scene } from './schema';

const TOILES = { '4:5': [2160, 2700], '9:16': [2160, 3840], '1:1': [2160, 2160] } as const;
/** Taille d'export, en pixels. Toujours sous les 16 millions de pixels d'iOS. */
export function toile(s: Pick<Scene, 'canvas' | 'format' | 'strips'>): [number, number] {
  if (s.canvas !== 'alone') return [...TOILES[s.canvas]];
  const f = FORMATS[s.format], n = s.strips.length; return [n * f.w + (n - 1) * 60 + 200, f.h + 200];
}
export type Place = { x: number; y: number; w: number; h: number; a: number };       // centre, taille, angle

/** Où se pose chaque bande, en pixels d'export. */
export function places(s: Pick<Scene, 'canvas' | 'format' | 'strips' | 'layout'>): Place[] {
  const [W, H] = toile(s), f = FORMATS[s.format], r = f.w / f.h, n = s.strips.length;
  if (s.canvas === 'alone') return s.strips.map((_, i) => ({ x: 100 + f.w / 2 + i * (f.w + 60), y: H / 2, w: f.w, h: f.h, a: 0 }));
  if (n === 1) { const h = Math.min(H * 0.88, (W * 0.8) / r), a = s.layout === 'tilted' ? -0.075 : 0; return [{ x: W / 2, y: H / 2, w: h * r * (a ? 0.96 : 1), h: h * (a ? 0.96 : 1), a }]; }
  const h = Math.min(H * 0.87, (W * 0.4) / r), w = h * r;
  if (s.layout === 'crossed') return [{ x: W / 2 - w * 0.12, y: H / 2, w: w * 0.94, h: h * 0.94, a: 0.2 }, { x: W / 2 + w * 0.12, y: H / 2, w: w * 0.94, h: h * 0.94, a: -0.17 }];
  if (s.layout === 'fan') return [{ x: W / 2 - w * 0.6, y: H / 2, w: w * 0.95, h: h * 0.95, a: -0.12 }, { x: W / 2 + w * 0.6, y: H / 2, w: w * 0.95, h: h * 0.95, a: 0.12 }];
  return [{ x: W / 2 - w * 0.56, y: H / 2 - H * 0.008, w, h, a: -0.026 }, { x: W / 2 + w * 0.56, y: H / 2 + H * 0.008, w, h, a: 0.022 }];
}

/** Zones où aucun sticker automatique ne se pose : le cœur de chaque photo, là où sont les visages. Coordonnées de 0 à 1. */
export function visages(s: Pick<Scene, 'canvas' | 'format' | 'strips' | 'layout'>): Rect[] {
  const [W, H] = toile(s), f = FORMATS[s.format];
  return places(s).flatMap((p) => emplacements(s.format).map((e) => {
    const k = p.w / f.w, pts = [[0.08, 0], [0.92, 0], [0.92, 0.88], [0.08, 0.88]].map(([u, v]) => { const x = (e.x + e.w * u - f.w / 2) * k, y = (e.y + e.h * v - f.h / 2) * k; return [p.x + x * Math.cos(p.a) - y * Math.sin(p.a), p.y + x * Math.sin(p.a) + y * Math.cos(p.a)]; });
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys);
    return { x: x / W, y: y / H, w: (Math.max(...xs) - x) / W, h: (Math.max(...ys) - y) / H };
  }));
}
