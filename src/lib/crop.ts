// Cropping an image that fills a box of any proportions: the same setting holds for the screen, a story or a square.
/** `x` and `y`: 0 shows the left or top edge, 1 the right or bottom edge. `zoom`: 1 just covers the box. */
export type Placement = { x: number; y: number; zoom: number };
export const CENTER: Placement = { x: 0.5, y: 0.5, zoom: 1 };
export const ZOOM_MAX = 4;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The part of the image to show, in image pixels. `ratio`: width / height of the box. */
export function cutOut(iw: number, ih: number, ratio: number, { x, y, zoom }: Placement) {
  const w = Math.min(iw, ih * ratio) / zoom, h = w / ratio;
  return { x: (iw - w) * x, y: (ih - h) * y, w, h };
}
/** Moves the image by `dx`, `dy` pixels in a box `width` wide, and enlarges it by `k` around the point (`px`, `py`) of the box. */
export function moveCrop(iw: number, ih: number, ratio: number, c: Placement, width: number, { dx = 0, dy = 0, k = 1, px = 0.5, py = 0.5 }): Placement {
  const a = cutOut(iw, ih, ratio, c), zoom = clamp(c.zoom * k, 1, ZOOM_MAX), b = cutOut(iw, ih, ratio, { ...c, zoom }), e = b.w / width;
  const x = a.x + a.w * px - b.w * px - dx * e, y = a.y + a.h * py - b.h * py - dy * e;
  return { zoom, x: iw - b.w > 0.5 ? clamp(x / (iw - b.w), 0, 1) : 0.5, y: ih - b.h > 0.5 ? clamp(y / (ih - b.h), 0, 1) : 0.5 };
}
/** Photos keep their crop by its centre, from 0 to 1 in the image. */
export function fromCenter(iw: number, ih: number, ratio: number, c: Placement): Placement {
  const { w, h } = cutOut(iw, ih, ratio, c), pos = (m: number, l: number, v: number) => (l - m > 0.5 ? clamp((v * l - m / 2) / (l - m), 0, 1) : 0.5);
  return { x: pos(w, iw, c.x), y: pos(h, ih, c.y), zoom: c.zoom };
}
export function toCenter(iw: number, ih: number, ratio: number, p: Placement): Placement { const d = cutOut(iw, ih, ratio, p); return { x: (d.x + d.w / 2) / iw, y: (d.y + d.h / 2) / ih, zoom: p.zoom }; }
/** The same crop for an `img` tag in `object-fit: cover`. */
export const cropStyle = ({ x, y, zoom }: Placement) => ({ objectPosition: `${x * 100}% ${y * 100}%`, transformOrigin: `${x * 100}% ${y * 100}%`, transform: zoom === 1 ? undefined : `scale(${zoom})` });
