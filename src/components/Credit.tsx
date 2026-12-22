'use client';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CREDIT } from '@/config';

const ATTENTE = 90;      // un curseur qui ne fait que passer n'ouvre rien
const domaine = new URL(CREDIT.url).host;

/** « Fait par » : au survol du nom, une petite fenêtre montre le site, en vidéo. Elle ne se charge que là où il y a un curseur, une fois la page tranquille. */
export function Credit({ className = '' }: { className?: string }) {
  const t = useTranslations(), film = useRef<HTMLVideoElement>(null), minuteur = useRef(0), [charge, setCharge] = useState(false), [ouvert, setOuvert] = useState(false);
  useEffect(() => { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return; const id = setTimeout(() => setCharge(true), 2500); return () => { clearTimeout(id); clearTimeout(minuteur.current); }; }, []);
  const montrer = useCallback((oui: boolean, delai = 0) => {
    clearTimeout(minuteur.current); minuteur.current = window.setTimeout(() => {
      setOuvert(oui); const v = film.current; if (!v) return; if (!oui) { v.pause(); return; }
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { v.currentTime = 0; void v.play().catch(() => {}); }
    }, delai);
  }, []);
  return (
    <p className={`etiquette !rounded-full ${className}`}>
      {t.rich('credit', { lien: (nom) => (
        <a href={CREDIT.url} target="_blank" rel="noopener" className="credit" onPointerEnter={(e) => { if (e.pointerType === 'mouse') montrer(true, ATTENTE); }} onPointerLeave={() => montrer(false)} onFocus={(e) => { if (e.target.matches(':focus-visible')) montrer(true); }} onBlur={() => montrer(false)}>
          {nom}
          {charge && <span aria-hidden data-ouvert={ouvert || undefined} className="credit-apercu"><video ref={film} src="/credit/portfolio.mp4" poster="/credit/portfolio.webp" muted loop playsInline preload="auto" width={640} height={400} tabIndex={-1} /><span>{domaine}<ArrowUpRight size={16} strokeWidth={1.75} /></span></span>}
        </a>
      ) })}
    </p>
  );
}
