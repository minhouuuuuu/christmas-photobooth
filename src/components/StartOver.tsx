'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { goTo } from '@/lib/stages';
import { useStudio, empty } from '@/lib/studio';
import { Button } from './Button';

/** “Chụp lại từ đầu”. As long as nothing is saved, the button asks for confirmation in its own place, without a window. A double tap confirms nothing. */
export function StartOver({ variant, className }: { variant: 'secondary' | 'quiet'; className?: string }) {
  const t = useTranslations(), { photos, saved } = useStudio(), [sure, setSure] = useState(false), since = useRef(0);
  useEffect(() => { if (!sure) return; const id = setTimeout(() => setSure(false), 3500); return () => clearTimeout(id); }, [sure]);
  return <Button variant={variant} className={className} onClick={() => { const t0 = performance.now(); if (!sure && !saved) { since.current = t0; setSure(true); return; } if (sure && t0 - since.current < 400) return; if (!goTo('booth', { onSwap: empty })) empty(); }}><span aria-live="polite">{sure ? t('startOverSure', { n: photos.filter(Boolean).length }) : t('startOver')}</span></Button>;
}
