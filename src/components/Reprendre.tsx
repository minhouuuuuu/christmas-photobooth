'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { aller } from '@/lib/etapes';
import { useStudio, vider } from '@/lib/studio';
import { Bouton } from './Bouton';

/** « Chụp lại từ đầu ». Tant que rien n'est enregistré, le bouton demande confirmation à sa propre place, sans fenêtre. Un double appui ne confirme rien. */
export function Reprendre({ variante, className }: { variante: 'secondaire' | 'discret'; className?: string }) {
  const t = useTranslations(), { photos, sauvee } = useStudio(), [sur, setSur] = useState(false), depuis = useRef(0);
  useEffect(() => { if (!sur) return; const id = setTimeout(() => setSur(false), 3500); return () => clearTimeout(id); }, [sur]);
  return <Bouton variante={variante} className={className} onClick={() => { const t0 = performance.now(); if (!sur && !sauvee) { depuis.current = t0; setSur(true); return; } if (sur && t0 - depuis.current < 400) return; if (!aller('booth', { avec: vider })) vider(); }}><span aria-live="polite">{sur ? t('startOverSure', { n: photos.filter(Boolean).length }) : t('startOver')}</span></Bouton>;
}
