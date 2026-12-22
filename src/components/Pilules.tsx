'use client';
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

const COURBE = 'cubic-bezier(.32, .72, 0, 1)', DUREE = 320;
type Boite = { x: number; y: number; w: number; h: number };
/** La place d'un élément dans sa boîte, sans les transformations en cours. */
function place(e: HTMLElement, boite: HTMLElement): Boite {
  let x = 0, y = 0; for (let p: HTMLElement | null = e; p && p !== boite; p = p.offsetParent as HTMLElement | null) { x += p.offsetLeft; y += p.offsetTop; }
  return { x, y, w: e.offsetWidth, h: e.offsetHeight };
}

/**
 * Une rangée ou une liste où deux pastilles glissent : l'une suit le curseur (ou le clavier) d'un élément à l'autre, l'autre se pose sur celui qui est choisi.
 * Chaque élément porte `data-pilule`, `"oui"` s'il est choisi. Un mouvement repart de ce qui est à l'écran.
 */
export function Pilules({ className = '', children, ...reste }: React.ComponentProps<'div'>) {
  const boite = useRef<HTMLDivElement>(null), survol = useRef<HTMLElement>(null), choix = useRef<HTMLElement>(null), vise = useRef<HTMLElement | null>(null), places = useRef(new WeakMap<HTMLElement, Boite>());

  const poser = useCallback((p: HTMLElement | null, cible: HTMLElement | null, anime = true) => {
    if (!p) return; if (!cible) { p.style.opacity = '0'; return; }
    const b = place(cible, boite.current!), avant = places.current.get(p), visible = p.style.opacity === '1'; places.current.set(p, b); p.style.opacity = '1';
    if (avant && visible && avant.x === b.x && avant.y === b.y && avant.w === b.w && avant.h === b.h) return;
    const r = p.getBoundingClientRect(), o = boite.current!.getBoundingClientRect(), z = boite.current!; Object.assign(p.style, { width: `${b.w}px`, height: `${b.h}px`, transform: `translate(${b.x}px, ${b.y}px)` });
    for (const a of p.getAnimations()) if (!(a instanceof CSSTransition)) a.cancel();
    if (!anime || !avant || !visible || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    p.animate([{ transform: `translate(${r.x - o.x - z.clientLeft}px, ${r.y - o.y - z.clientTop}px) scale(${r.width / b.w}, ${r.height / b.h})` }, { transform: `translate(${b.x}px, ${b.y}px)` }], { duration: DUREE, easing: COURBE });
  }, []);
  const choisie = () => boite.current!.querySelector<HTMLElement>('[data-pilule="oui"]');

  useLayoutEffect(() => { poser(choix.current, choisie()); if (vise.current) poser(survol.current, vise.current.isConnected ? vise.current : null); });
  useEffect(() => { const o = new ResizeObserver(() => { poser(choix.current, choisie(), false); if (vise.current) poser(survol.current, vise.current, false); }); o.observe(boite.current!); return () => o.disconnect(); }, [poser]);

  const viser = (e: HTMLElement | null) => { vise.current = e; poser(survol.current, e); }, dessous = (x: EventTarget) => (x as HTMLElement).closest<HTMLElement>('[data-pilule]');
  return (
    <div ref={boite} {...reste} className={`pilules ${className}`} onPointerOver={(e) => { if (e.pointerType === 'mouse') { const x = dessous(e.target); if (x && x !== vise.current) viser(x); } }} onPointerLeave={() => viser(null)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) viser(dessous(e.target)); }} onBlur={() => viser(null)}>
      <i ref={survol} aria-hidden className="pilule pilule-survol" /><i ref={choix} aria-hidden className="pilule pilule-choix" />
      {children}
    </div>
  );
}
