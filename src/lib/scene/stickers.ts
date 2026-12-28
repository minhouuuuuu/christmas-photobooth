import { ORNEMENTS } from './cadres';
import { MATIERES } from './matieres';
import { MOTIFS } from './motifs';
import type { Fond } from './schema';
import { estSilhouette, SILHOUETTE_IDS, SILHOUETTES } from './silhouettes';

export const STICKER_IDS: string[] = [...SILHOUETTE_IDS, ...Object.keys(ORNEMENTS)];
export const ratioSticker = (id: string) => { const s = estSilhouette(id) ? SILHOUETTES[id] : ORNEMENTS[id]; return s ? (s.h ?? 100) / (s.w ?? 100) : 1; };

export const CREME = '#F6F2E6', BLEU = '#3A5C9B', ROUGE = '#9A2F22';
/** Clarté perçue, de 0 à 1. */
export const clarte = (hex: string) => { const [r, v, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.299 * r + 0.587 * v + 0.114 * b; };
/** Couleur d'un sticker qui n'en a pas choisi : celle qui ressort sur ce fond. */
export function couleurAuto(f: Fond): string {
  if (f.kind === 'pattern') return MOTIFS[f.id].encre;
  if (f.kind === 'texture') return f.id === 'giay-diep' ? ROUGE : MATIERES[f.id].clair ? BLEU : CREME;      // le rouge des estampes, sur leur papier
  if (f.kind === 'color') return clarte(f.id) < 0.6 ? CREME : f.id === '#E9AFB4' ? ROUGE : BLEU;
  return CREME;
}
