import { PALETTE } from '@/lib/skins/skins';
import type { Side } from './packet';

/** A half is a 2:3 portrait, the whole photo stays in 4:3. */
export const HALF = [640, 960] as const;
export const opposite = (c: Side): Side => (c === 'left' ? 'right' : 'left');
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; return [c, x] as const; };

/** The absent person's place: a silhouette on a plain background, in the given box. */
export function silhouette(x: CanvasRenderingContext2D, l: number, w: number, h: number) {
  x.save(); x.beginPath(); x.rect(l, 0, w, h); x.clip(); x.fillStyle = '#D9D2C1'; x.fillRect(l, 0, w, h); x.fillStyle = '#BDB49E';
  const m = l + w / 2; x.beginPath(); x.ellipse(m, h * 0.42, w * 0.19, w * 0.235, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(m, h * 1.02, w * 0.4, h * 0.36, 0, 0, 7); x.fill(); x.restore();
}
/** Joins the two halves into one photo. Without the other, their place stays marked. */
export function joinHalves(mine: CanvasImageSource, other: CanvasImageSource | null, side: Side): HTMLCanvasElement {
  const [w, h] = HALF, [c, x] = canvas(2 * w, h), l = side === 'left' ? 0 : w; x.fillStyle = PALETTE.cloud; x.fillRect(0, 0, 2 * w, h);
  if (other) x.drawImage(other, w - l, 0, w, h); else silhouette(x, w - l, w, h); x.drawImage(mine, l, 0, w, h); return c;
}
export function extract(image: CanvasImageSource, side: Side): HTMLCanvasElement { const [w, h] = HALF, [c, x] = canvas(w, h); x.drawImage(image, side === 'left' ? 0 : w, 0, w, h, 0, 0, w, h); return c; }
