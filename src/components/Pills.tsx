'use client';
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

const EASE = 'cubic-bezier(.32, .72, 0, 1)', DURATION = 320;
type Box = { x: number; y: number; w: number; h: number };
/** An element's place in its box, without the transforms in progress. */
function place(e: HTMLElement, box: HTMLElement): Box {
  let x = 0, y = 0; for (let p: HTMLElement | null = e; p && p !== box; p = p.offsetParent as HTMLElement | null) { x += p.offsetLeft; y += p.offsetTop; }
  return { x, y, w: e.offsetWidth, h: e.offsetHeight };
}

/**
 * A row or a list where two pills slide: one follows the cursor (or the keyboard) from item to item, the other rests on the chosen one.
 * Each item carries `data-pill`, `"yes"` if chosen. A movement starts again from what is on screen.
 */
export function Pills({ className = '', children, ...rest }: React.ComponentProps<'div'>) {
  const box = useRef<HTMLDivElement>(null), hover = useRef<HTMLElement>(null), choice = useRef<HTMLElement>(null), aimed = useRef<HTMLElement | null>(null), places = useRef(new WeakMap<HTMLElement, Box>());

  const put = useCallback((p: HTMLElement | null, target: HTMLElement | null, animated = true) => {
    if (!p) return; if (!target) { p.style.opacity = '0'; return; }
    const b = place(target, box.current!), before = places.current.get(p), visible = p.style.opacity === '1'; places.current.set(p, b); p.style.opacity = '1';
    if (before && visible && before.x === b.x && before.y === b.y && before.w === b.w && before.h === b.h) return;
    const r = p.getBoundingClientRect(), o = box.current!.getBoundingClientRect(), z = box.current!; Object.assign(p.style, { width: `${b.w}px`, height: `${b.h}px`, transform: `translate(${b.x}px, ${b.y}px)` });
    for (const a of p.getAnimations()) if (!(a instanceof CSSTransition)) a.cancel();
    if (!animated || !before || !visible || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    p.animate([{ transform: `translate(${r.x - o.x - z.clientLeft}px, ${r.y - o.y - z.clientTop}px) scale(${r.width / b.w}, ${r.height / b.h})` }, { transform: `translate(${b.x}px, ${b.y}px)` }], { duration: DURATION, easing: EASE });
  }, []);
  const chosen = () => box.current!.querySelector<HTMLElement>('[data-pill="yes"]');

  useLayoutEffect(() => { put(choice.current, chosen()); if (aimed.current) put(hover.current, aimed.current.isConnected ? aimed.current : null); });
  useEffect(() => { const o = new ResizeObserver(() => { put(choice.current, chosen(), false); if (aimed.current) put(hover.current, aimed.current, false); }); o.observe(box.current!); return () => o.disconnect(); }, [put]);

  const aim = (e: HTMLElement | null) => { aimed.current = e; put(hover.current, e); }, elementAt = (x: EventTarget) => (x as HTMLElement).closest<HTMLElement>('[data-pill]');
  return (
    <div ref={box} {...rest} className={`pills ${className}`} onPointerOver={(e) => { if (e.pointerType === 'mouse') { const x = elementAt(e.target); if (x && x !== aimed.current) aim(x); } }} onPointerLeave={() => aim(null)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) aim(elementAt(e.target)); }} onBlur={() => aim(null)}>
      <i ref={hover} aria-hidden className="pill pill-hover" /><i ref={choice} aria-hidden className="pill pill-choice" />
      {children}
    </div>
  );
}
