'use client';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';

type Props = { titre: string; surFermer: () => void; children: React.ReactNode; /** Le fond reste visible : on voit l'effet de ce qu'on choisit. */ claire?: boolean; /** Un formulaire ne se ferme pas d'un appui à côté. */ prudente?: boolean; className?: string };
const SORTIE = 240;

/** Un bouton `data-fermer` ferme avec l'animation. Boîte de dialogue : feuille qui monte du bas sur téléphone, carte centrée sur ordinateur. L'en-tête se tire vers le bas pour fermer. */
export function Feuille({ titre, surFermer, children, claire = false, prudente = false, className = '' }: Props) {
  const t = useTranslations(), boite = useRef<HTMLDialogElement>(null), id = useId(), g = useRef<{ y: number; dy: number; v: number; t: number } | null>(null);
  useEffect(() => { const b = boite.current; if (b && !b.open) { b.showModal(); if (!b.querySelector('[autofocus]')) b.focus(); } }, []);      // le focus va sur la feuille, pas sur sa croix
  const fermer = () => boite.current?.close();

  function saisir(e: React.PointerEvent<HTMLElement>) {
    if ((e.target as HTMLElement).closest('button') || !matchMedia('(max-width: 639px)').matches) return;
    e.currentTarget.setPointerCapture(e.pointerId); g.current = { y: e.clientY, dy: 0, v: 0, t: e.timeStamp }; boite.current!.style.transition = 'none';
  }
  function tirer(e: React.PointerEvent) {
    const s = g.current; if (!s) return; const d = e.clientY - s.y, dy = d > 0 ? d : (d * 40) / (40 - d);          // vers le haut, elle résiste
    const dt = Math.max(1, e.timeStamp - s.t); s.v = 0.6 * ((dy - s.dy) / dt) + 0.4 * s.v; s.dy = dy; s.t = e.timeStamp; boite.current!.style.translate = `0 ${dy}px`;
  }
  function lacher() {
    const s = g.current, b = boite.current!; if (!s) return; g.current = null; b.style.transition = '';
    if (s.dy + s.v * 180 > b.offsetHeight * 0.4) { b.style.translate = '0 100%'; b.close(); } else b.style.translate = '';      // l'élan compte autant que la distance
  }
  return (
    <dialog ref={boite} tabIndex={-1} aria-labelledby={id} className={`feuille ${claire ? 'feuille-claire' : ''} ${className}`} onClose={(e) => { if (e.target === e.currentTarget) setTimeout(surFermer, SORTIE); }} onClick={(e) => { const x = e.target as HTMLElement; if (x === e.currentTarget ? !prudente : x.closest('[data-fermer]') && x.closest('dialog') === e.currentTarget) fermer(); }}>
      <header className="feuille-tete" onPointerDown={saisir} onPointerMove={tirer} onPointerUp={lacher} onPointerCancel={lacher}>
        <h2 id={id}>{titre}</h2>
        <button type="button" aria-label={t('close')} onClick={fermer} className="outil"><X aria-hidden size={20} strokeWidth={1.75} /></button>
      </header>
      <div className="feuille-corps">{children}</div>
    </dialog>
  );
}
