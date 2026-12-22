import { PALETTE } from '@/lib/skins/skins';
import type { Cote } from './paquet';

/** Une moitié est un portrait 2:3, la photo entière reste en 4:3. */
export const MOITIE = [640, 960] as const;
export const enFace = (c: Cote): Cote => (c === 'gauche' ? 'droite' : 'gauche');
const toile = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; return [c, x] as const; };

/** La place de l'absent : une silhouette sur un fond uni, dans la boîte donnée. */
export function silhouette(x: CanvasRenderingContext2D, l: number, w: number, h: number) {
  x.save(); x.beginPath(); x.rect(l, 0, w, h); x.clip(); x.fillStyle = '#D9D2C1'; x.fillRect(l, 0, w, h); x.fillStyle = '#BDB49E';
  const m = l + w / 2; x.beginPath(); x.ellipse(m, h * 0.42, w * 0.19, w * 0.235, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(m, h * 1.02, w * 0.4, h * 0.36, 0, 0, 7); x.fill(); x.restore();
}
/** Réunit les deux moitiés en une photo. Sans l'autre, sa place reste marquée. */
export function assembler(moi: CanvasImageSource, autre: CanvasImageSource | null, cote: Cote): HTMLCanvasElement {
  const [w, h] = MOITIE, [c, x] = toile(2 * w, h), l = cote === 'gauche' ? 0 : w; x.fillStyle = PALETTE.nuage; x.fillRect(0, 0, 2 * w, h);
  if (autre) x.drawImage(autre, w - l, 0, w, h); else silhouette(x, w - l, w, h); x.drawImage(moi, l, 0, w, h); return c;
}
export function extraire(image: CanvasImageSource, cote: Cote): HTMLCanvasElement { const [w, h] = MOITIE, [c, x] = toile(w, h); x.drawImage(image, cote === 'gauche' ? 0 : w, 0, w, h, 0, 0, w, h); return c; }
