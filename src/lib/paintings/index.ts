import { SAISON } from '@/config';
import flous from './flous.json';

/** Les vergers en fleurs ouvrent la liste au Tết, les deux rues d'hiver la ferment. À Noël, c'est l'inverse. */
const HIVER = ['bg-5', 'bg-6'] as const, VERGERS = ['bg-14', 'bg-13', 'bg-15'] as const, TOUJOURS = ['bg-7', 'bg-8', 'bg-9', 'bg-10', 'bg-11', 'bg-12'] as const, DEBUT = ['bg-3', 'bg-4', 'bg-1', 'bg-2'] as const;
export const ORDRE = SAISON === 'tet' ? ([...VERGERS, ...DEBUT, ...TOUJOURS, ...HIVER] as const) : ([...DEBUT, ...HIVER, ...TOUJOURS, ...VERGERS] as const);
export type TableauId = (typeof ORDRE)[number];
export type Tableau = {
  id: TableauId; artiste: string; titre: string; date: string; musee: 'nga' | 'met';
  mobile: string; bureau: string;      // object-position
  accent: string;                      // sélection et liens, contraste AA sur --papier
};

export const MUSEES = { nga: 'National Gallery of Art, Washington', met: 'The Metropolitan Museum of Art, New York' };
export const TABLEAUX: Record<TableauId, Tableau> = {
  'bg-1': { id: 'bg-1', artiste: 'Claude Monet', titre: 'The Seine at Giverny', date: '1897', musee: 'nga', mobile: '70% 50%', bureau: '50% 50%', accent: '#2F5D6B' },
  'bg-2': { id: 'bg-2', artiste: 'Auguste Renoir', titre: 'Oarsmen at Chatou', date: '1879', musee: 'nga', mobile: '40% 50%', bureau: '50% 45%', accent: '#2B5C93' },
  'bg-3': { id: 'bg-3', artiste: 'Claude Monet', titre: 'Argenteuil', date: 'c. 1872', musee: 'nga', mobile: '80% 60%', bureau: '50% 75%', accent: '#326384' },
  'bg-4': { id: 'bg-4', artiste: 'Claude Monet', titre: "The Artist's Garden in Argenteuil (A Corner of the Garden with Dahlias)", date: '1873', musee: 'nga', mobile: '47% 50%', bureau: '50% 50%', accent: '#8A2B1F' },
  'bg-5': { id: 'bg-5', artiste: 'Alfred Sisley', titre: 'Rue Eugène Moussoir at Moret: Winter', date: '1891', musee: 'met', mobile: '30% 50%', bureau: '50% 80%', accent: '#3F5A7A' },
  'bg-6': { id: 'bg-6', artiste: 'Camille Pissarro', titre: 'The Boulevard Montmartre on a Winter Morning', date: '1897', musee: 'met', mobile: '55% 50%', bureau: '50% 60%', accent: '#5F4A3A' },
  'bg-7': { id: 'bg-7', artiste: 'Vincent van Gogh', titre: 'Wheat Field with Cypresses', date: '1889', musee: 'met', mobile: '78% 50%', bureau: '50% 60%', accent: '#2F6B4A' },
  'bg-8': { id: 'bg-8', artiste: 'Édouard Manet', titre: 'The Monet Family in Their Garden at Argenteuil', date: '1874', musee: 'met', mobile: '12% 50%', bureau: '50% 40%', accent: '#2F6244' },
  'bg-9': { id: 'bg-9', artiste: 'Vincent van Gogh', titre: 'Irises', date: '1890', musee: 'met', mobile: '45% 50%', bureau: '50% 35%', accent: '#3A5C9B' },
  'bg-10': { id: 'bg-10', artiste: 'Vincent van Gogh', titre: 'Roses', date: '1890', musee: 'met', mobile: '50% 40%', bureau: '50% 30%', accent: '#2F6B4E' },
  'bg-11': { id: 'bg-11', artiste: 'Vincent van Gogh', titre: 'Oleanders', date: '1888', musee: 'met', mobile: '50% 50%', bureau: '50% 35%', accent: '#5A6512' },
  'bg-12': { id: 'bg-12', artiste: 'Katsushika Hokusai', titre: 'Under the Wave off Kanagawa', date: 'c. 1830-32', musee: 'met', mobile: '28% 50%', bureau: '50% 60%', accent: '#1F4B7A' },
  // pour le Tết : une vraie branche de pêcher, puis deux vergers en fleurs. Le verger de Pissarro est à l'accueil : la cabine y est posée sur la terre, et la branche de pêcher s'y détache du ciel
  'bg-13': { id: 'bg-13', artiste: 'John William Hill', titre: 'Peach Blossoms', date: '1874', musee: 'met', mobile: '0% 50%', bureau: '50% 22%', accent: '#96304A' },
  'bg-14': { id: 'bg-14', artiste: 'Camille Pissarro', titre: 'Orchard in Bloom, Louveciennes', date: '1872', musee: 'nga', mobile: '30% 50%', bureau: '50% 60%', accent: '#2C5F8C' },
  'bg-15': { id: 'bg-15', artiste: 'Vincent van Gogh', titre: 'The Flowering Orchard', date: '1888', musee: 'met', mobile: '60% 50%', bureau: '50% 12%', accent: '#3F6230' },
};
/** Le tableau de l'accueil tant que la personne n'en a pas choisi un. Il suit la saison. */
export const ACCUEIL: TableauId = SAISON === 'tet' ? 'bg-14' : 'bg-3';
/** Les œuvres d'où viennent les personnages du préchargement, découpés par scripts/decoupes.mjs. National Gallery of Art. */
export const PRELUDE = [
  ['Master of the Saint Lucy Legend', 'Mary, Queen of Heaven', 'c. 1485-1500'],
  ['Sandro Botticelli', 'Portrait of a Youth', 'c. 1482-85'],
  ['Agnolo Bronzino', 'Eleonora di Toledo', 'c. 1560'],
  ['Rogier van der Weyden', 'Portrait of a Lady', 'c. 1460'],
  ['Raphael', 'Bindo Altoviti', 'c. 1515'],
] as const;
export const LARGEURS = [900, 1600, 2560] as const;
export const flou = (id: TableauId) => flous[id];
export const source = (id: TableauId, largeur: (typeof LARGEURS)[number], format: 'avif' | 'webp') => `/paintings/opt/${id}-${largeur}.${format}`;
/** Vignette carrée de 192 px, pour les listes de choix. */
export const mini = (id: TableauId) => `/paintings/opt/${id}-mini.webp`;
export const srcset = (id: TableauId, format: 'avif' | 'webp') => LARGEURS.map((l) => `${source(id, l, format)} ${l}w`).join(', ');
