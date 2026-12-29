import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { isLang, langOfCookies, type Lang } from './i18n/langs';
import { HOME, type PaintingId } from './paintings';

type Preferences = {
  lang: Lang; muted: boolean; painting: PaintingId;
  langChosen: boolean;                      // chosen by hand: only then is the language kept, and the country no longer counts
  chosen: boolean;                          // the person chose their backdrop: it follows them on every screen
  change: (p: Partial<Pick<Preferences, 'lang' | 'muted' | 'painting' | 'chosen'>>) => void;
};

// A browser that blocks storage throws at the mere mention of localStorage, and a damaged entry cannot be read: in both cases the site opens as on a first visit.
const storage = createJSONStorage(() => ({
  getItem: (k) => { try { const s = window.localStorage.getItem(k); JSON.parse(s ?? 'null'); return s; } catch { return null; } },
  setItem: (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* nothing is kept */ } },
  removeItem: (k) => { try { window.localStorage.removeItem(k); } catch { /* nothing to remove */ } },
}));
const cookies = () => { try { return document.cookie; } catch { return ''; } };

// skipHydration: the page is static, the storage is read after the first render (see Languages)
export const usePreferences = create<Preferences>()(
  persist((set) => ({ lang: 'vi', langChosen: false, muted: false, painting: HOME, chosen: false, change: (p) => set(p.lang ? { ...p, langChosen: true } : p) }), {
    name: 'photobooth',
    storage,
    skipHydration: true,
    partialize: ({ lang, langChosen, muted }) => (langChosen ? { lang, langChosen, muted } : { muted }),
    merge: (got, base) => {
      // `langue` and `muet` are the names saved before the code was in English: whoever chose a language keeps it
      const s = (got ?? {}) as Partial<Preferences> & { langue?: unknown; muet?: unknown }, p = { lang: s.lang ?? s.langue, muted: s.muted ?? s.muet };
      // before the detection, `vi` was saved for everyone, chosen or not: on its own, it says nothing
      const langChosen = isLang(p.lang) && (s.langChosen === true || p.lang !== 'vi');
      return { ...base, lang: langChosen ? (p.lang as Lang) : langOfCookies(cookies()), langChosen, muted: p.muted === true };
    },
  }),
);
