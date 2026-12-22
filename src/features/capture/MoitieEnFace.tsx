'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { moitieEnFace, type Duo } from '@/lib/distance/duo';
import { silhouette } from '@/lib/distance/moities';
import { tirer } from '@/lib/film/film';
import { reglage, type FilmId } from '@/lib/film/presets';
import { nouvellePhoto } from '@/lib/studio';

/** Dans le viseur, le côté de l'autre : sa photo, sur la même pellicule, ou sa place vide. */
export function MoitieEnFace({ duo, k, film, nommee }: { duo: Duo; k: number; film: FilmId; /** Dit à qui est la place, tant que la séance n'a pas commencé. */ nommee: boolean }) {
  const t = useTranslations(), ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current!, m = moitieEnFace(k); if (m) tirer(nouvellePhoto(m), reglage(film), 480, 720, c); else { c.width = 480; c.height = 720; silhouette(c.getContext('2d')!, 0, 480, 720); } }, [duo, k, film]);
  return <div className={`absolute inset-y-0 w-1/2 ${duo.cote === 'gauche' ? 'right-0' : 'left-0'}`}><canvas ref={ref} aria-hidden data-moitie={duo.role} className="h-full w-full object-cover" />{nommee && duo.role === 'premier' && <p className="absolute inset-x-1 bottom-2 text-center text-[length:var(--t-13)] font-semibold text-encre">{t('apartSpot')}</p>}</div>;
}
