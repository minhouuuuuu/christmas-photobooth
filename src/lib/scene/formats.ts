export type FormatId = 'pair4' | 'strip4' | 'strip3' | 'sheet6';
export type Format = {
  w: number; h: number; photo: [number, number]; colonnes: number; parBande: number; bandes: number;
  marge: number; entreX: number; entreY: number; bas: number;
};
// Deux fois 300 DPI : une bande de 2 × 6 pouces fait 1200 × 3600
export const FORMATS: Record<FormatId, Format> = {
  pair4: { w: 1200, h: 3600, photo: [1056, 792], colonnes: 1, parBande: 4, bandes: 2, marge: 72, entreX: 0, entreY: 36, bas: 252 },
  strip4: { w: 1200, h: 3600, photo: [1056, 792], colonnes: 1, parBande: 4, bandes: 1, marge: 72, entreX: 0, entreY: 36, bas: 252 },
  strip3: { w: 1200, h: 3600, photo: [1056, 1056], colonnes: 1, parBande: 3, bandes: 1, marge: 72, entreX: 0, entreY: 54, bas: 252 },
  sheet6: { w: 2400, h: 3600, photo: [1092, 1092], colonnes: 2, parBande: 6, bandes: 1, marge: 72, entreX: 72, entreY: 36, bas: 180 },
};
export const nombre = (id: FormatId) => FORMATS[id].parBande * FORMATS[id].bandes;

export function emplacements(id: FormatId) {
  const f = FORMATS[id], [w, h] = f.photo;
  return Array.from({ length: f.parBande }, (_, i) => ({ x: f.marge + (i % f.colonnes) * (w + f.entreX), y: f.marge + Math.floor(i / f.colonnes) * (h + f.entreY), w, h }));
}
/** Format le plus proche du nombre de photos importées. */
export const formatPour = (n: number): FormatId => (n >= 8 ? 'pair4' : n >= 6 ? 'sheet6' : n === 3 ? 'strip3' : 'strip4');
