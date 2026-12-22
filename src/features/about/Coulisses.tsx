'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Feuille } from '@/components/Feuille';
import { Auteur } from './Auteur';
import { Avis } from './Avis';
import { Questions } from './Questions';

const VUES = [['help', Questions], ['maker', Auteur], ['feedback', Avis]] as const;
export type Vue = (typeof VUES)[number][0];

/** Questions, auteur, avis : une seule feuille, trois vues. Elle s'ouvre par-dessus la séance, sans rien faire perdre. */
export function Coulisses({ depart, surFermer }: { depart: Vue; surFermer: () => void }) {
  const t = useTranslations(), [vue, setVue] = useState<Vue>(depart), Contenu = VUES.find(([v]) => v === vue)![1];
  return (
    <Feuille titre={t(vue)} surFermer={surFermer} prudente={vue === 'feedback'} className="feuille-haute">
      <div role="tablist" className="segments">{VUES.map(([v]) => <button key={v} type="button" role="tab" aria-selected={vue === v} onClick={() => setVue(v)}>{t(v)}</button>)}</div>
      <div role="tabpanel" aria-label={t(vue)}><Contenu /></div>
    </Feuille>
  );
}
