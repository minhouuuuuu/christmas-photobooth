'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { sendBack, useDuo } from '@/lib/distance/duo';

/** Sending the photos back to the other person happens on its own. We say so, and offer to try again if it fails. */
export function ReturnNotice() {
  const t = useTranslations(), sending = useDuo((s) => s.sending), [seen, setSeen] = useState(false);
  useEffect(() => { if (sending !== 'sent') return; const id = setTimeout(() => setSeen(true), 4000); return () => clearTimeout(id); }, [sending]);
  if (!sending || (sending === 'sent' && seen)) return null;
  return sending === 'failed' ? <button type="button" onClick={() => void sendBack()} className="duo-notice tag tag-action">{t('apartSentFailed')}</button> : <p role="status" className="duo-notice tag">{t(sending === 'sent' ? 'apartSent' : 'apartSendingBack')}</p>;
}
