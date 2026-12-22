'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

const MINIMUM = 1000, MAXIMUM = 7000;            // le temps que la bande se révèle une fois ; au-delà, on ouvre avec ce qu'on a
const DESSINS = [
  'M50 3C53 34 66 47 97 50C66 53 53 66 50 97C47 66 34 53 3 50C34 47 47 34 50 3Z',
  'M50 4L72 34H63L82 62H69L90 90H57V99H43V90H10L31 62H18L37 34H28Z',
  'M50 89C22 68 5 51 5 32C5 18 15 9 28 9C38 9 46 15 50 24C54 15 62 9 72 9C85 9 95 18 95 32C95 51 78 68 50 89Z',
  'M50 42C38 22 14 14 9 27C5 41 8 58 14 65C24 69 41 60 50 52C59 60 76 69 86 65C92 58 95 41 91 27C86 14 62 22 50 42ZM43 57L24 91L39 87L50 63L61 87L76 91L57 57Z',
];
let vu = false;
/** Vrai si la page d'accueil a déjà été montrée depuis le chargement du site. */
export const dejaVu = () => vu;

/** Pendant que le tableau et la cabine se peignent : une bande photo se révèle, case par case. Présente dès le HTML, avant tout script. */
export function Prelude({ pret, surDepart }: { pret: boolean; surDepart: () => void }) {
  const t = useTranslations(), [etat, setEtat] = useState<'la' | 'part' | 'partie'>(vu ? 'partie' : 'la'), [tard, setTard] = useState(false);
  useEffect(() => { const id = setTimeout(() => setTard(true), MAXIMUM); return () => clearTimeout(id); }, []);
  useEffect(() => {
    if (etat !== 'la' || !(pret || tard)) return;
    const affichee = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now();
    const id = setTimeout(() => { vu = true; setEtat('part'); surDepart(); }, Math.max(0, affichee + MINIMUM - performance.now())); return () => clearTimeout(id);
  }, [etat, pret, tard, surDepart]);
  if (etat === 'partie') return null;
  return (
    <div className="prelude" data-part={etat === 'part' || undefined} onTransitionEnd={(e) => { if (e.target === e.currentTarget) setEtat('partie'); }}>
      <div aria-hidden className="prelude-bande">{DESSINS.map((d, i) => <span key={i}><svg viewBox="-30 -12 160 124" style={{ animationDelay: `${i * 140}ms` }}><path d={d} /></svg></span>)}</div>
      <p role="status" className="sr-only">{t('preparing')}</p>
    </div>
  );
}
