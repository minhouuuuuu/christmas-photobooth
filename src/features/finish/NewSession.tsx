'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { goTo } from '@/lib/stages';
import { useStudio, empty } from '@/lib/studio';

/** A new session erases the photos. We only ask if nothing has been saved yet. */
export function useStartAgain(save: () => Promise<boolean>) {
  const t = useTranslations(), [open, setOpen] = useState(false);
  const leave = () => { if (!goTo('booth', { onSwap: empty })) empty(); };
  return {
    startAgain: () => (useStudio.getState().saved ? leave() : setOpen(true)),
    prompt: open && (
      <Sheet title={t('takeMore')} onClose={() => setOpen(false)}>
        <p>{t('takeMoreAsk')}</p>
        <div className="mt-5 grid gap-2"><Button onClick={() => { void save().then((ok) => { if (ok) setTimeout(leave, 600); }); }}>{t('takeMoreSave')}</Button><Button variant="secondary" onClick={leave}>{t('takeMoreNow')}</Button></div>
      </Sheet>
    ),
  };
}
