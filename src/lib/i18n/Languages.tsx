'use client';
import { NextIntlClientProvider } from 'next-intl';
import { useEffect, useState } from 'react';
import vi from '@/messages/vi.json';
import { usePreferences, type Lang } from '@/lib/preferences';

type Messages = typeof vi;
const load: Record<Exclude<Lang, 'vi'>, () => Promise<{ default: Messages }>> = {
  fr: () => import('@/messages/fr.json'),
  en: () => import('@/messages/en.json'),
};

export function Languages({ children }: { children: React.ReactNode }) {
  const wanted = usePreferences((s) => s.lang);
  const [current, setCurrent] = useState<{ lang: Lang; messages: Messages }>({ lang: 'vi', messages: vi });

  useEffect(() => void usePreferences.persist.rehydrate(), []);
  useEffect(() => {
    let alive = true;
    const read = wanted === 'vi' ? Promise.resolve({ default: vi }) : load[wanted]();
    read.then((m) => {
      if (!alive) return;
      document.documentElement.lang = wanted;
      setCurrent({ lang: wanted, messages: m.default });
    }).catch(() => { /* offline: keep the displayed language */ });
    return () => { alive = false; };
  }, [wanted]);

  return (
    <NextIntlClientProvider locale={current.lang} messages={current.messages} timeZone="Asia/Ho_Chi_Minh">
      {children}
    </NextIntlClientProvider>
  );
}
