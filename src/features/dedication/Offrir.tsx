'use client';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { APP_NAME } from '@/config';
import { encoder, MESSAGE_MAX, NOM_MAX } from '@/lib/cadeau';
import { copier } from '@/lib/copier';
import { ORDRE, source, TABLEAUX, type TableauId } from '@/lib/paintings';

/** « Tặng bạn bè » : un prénom, un mot, un tableau, une date. Le lien se construit ici, rien ne part sur le réseau. */
export function Offrir({ tableau: depart, surFermer }: { tableau: TableauId; surFermer: () => void }) {
  const t = useTranslations(), boite = useRef<HTMLDialogElement>(null);
  const [nom, setNom] = useState(''), [message, setMessage] = useState(''), [tableau, setTableau] = useState(depart), [date, setDate] = useState(''), [copie, setCopie] = useState<string | null>(null);
  useEffect(() => { const b = boite.current; if (b && !b.open) b.showModal(); }, []);
  const fragment = nom.trim() ? encoder({ nom, message, tableau, date: date || null }) : null, lien = fragment && `${location.origin}/${fragment}`;

  async function partager() { try { await navigator.share({ url: lien! }); } catch { /* annulé : le bouton de copie reste là */ } }
  return (
    <dialog ref={boite} onClose={surFermer} aria-labelledby="titre-cadeau" className="cadeau">
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (lien) void copier(lien, boite.current!).then(() => setCopie(lien)); }}>
        <div className="flex items-center justify-between"><h2 id="titre-cadeau" className="text-[length:var(--t-28)]">{t('gift')}</h2><button type="button" aria-label={t('close')} onClick={() => boite.current?.close()} className="outil -mr-3"><X aria-hidden size={20} strokeWidth={1.5} /></button></div>
        <p aria-hidden className="petite-enseigne"><span>{nom.trim() ? t('giftSign', { nom: nom.trim() }) : APP_NAME}</span></p>
        <label className="ligne-cadeau">{t('giftName')}<input required maxLength={NOM_MAX} autoComplete="off" value={nom} onChange={(e) => setNom(e.target.value)} className="champ" /></label>
        <label className="ligne-cadeau">{t('giftMessage')}<textarea rows={3} maxLength={MESSAGE_MAX} value={message} onChange={(e) => setMessage(e.target.value)} className="champ resize-none" /></label>
        <fieldset className="flex gap-2">
          <legend className="sr-only">{t('giftPainting')}</legend>
          {ORDRE.map((id) => (
            <label key={id} className="choix-tableau">
              <input type="radio" name="tableau" value={id} checked={tableau === id} onChange={() => setTableau(id)} className="sr-only" />
              {/* eslint-disable-next-line @next/next/no-img-element -- déjà optimisée par scripts/tableaux.mjs */}
              <img src={source(id, 900, 'avif')} alt={`${TABLEAUX[id].artiste}, ${TABLEAUX[id].titre}`} />
            </label>
          ))}
        </fieldset>
        <label className="ligne-cadeau">{t('giftDate')}<input type="date" min="1900-01-01" max="2099-12-31" value={date} onChange={(e) => setDate(e.target.value)} className="champ" /></label>
        <p className="text-[length:var(--t-13)]">{t('giftNotice')}</p>
        <div className="flex flex-wrap items-center gap-2 max-[420px]:[&>.bouton]:px-3">
          <Bouton type="submit" disabled={!lien}>{t(copie && copie === lien ? 'copied' : 'copyLink')}</Bouton>
          {'share' in navigator && <Bouton variante="secondaire" disabled={!lien} onClick={partager}>{t('share')}</Bouton>}
          {lien && <a href={lien} target="_blank" rel="noopener" className="bouton bouton-discret">{t('giftPreview')}</a>}
        </div>
        <p role="status" className="sr-only">{copie && copie === lien ? t('copied') : ''}</p>
      </form>
    </dialog>
  );
}
