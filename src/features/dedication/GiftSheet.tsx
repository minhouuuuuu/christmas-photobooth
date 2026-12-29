'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { APP_NAME } from '@/config';
import { encode, MESSAGE_MAX, NAME_MAX } from '@/lib/gift';
import { copy } from '@/lib/copy';
import { linkTo } from '@/lib/links';
import { thumb, ORDER, PAINTINGS, type PaintingId } from '@/lib/paintings';

/** “Tặng bạn bè”: a name, a note, a painting, a date. The link is built here, nothing goes over the network. */
export function GiftSheet({ painting: initial, onClose }: { painting: PaintingId; onClose: () => void }) {
  const t = useTranslations(), lang = useLocale();
  const [name, setName] = useState(''), [message, setMessage] = useState(''), [painting, setPainting] = useState(initial), [date, setDate] = useState(''), [copied, setCopied] = useState<string | null>(null);
  const fragment = name.trim() ? encode({ name, message, painting, date: date || null }) : null, link = fragment && linkTo('gift', lang, fragment);

  async function share() { try { await navigator.share({ url: link! }); } catch { /* cancelled: the copy button is still there */ } }
  return (
    <Sheet title={t('gift')} onClose={onClose} careful>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (link) void copy(link, e.currentTarget.closest('dialog') ?? document.body).then(() => setCopied(link)); }}>
        <p aria-hidden className="small-sign" style={{ fontSize: `${Math.min(1.375, 30 / Math.max(1, (name.trim() ? t('giftSign', { name: name.trim() }) : APP_NAME).length))}rem` }}><span>{name.trim() ? t('giftSign', { name: name.trim() }) : APP_NAME}</span></p>
        <label className="gift-row">{t('giftName')}<input required maxLength={NAME_MAX} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className="field" /></label>
        <label className="gift-row">{t('giftMessage')}<textarea rows={3} maxLength={MESSAGE_MAX} value={message} onChange={(e) => setMessage(e.target.value)} className="field resize-none" /></label>
        <fieldset className="painting-choices">
          <legend className="sr-only">{t('giftPainting')}</legend>
          {ORDER.map((id) => (
            <label key={id} className="painting-choice">
              <input type="radio" name="painting" value={id} checked={painting === id} onChange={() => setPainting(id)} className="cover-input" />
              {/* eslint-disable-next-line @next/next/no-img-element -- already optimised by scripts/paintings.mjs */}
              <img src={thumb(id)} alt={`${PAINTINGS[id].artist}, ${PAINTINGS[id].title}`} />
            </label>
          ))}
        </fieldset>
        <label className="gift-row">{t('giftDate')}<input type="date" min="1900-01-01" max="2099-12-31" value={date} onChange={(e) => setDate(e.target.value)} className="field" /></label>
        <p className="text-[length:var(--t-13)]">{t('giftNotice')}</p>
        <div className="flex flex-wrap items-center gap-2 max-[420px]:[&>.btn]:px-3">
          <Button type="submit" disabled={!link}>{t(copied && copied === link ? 'copied' : 'copyLink')}</Button>
          {'share' in navigator && <Button variant="secondary" disabled={!link} onClick={share}>{t('share')}</Button>}
          {link && <a href={link} target="_blank" rel="noopener" className="btn btn-quiet">{t('giftPreview')}</a>}
        </div>
        <p role="status" className="sr-only">{copied && copied === link ? t('copied') : ''}</p>
      </form>
    </Sheet>
  );
}
