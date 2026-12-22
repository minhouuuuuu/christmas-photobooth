import { tirer, type Photo } from '@/lib/film/film';
import type { ReglageFilm } from '@/lib/film/presets';
import { emplacements, FORMATS, type FormatId } from './formats';

export type StyleBande = { papier: string; encre: string; police: string };

/** Dessine une bande. `echelle` 1 : taille d'impression. Même résultat à l'écran et à l'export. */
export function dessinerBande(format: FormatId, photos: Photo[], film: ReglageFilm, legende: string, style: StyleBande, echelle = 1) {
  const f = FORMATS[format], cv = document.createElement('canvas'), e = echelle;
  cv.width = Math.round(f.w * e); cv.height = Math.round(f.h * e);
  const c = cv.getContext('2d')!; c.fillStyle = style.papier; c.fillRect(0, 0, cv.width, cv.height);
  emplacements(format).forEach((r, i) => { const p = photos[i]; if (p) c.drawImage(tirer(p, film, Math.round(r.w * e), Math.round(r.h * e)), Math.round(r.x * e), Math.round(r.y * e)); });
  let t = 58 * e; c.fillStyle = style.encre; c.textAlign = 'center'; c.textBaseline = 'middle';
  do { c.font = `${t}px "${style.police}", monospace`; t -= 1 * e; } while (c.measureText(legende).width > (f.w - 2 * f.marge) * e && t > 8 * e);
  c.fillText(legende, cv.width / 2, (f.h - f.bas * 0.52) * e);
  return cv;
}
