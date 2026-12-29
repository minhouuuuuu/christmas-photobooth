import { ORNAMENTS } from './frames';
import { TEXTURES } from './textures';
import { PATTERNS } from './patterns';
import type { Background } from './schema';
import { isSilhouette, SILHOUETTE_IDS, SILHOUETTES } from './silhouettes';

export const STICKER_IDS: string[] = [...SILHOUETTE_IDS, ...Object.keys(ORNAMENTS)];
export const ratioSticker = (id: string) => { const s = isSilhouette(id) ? SILHOUETTES[id] : ORNAMENTS[id]; return s ? (s.h ?? 100) / (s.w ?? 100) : 1; };

export const CREAM = '#F6F2E6', BLUE = '#3A5C9B', RED = '#9A2F22';
/** Perceived lightness, from 0 to 1. */
export const lightness = (hex: string) => { const [r, v, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.299 * r + 0.587 * v + 0.114 * b; };
/** Colour of a sticker that has not chosen one: the one that stands out on this background. */
export function autoColor(f: Background): string {
  if (f.kind === 'pattern') return PATTERNS[f.id].ink;
  if (f.kind === 'texture') return f.id === 'giay-diep' ? RED : TEXTURES[f.id].light ? BLUE : CREAM;      // the red of folk prints, on their paper
  if (f.kind === 'color') return lightness(f.id) < 0.6 ? CREAM : f.id === '#E9AFB4' ? RED : BLUE;
  return CREAM;
}
