'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { INSTAGRAM } from '@/config';
import { CONTACT_MAX, MOODS, NOTE_MAX, type Feedback as Submission, type Mood } from '@/lib/feedback';
import { copy } from '@/lib/copy';

const MAIL = !!process.env.FEEDBACK_MAIL, KEYS = { love: 'moodLove', ok: 'moodOk', bad: 'moodBad' } as const;

/** A note to the author: by email if sending is set up, otherwise through Instagram, with the text already copied. */
export function Feedback() {
  const t = useTranslations(), lang = useLocale() as Submission['lang'];
  const [mood, setMood] = useState<Mood | null>(null), [note, setNote] = useState(''), [contact, setContact] = useState(''), [site, setSite] = useState('');
  const [state, setState] = useState<'send' | 'sent' | 'failed' | 'copied' | null>(null);
  const empty = !note.trim() && !mood;

  async function send() {
    if (empty || state === 'send') return; setState('send');
    try {
      const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ note, mood, contact, lang, site } satisfies Submission) });
      if (!r.ok) throw new Error(String(r.status)); setState('sent'); setNote(''); setMood(null); setContact('');
    } catch { setState('failed'); }
  }
  // Instagram accepts no prefilled text: copy the note, then open the conversation in the same gesture
  function viaInstagram(e: React.MouseEvent<HTMLElement>) {
    const text = [mood && t(KEYS[mood]), note.trim()].filter(Boolean).join('. '); if (!text) return;
    void copy(text, e.currentTarget.closest('dialog') ?? document.body).then(() => setState('copied'));
  }
  return (
    <form className="feedback" onSubmit={(e) => { e.preventDefault(); if (MAIL) void send(); }}>
      <fieldset>
        <legend>{t('feedbackAsk')}</legend>
        <div className="chips">{MOODS.map((h) => <label key={h} className="chip"><input type="radio" name="mood" checked={mood === h} onChange={() => { setMood(h); setState(null); }} className="cover-input" />{t(KEYS[h])}</label>)}</div>
      </fieldset>
      <label className="gift-row">{t('feedbackText')}<textarea rows={4} maxLength={NOTE_MAX} value={note} onChange={(e) => { setNote(e.target.value); setState(null); }} className="field resize-none" /></label>
      {MAIL && <label className="gift-row">{t('feedbackContact')}<input maxLength={CONTACT_MAX} autoComplete="off" value={contact} onChange={(e) => setContact(e.target.value)} className="field" /></label>}
      <input tabIndex={-1} autoComplete="off" aria-hidden name="site" value={site} onChange={(e) => setSite(e.target.value)} className="honeypot" />
      <div className="flex flex-wrap gap-2">
        {MAIL && <Button type="submit" busy={state === 'send'} disabled={empty}>{t('sendMail')}</Button>}
        <a href={INSTAGRAM.message} target="_blank" rel="noopener noreferrer" onClick={viaInstagram} className={`btn ${MAIL ? 'btn-secondary' : 'btn-primary'}`}>{t('sendInstagram')}</a>
      </div>
      <p role="status" className="note">{state === 'sent' ? t('feedbackSent') : state === 'failed' ? t('feedbackFailed') : state === 'copied' ? t('feedbackCopied') : ''}</p>
    </form>
  );
}
