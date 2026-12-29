'use client';
import { NextIntlClientProvider } from 'next-intl';
import { useEffect, useLayoutEffect, useState } from 'react';
import vi from '@/messages/vi.json';
import { create } from 'zustand';
import { localAddress } from '@/lib/links';
import { usePreferences } from '@/lib/preferences';
import type { Lang } from './langs';

type Messages = typeof vi;
const load: Record<Exclude<Lang, 'vi'>, () => Promise<{ default: Messages }>> = {
  fr: () => import('@/messages/fr.json'),
  en: () => import('@/messages/en.json'),
};

/** True once the visitor's language is on screen: the preloader waits for it, so that no text changes in plain sight. */
export const useSettled = create(() => false);

function showAddress(lang: Lang) { const a = localAddress(location.pathname, lang); if (a) history.replaceState(history.state, '', a + location.search + location.hash); }

export function Languages({ children }: { children: React.ReactNode }) {
  const wanted = usePreferences((s) => s.lang);
  const [current, setCurrent] = useState<{ lang: Lang; messages: Messages }>({ lang: 'vi', messages: vi });

  // before any effect of the page: a gift link writes the painting in the preferences, and would erase those not read yet
  useLayoutEffect(() => void usePreferences.persist.rehydrate(), []);
  useEffect(() => {
    if (usePreferences.getState().lang !== wanted) return;      // the storage has just been read: the right language comes with the next render
    let alive = true;
    const read = wanted === 'vi' ? Promise.resolve({ default: vi }) : load[wanted]();
    read.then((m) => {
      if (!alive) return;
      document.documentElement.lang = wanted;
      setCurrent({ lang: wanted, messages: m.default });
      showAddress(wanted);
    }).catch(() => { /* offline: keep the displayed language */ }).finally(() => { if (alive) useSettled.setState(true, true); });
    return () => { alive = false; };
  }, [wanted]);

  // each stage has its entry in the history, with the address of the language of that moment
  useEffect(() => { const back = () => showAddress(wanted); addEventListener('popstate', back); return () => removeEventListener('popstate', back); }, [wanted]);

  return (
    <NextIntlClientProvider locale={current.lang} messages={current.messages} timeZone="Asia/Ho_Chi_Minh">
      {children}
    </NextIntlClientProvider>
  );
}
