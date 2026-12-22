'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Feuille } from '@/components/Feuille';
import { aller } from '@/lib/etapes';
import { useStudio, vider } from '@/lib/studio';

/** Une nouvelle séance efface les photos. On ne le demande que si rien n'a encore été enregistré. */
export function useRecommencer(garder: () => Promise<boolean>) {
  const t = useTranslations(), [ouvert, setOuvert] = useState(false);
  const partir = () => { if (!aller('booth', { avec: vider })) vider(); };
  return {
    recommencer: () => (useStudio.getState().sauvee ? partir() : setOuvert(true)),
    demande: ouvert && (
      <Feuille titre={t('takeMore')} surFermer={() => setOuvert(false)}>
        <p>{t('takeMoreAsk')}</p>
        <div className="mt-5 grid gap-2"><Bouton onClick={() => { void garder().then((ok) => { if (ok) setTimeout(partir, 600); }); }}>{t('takeMoreSave')}</Bouton><Bouton variante="secondaire" onClick={partir}>{t('takeMoreNow')}</Bouton></div>
      </Feuille>
    ),
  };
}
