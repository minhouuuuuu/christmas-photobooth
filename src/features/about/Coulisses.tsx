'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Feuille } from '@/components/Feuille';
import { Pilules } from '@/components/Pilules';
import { Auteur } from './Auteur';
import { Avis } from './Avis';
import { Questions } from './Questions';

const VUES = [['help', Questions], ['maker', Auteur], ['feedback', Avis]] as const;
export type Vue = (typeof VUES)[number][0];

/** Questions, auteur, avis : une seule feuille, trois volets côte à côte. Chacun garde sa position et ce qu'on y a écrit. Elle s'ouvre par-dessus la séance, sans rien faire perdre. */
export function Coulisses({ depart, surFermer }: { depart: Vue; surFermer: () => void }) {
  const t = useTranslations(), [vue, setVue] = useState<Vue>(depart), n = VUES.findIndex(([v]) => v === vue);
  function auClavier(e: React.KeyboardEvent<HTMLElement>) {
    const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!pas) return; const k = (n + pas + VUES.length) % VUES.length; setVue(VUES[k][0]); (e.currentTarget.querySelectorAll('[role="tab"]')[k] as HTMLElement).focus();
  }
  return (
    <Feuille titre={t(vue)} surFermer={surFermer} prudente={vue === 'feedback'} className="feuille-haute">
      <Pilules role="tablist" className="segments" onKeyDown={auClavier}>{VUES.map(([v]) => <button key={v} type="button" role="tab" tabIndex={vue === v ? 0 : -1} data-pilule={vue === v ? 'oui' : ''} aria-selected={vue === v} onClick={() => setVue(v)}>{t(v)}</button>)}</Pilules>
      <div className="volets">{VUES.map(([v, Contenu], k) => <div key={v} role="tabpanel" aria-label={t(v)} inert={k !== n} data-cote={k < n ? 'gauche' : k > n ? 'droite' : undefined} className="volet"><Contenu /></div>)}</div>
    </Feuille>
  );
}
