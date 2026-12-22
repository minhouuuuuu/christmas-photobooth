'use client';
import { NextIntlClientProvider } from 'next-intl';
import { useEffect, useState } from 'react';
import vi from '@/messages/vi.json';
import { usePreferences, type Langue } from '@/lib/preferences';

type Messages = typeof vi;
const charger: Record<Exclude<Langue, 'vi'>, () => Promise<{ default: Messages }>> = {
  fr: () => import('@/messages/fr.json'),
  en: () => import('@/messages/en.json'),
};

export function Langues({ children }: { children: React.ReactNode }) {
  const voulue = usePreferences((s) => s.langue);
  const [actuelle, setActuelle] = useState<{ langue: Langue; messages: Messages }>({ langue: 'vi', messages: vi });

  useEffect(() => void usePreferences.persist.rehydrate(), []);
  useEffect(() => {
    let vivant = true;
    const lire = voulue === 'vi' ? Promise.resolve({ default: vi }) : charger[voulue]();
    lire.then((m) => {
      if (!vivant) return;
      document.documentElement.lang = voulue;
      setActuelle({ langue: voulue, messages: m.default });
    }).catch(() => { /* hors ligne : on garde la langue affichée */ });
    return () => { vivant = false; };
  }, [voulue]);

  return (
    <NextIntlClientProvider locale={actuelle.langue} messages={actuelle.messages} timeZone="Asia/Ho_Chi_Minh">
      {children}
    </NextIntlClientProvider>
  );
}
