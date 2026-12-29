import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { HOME, type PaintingId } from './paintings';

export const LANGS = ['vi', 'fr', 'en'] as const;
export type Lang = (typeof LANGS)[number];

type Preferences = {
  lang: Lang; muted: boolean; painting: PaintingId;
  chosen: boolean;                          // the person chose their backdrop: it follows them on every screen
  change: (p: Partial<Pick<Preferences, 'lang' | 'muted' | 'painting' | 'chosen'>>) => void;
};

// skipHydration: the page is static, the storage is read after the first render (see Languages)
export const usePreferences = create<Preferences>()(
  persist((set) => ({ lang: 'vi', muted: false, painting: HOME, chosen: false, change: (p) => set(p) }), {
    name: 'photobooth',
    skipHydration: true,
    partialize: ({ lang, muted }) => ({ lang, muted }),
    merge: (got, base) => {
      // `langue` and `muet` are the names saved before the code was in English: whoever chose a language keeps it
      const s = (got ?? {}) as Partial<Preferences> & { langue?: unknown; muet?: unknown }, p = { lang: s.lang ?? s.langue, muted: s.muted ?? s.muet };
      return { ...base, lang: LANGS.includes(p.lang as Lang) ? (p.lang as Lang) : base.lang, muted: p.muted === true };
    },
  }),
);
