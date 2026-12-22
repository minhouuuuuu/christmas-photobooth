import flous from './flous.json';

export type TableauId = 'bg-1' | 'bg-2' | 'bg-3' | 'bg-4';
export type Tableau = {
  id: TableauId; artiste: string; titre: string; date: string;
  mobile: string; bureau: string;      // object-position
  accent: string;                      // sélection et liens, contraste AA sur --papier
};

export const TABLEAUX: Record<TableauId, Tableau> = {
  'bg-1': { id: 'bg-1', artiste: 'Claude Monet', titre: 'The Seine at Giverny', date: '1897', mobile: '70% 50%', bureau: '50% 50%', accent: '#2F5D6B' },
  'bg-2': { id: 'bg-2', artiste: 'Auguste Renoir', titre: 'Oarsmen at Chatou', date: '1879', mobile: '40% 50%', bureau: '50% 45%', accent: '#2B5C93' },
  'bg-3': { id: 'bg-3', artiste: 'Claude Monet', titre: 'Argenteuil', date: 'c. 1872', mobile: '80% 60%', bureau: '50% 75%', accent: '#326384' },
  'bg-4': { id: 'bg-4', artiste: 'Claude Monet', titre: "The Artist's Garden in Argenteuil (A Corner of the Garden with Dahlias)", date: '1873', mobile: '47% 50%', bureau: '50% 50%', accent: '#8A2B1F' },
};
export const ORDRE: TableauId[] = ['bg-3', 'bg-4', 'bg-1', 'bg-2'];
export const LARGEURS = [900, 1600, 2560] as const;
export const suivant = (id: TableauId) => ORDRE[(ORDRE.indexOf(id) + 1) % ORDRE.length];
export const flou = (id: TableauId) => flous[id];
export const source = (id: TableauId, largeur: (typeof LARGEURS)[number], format: 'avif' | 'webp') => `/paintings/opt/${id}-${largeur}.${format}`;
export const srcset = (id: TableauId, format: 'avif' | 'webp') => LARGEURS.map((l) => `${source(id, l, format)} ${l}w`).join(', ');
