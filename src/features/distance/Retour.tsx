'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { renvoyer, useDuo } from '@/lib/distance/duo';

/** Le retour des photos vers l'autre personne se fait seul. On le dit, et on propose de recommencer s'il échoue. */
export function Retour() {
  const t = useTranslations(), envoi = useDuo((s) => s.envoi), [vu, setVu] = useState(false);
  useEffect(() => { if (envoi !== 'fait') return; const id = setTimeout(() => setVu(true), 4000); return () => clearTimeout(id); }, [envoi]);
  if (!envoi || (envoi === 'fait' && vu)) return null;
  return envoi === 'echec' ? <button type="button" onClick={() => void renvoyer()} className="retour-duo etiquette etiquette-action">{t('apartSentFailed')}</button> : <p role="status" className="retour-duo etiquette">{t(envoi === 'fait' ? 'apartSent' : 'apartSendingBack')}</p>;
}
