'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { INSTAGRAM } from '@/config';
import { CONTACT_MAX, HUMEURS, MOT_MAX, type Avis as Envoi, type Humeur } from '@/lib/avis';
import { copier } from '@/lib/copier';

const COURRIEL = !!process.env.AVIS_COURRIEL, CLES = { love: 'moodLove', ok: 'moodOk', bad: 'moodBad' } as const;

/** Un mot à l'auteur : par courriel si l'envoi est branché, sinon par Instagram, le texte déjà copié. */
export function Avis() {
  const t = useTranslations(), langue = useLocale() as Envoi['langue'];
  const [humeur, setHumeur] = useState<Humeur | null>(null), [mot, setMot] = useState(''), [contact, setContact] = useState(''), [site, setSite] = useState('');
  const [etat, setEtat] = useState<'envoi' | 'envoye' | 'echec' | 'copie' | null>(null);
  const vide = !mot.trim() && !humeur;

  async function envoyer() {
    if (vide || etat === 'envoi') return; setEtat('envoi');
    try {
      const r = await fetch('/api/avis', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mot, humeur, contact, langue, site } satisfies Envoi) });
      if (!r.ok) throw new Error(String(r.status)); setEtat('envoye'); setMot(''); setHumeur(null); setContact('');
    } catch { setEtat('echec'); }
  }
  // Instagram n'accepte pas de texte prérempli : on copie le mot, puis on ouvre la conversation dans le même geste
  function parInstagram(e: React.MouseEvent<HTMLElement>) {
    const texte = [humeur && t(CLES[humeur]), mot.trim()].filter(Boolean).join('. '); if (!texte) return;
    void copier(texte, e.currentTarget.closest('dialog') ?? document.body).then(() => setEtat('copie'));
  }
  return (
    <form className="avis" onSubmit={(e) => { e.preventDefault(); if (COURRIEL) void envoyer(); }}>
      <fieldset>
        <legend>{t('feedbackAsk')}</legend>
        <div className="puces">{HUMEURS.map((h) => <label key={h} className="puce"><input type="radio" name="humeur" checked={humeur === h} onChange={() => { setHumeur(h); setEtat(null); }} className="case-couvrante" />{t(CLES[h])}</label>)}</div>
      </fieldset>
      <label className="ligne-cadeau">{t('feedbackText')}<textarea rows={4} maxLength={MOT_MAX} value={mot} onChange={(e) => { setMot(e.target.value); setEtat(null); }} className="champ resize-none" /></label>
      {COURRIEL && <label className="ligne-cadeau">{t('feedbackContact')}<input maxLength={CONTACT_MAX} autoComplete="off" value={contact} onChange={(e) => setContact(e.target.value)} className="champ" /></label>}
      <input tabIndex={-1} autoComplete="off" aria-hidden name="site" value={site} onChange={(e) => setSite(e.target.value)} className="piege" />
      <div className="flex flex-wrap gap-2">
        {COURRIEL && <Bouton type="submit" occupe={etat === 'envoi'} disabled={vide}>{t('sendMail')}</Bouton>}
        <a href={INSTAGRAM.message} target="_blank" rel="noopener noreferrer" onClick={parInstagram} className={`bouton ${COURRIEL ? 'bouton-secondaire' : 'bouton-principal'}`}>{t('sendInstagram')}</a>
      </div>
      <p role="status" className="note">{etat === 'envoye' ? t('feedbackSent') : etat === 'echec' ? t('feedbackFailed') : etat === 'copie' ? t('feedbackCopied') : ''}</p>
    </form>
  );
}
