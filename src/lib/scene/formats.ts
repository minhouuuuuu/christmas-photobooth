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

/** Le sens de la bande : en hauteur, en largeur, ou en carré de deux sur deux. Se choisit à la décoration, après l'impression. */
export type Sens = 'haut' | 'large' | 'carre';
export type FormeId = FormatId | `${FormatId}-${'large' | 'carre'}`;
export const sensDe = (id: FormeId): Sens => (id.endsWith('-large') ? 'large' : id.endsWith('-carre') ? 'carre' : 'haut');
export const formatDe = (id: FormeId) => id.split('-')[0] as FormatId;
export const tourner = (id: FormeId, sens: Sens): FormeId => (sens === 'haut' ? formatDe(id) : `${formatDe(id)}-${sens}`);
export const sensPossibles = (id: FormeId): Sens[] => (FORMATS[formatDe(id)].parBande === 4 ? ['haut', 'large', 'carre'] : ['haut', 'large']);
/** Mêmes photos, mêmes marges, autre nombre de colonnes. */
function deployer(id: FormatId, colonnes: number): Format {
  const f = FORMATS[id], [w, h] = f.photo, e = Math.max(f.entreX, f.entreY), rangs = Math.ceil(f.parBande / colonnes);
  return { ...f, colonnes, entreX: e, entreY: e, w: 2 * f.marge + colonnes * w + (colonnes - 1) * e, h: f.marge + rangs * h + (rangs - 1) * e + f.bas };
}
const COLONNES = { pair4: 4, strip4: 4, strip3: 3, sheet6: 3 };
export const FORMES = Object.fromEntries((Object.keys(FORMATS) as FormatId[]).flatMap((id) => [[id, FORMATS[id]], [`${id}-large`, deployer(id, COLONNES[id])], [`${id}-carre`, deployer(id, 2)]])) as Record<FormeId, Format>;
export const FORME_IDS = Object.keys(FORMES) as [FormeId, ...FormeId[]];

export function emplacements(id: FormeId) {
  const f = FORMES[id], [w, h] = f.photo;
  return Array.from({ length: f.parBande }, (_, i) => ({ x: f.marge + (i % f.colonnes) * (w + f.entreX), y: f.marge + Math.floor(i / f.colonnes) * (h + f.entreY), w, h }));
}
/** Format le plus proche du nombre de photos importées. */
export const formatPour = (n: number): FormatId => (n >= 8 ? 'pair4' : n >= 6 ? 'sheet6' : n === 3 ? 'strip3' : 'strip4');
