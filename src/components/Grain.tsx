'use client';
import { useEffect, useRef } from 'react';
import { tuileGrain } from '@/lib/skins/skins';

let tuile: string | null = null;

/** Grain commun au tableau et à la cabine : c'est lui qui les fait tenir dans la même matière. */
export function Grain({ trou }: { trou?: { x: number; y: number; w: number; h: number } }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // sur un écran fin, un grain par pixel CSS se voit comme des pavés
    tuile ??= tuileGrain(devicePixelRatio >= 2 ? 512 : 256).toDataURL();
    if (ref.current) Object.assign(ref.current.style, { backgroundImage: `url(${tuile})`, backgroundSize: '256px' });
  }, []);
  // les photos ont leur propre grain : on évide la vitre du viseur
  const { x, y, w, h } = trou ?? { x: 0, y: 0, w: 0, h: 0 };
  const clipPath = trou ? `path(evenodd, "M0 0H9999V9999H0ZM${x} ${y}h${w}v${h}h${-w}Z")` : undefined;
  return <div ref={ref} aria-hidden style={{ clipPath }} className="pointer-events-none absolute inset-0 opacity-45 mix-blend-soft-light" />;
}
