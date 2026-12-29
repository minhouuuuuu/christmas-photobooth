'use client';
import { useEffect, useRef } from 'react';
import { grainTile } from '@/lib/skins/skins';

let tile: string | null = null;

/** Grain shared by the painting and the booth: it is what makes them hold together as one material. */
export function Grain({ hole }: { hole?: { x: number; y: number; w: number; h: number } }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // on a high-density screen, one grain per CSS pixel looks like cobblestones
    tile ??= grainTile(devicePixelRatio >= 2 ? 512 : 256).toDataURL();
    if (ref.current) Object.assign(ref.current.style, { backgroundImage: `url(${tile})`, backgroundSize: '256px' });
  }, []);
  // photos have their own grain: cut out the viewfinder glass
  const { x, y, w, h } = hole ?? { x: 0, y: 0, w: 0, h: 0 };
  const clipPath = hole ? `path(evenodd, "M0 0H9999V9999H0ZM${x} ${y}h${w}v${h}h${-w}Z")` : undefined;
  return <div ref={ref} aria-hidden style={{ clipPath }} className="pointer-events-none absolute inset-0 opacity-45 mix-blend-soft-light" />;
}
