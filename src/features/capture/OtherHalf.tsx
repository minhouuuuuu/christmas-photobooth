'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { otherHalf, type Duo } from '@/lib/distance/duo';
import { silhouette } from '@/lib/distance/halves';
import { printPhoto } from '@/lib/film/film';
import { setting, type FilmId } from '@/lib/film/presets';
import { newPhoto } from '@/lib/studio';

/** In the viewfinder, the other person's side: their photo, on the same film, or their empty place. */
export function OtherHalf({ duo, k, film, named }: { duo: Duo; k: number; film: FilmId; /** Says whose place it is, as long as the session has not started. */ named: boolean }) {
  const t = useTranslations(), ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current!, m = otherHalf(k); if (m) printPhoto(newPhoto(m), setting(film), 480, 720, c); else { c.width = 480; c.height = 720; silhouette(c.getContext('2d')!, 0, 480, 720); } }, [duo, k, film]);
  return <div className={`absolute inset-y-0 w-1/2 ${duo.side === 'left' ? 'right-0' : 'left-0'}`}><canvas ref={ref} aria-hidden data-half={duo.role} className="h-full w-full object-cover" />{named && duo.role === 'first' && <p className="absolute inset-x-1 bottom-2 text-center text-[length:var(--t-13)] font-semibold text-ink">{t('apartSpot')}</p>}</div>;
}
