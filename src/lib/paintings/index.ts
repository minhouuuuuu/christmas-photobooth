import { SEASON } from '@/config';
import blurs from './blurs.json';

/** The orchards in bloom open the list at Tết, the two winter streets close it. At Christmas, it is the other way round. */
const WINTER = ['bg-5', 'bg-6'] as const, ORCHARDS = ['bg-14', 'bg-13', 'bg-15'] as const, ALWAYS = ['bg-7', 'bg-8', 'bg-9', 'bg-10', 'bg-11', 'bg-12'] as const, START = ['bg-3', 'bg-4', 'bg-1', 'bg-2'] as const;
export const ORDER = SEASON === 'tet' ? ([...ORCHARDS, ...START, ...ALWAYS, ...WINTER] as const) : ([...START, ...WINTER, ...ALWAYS, ...ORCHARDS] as const);
export type PaintingId = (typeof ORDER)[number];
export type Painting = {
  id: PaintingId; artist: string; title: string; date: string; museum: 'nga' | 'met';
  mobile: string; desktop: string;      // object-position
  accent: string;                      // selection and links, AA contrast on --paper
};

export const MUSEUMS = { nga: 'National Gallery of Art, Washington', met: 'The Metropolitan Museum of Art, New York' };
export const PAINTINGS: Record<PaintingId, Painting> = {
  'bg-1': { id: 'bg-1', artist: 'Claude Monet', title: 'The Seine at Giverny', date: '1897', museum: 'nga', mobile: '70% 50%', desktop: '50% 50%', accent: '#2F5D6B' },
  'bg-2': { id: 'bg-2', artist: 'Auguste Renoir', title: 'Oarsmen at Chatou', date: '1879', museum: 'nga', mobile: '40% 50%', desktop: '50% 45%', accent: '#2B5C93' },
  'bg-3': { id: 'bg-3', artist: 'Claude Monet', title: 'Argenteuil', date: 'c. 1872', museum: 'nga', mobile: '80% 60%', desktop: '50% 75%', accent: '#326384' },
  'bg-4': { id: 'bg-4', artist: 'Claude Monet', title: "The Artist's Garden in Argenteuil (A Corner of the Garden with Dahlias)", date: '1873', museum: 'nga', mobile: '47% 50%', desktop: '50% 50%', accent: '#8A2B1F' },
  'bg-5': { id: 'bg-5', artist: 'Alfred Sisley', title: 'Rue Eugène Moussoir at Moret: Winter', date: '1891', museum: 'met', mobile: '30% 50%', desktop: '50% 80%', accent: '#3F5A7A' },
  'bg-6': { id: 'bg-6', artist: 'Camille Pissarro', title: 'The Boulevard Montmartre on a Winter Morning', date: '1897', museum: 'met', mobile: '55% 50%', desktop: '50% 60%', accent: '#5F4A3A' },
  'bg-7': { id: 'bg-7', artist: 'Vincent van Gogh', title: 'Wheat Field with Cypresses', date: '1889', museum: 'met', mobile: '78% 50%', desktop: '50% 60%', accent: '#2F6B4A' },
  'bg-8': { id: 'bg-8', artist: 'Édouard Manet', title: 'The Monet Family in Their Garden at Argenteuil', date: '1874', museum: 'met', mobile: '12% 50%', desktop: '50% 40%', accent: '#2F6244' },
  'bg-9': { id: 'bg-9', artist: 'Vincent van Gogh', title: 'Irises', date: '1890', museum: 'met', mobile: '45% 50%', desktop: '50% 35%', accent: '#3A5C9B' },
  'bg-10': { id: 'bg-10', artist: 'Vincent van Gogh', title: 'Roses', date: '1890', museum: 'met', mobile: '50% 40%', desktop: '50% 30%', accent: '#2F6B4E' },
  'bg-11': { id: 'bg-11', artist: 'Vincent van Gogh', title: 'Oleanders', date: '1888', museum: 'met', mobile: '50% 50%', desktop: '50% 35%', accent: '#5A6512' },
  'bg-12': { id: 'bg-12', artist: 'Katsushika Hokusai', title: 'Under the Wave off Kanagawa', date: 'c. 1830-32', museum: 'met', mobile: '28% 50%', desktop: '50% 60%', accent: '#1F4B7A' },
  // for Tết: a real peach branch, then two orchards in bloom. Pissarro's orchard is on the home screen: the booth stands on its earth, and the peach branch stands out against the sky
  'bg-13': { id: 'bg-13', artist: 'John William Hill', title: 'Peach Blossoms', date: '1874', museum: 'met', mobile: '0% 50%', desktop: '50% 22%', accent: '#96304A' },
  'bg-14': { id: 'bg-14', artist: 'Camille Pissarro', title: 'Orchard in Bloom, Louveciennes', date: '1872', museum: 'nga', mobile: '30% 50%', desktop: '50% 60%', accent: '#2C5F8C' },
  'bg-15': { id: 'bg-15', artist: 'Vincent van Gogh', title: 'The Flowering Orchard', date: '1888', museum: 'met', mobile: '60% 50%', desktop: '50% 12%', accent: '#3F6230' },
};
/** The home painting as long as the person has not chosen one. It follows the season. */
export const HOME: PaintingId = SEASON === 'tet' ? 'bg-14' : 'bg-3';
/** The works the preloader's characters come from, cut out by scripts/cutouts.mjs. National Gallery of Art. */
export const PRELUDE = [
  ['Master of the Saint Lucy Legend', 'Mary, Queen of Heaven', 'c. 1485-1500'],
  ['Sandro Botticelli', 'Portrait of a Youth', 'c. 1482-85'],
  ['Agnolo Bronzino', 'Eleonora di Toledo', 'c. 1560'],
  ['Rogier van der Weyden', 'Portrait of a Lady', 'c. 1460'],
  ['Raphael', 'Bindo Altoviti', 'c. 1515'],
] as const;
export const WIDTHS = [900, 1600, 2560] as const;
export const blur = (id: PaintingId) => blurs[id];
export const source = (id: PaintingId, width: (typeof WIDTHS)[number], format: 'avif' | 'webp') => `/paintings/opt/${id}-${width}.${format}`;
/** Square 192 px thumbnail, for the lists of choices. */
export const thumb = (id: PaintingId) => `/paintings/opt/${id}-mini.webp`;
export const srcset = (id: PaintingId, format: 'avif' | 'webp') => WIDTHS.map((l) => `${source(id, l, format)} ${l}w`).join(', ');
