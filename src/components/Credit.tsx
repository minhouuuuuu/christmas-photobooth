'use client';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CREDIT } from '@/config';

const WAIT = 90;      // a cursor just passing through opens nothing
const domain = new URL(CREDIT.url).host;

/** “Made by”: on hovering the name, a small window shows the site, as a video. It only loads where there is a cursor, once the page is quiet. */
export function Credit({ className = '' }: { className?: string }) {
  const t = useTranslations(), film = useRef<HTMLVideoElement>(null), timer = useRef(0), [loaded, setLoaded] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return; const id = setTimeout(() => setLoaded(true), 2500); return () => { clearTimeout(id); clearTimeout(timer.current); }; }, []);
  const show = useCallback((yes: boolean, delay = 0) => {
    clearTimeout(timer.current); timer.current = window.setTimeout(() => {
      setOpen(yes); const v = film.current; if (!v) return; if (!yes) { v.pause(); return; }
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { v.currentTime = 0; void v.play().catch(() => {}); }
    }, delay);
  }, []);
  return (
    <p className={`tag !rounded-full ${className}`}>
      {t.rich('credit', { link: (name) => (
        <a href={CREDIT.url} target="_blank" rel="noopener" className="credit" onPointerEnter={(e) => { if (e.pointerType === 'mouse') show(true, WAIT); }} onPointerLeave={() => show(false)} onFocus={(e) => { if (e.target.matches(':focus-visible')) show(true); }} onBlur={() => show(false)}>
          {name}
          {loaded && <span aria-hidden data-open={open || undefined} className="credit-preview"><video ref={film} src="/credit/portfolio.mp4" poster="/credit/portfolio.webp" muted loop playsInline preload="auto" width={640} height={400} tabIndex={-1} /><span>{domain}<ArrowUpRight size={16} strokeWidth={1.75} /></span></span>}
        </a>
      ) })}
    </p>
  );
}
