'use client';
import { Crop } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CENTRE, type Placement } from '@/lib/cadrage';
import { retirerFond, tournerFond, useFonds } from '@/lib/fonds';
import { Cadrer } from './Cadrer';
import { ImporterFond } from './ImporterFond';
import { Tuile } from './Tuile';

type Props = { actif: string | null; montrer?: boolean; placement: Placement; ratio: number; surChoix: (id: string, p: Placement) => void; surChange: (p: Placement) => void; surRetirer: () => void };

/** Les images de la personne, après la case d'import. On les cadre dès l'import, puis d'un nouvel appui sur la case choisie. `montrer` à faux : la case d'import seule. */
export function FondsPerso({ actif, montrer = true, placement, ratio, surChoix, surChange, surRetirer }: Props) {
  const t = useTranslations(), { liste } = useFonds(), [cadre, setCadre] = useState(false), courant = liste.find((f) => f.id === actif);
  return (
    <>
      <ImporterFond surImage={(f) => { surChoix(f.id, CENTRE); setCadre(true); }} />
      {montrer && liste.map((f, i) => (
        <Tuile key={f.id} nom={f.id === actif ? t('crop') : `${t('yourImages')} ${i + 1}`} actif={f.id === actif} onClick={() => (f.id === actif ? setCadre(true) : surChoix(f.id, CENTRE))}>
          {/* eslint-disable-next-line @next/next/no-img-element -- image locale de la personne */}
          <img src={f.url} alt="" />{f.id === actif && <i className="tuile-coin"><Crop aria-hidden size={16} strokeWidth={2} /></i>}
        </Tuile>
      ))}
      {cadre && courant && (
        <Cadrer titre={t('crop')} url={courant.url} ratio={ratio} placement={placement} surChange={surChange} surFermer={() => setCadre(false)}
          surTourner={() => void tournerFond(courant).then((f) => surChoix(f.id, CENTRE))} surRetirer={() => { surRetirer(); retirerFond(courant.id); }} />
      )}
    </>
  );
}
