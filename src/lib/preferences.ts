import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ACCUEIL, type TableauId } from './paintings';

export const LANGUES = ['vi', 'fr', 'en'] as const;
export type Langue = (typeof LANGUES)[number];

type Preferences = {
  langue: Langue; muet: boolean; tableau: TableauId;
  choisi: boolean;                          // la personne a choisi son décor : il la suit sur tous les écrans
  changer: (p: Partial<Pick<Preferences, 'langue' | 'muet' | 'tableau' | 'choisi'>>) => void;
};

// skipHydration : la page est statique, on relit le stockage après le premier rendu (voir Langues)
export const usePreferences = create<Preferences>()(
  persist((set) => ({ langue: 'vi', muet: false, tableau: ACCUEIL, choisi: false, changer: (p) => set(p) }), {
    name: 'photobooth',
    skipHydration: true,
    partialize: ({ langue, muet }) => ({ langue, muet }),
    merge: (lu, base) => {
      const p = (lu ?? {}) as Partial<Preferences>;
      return { ...base, langue: LANGUES.includes(p.langue as Langue) ? p.langue! : base.langue, muet: p.muet === true };
    },
  }),
);
