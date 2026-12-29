'use client';
import { useTranslations } from 'next-intl';
import { SEASON } from '@/config';
import { useEffect, useRef, useState } from 'react';

// Four portraits cut out of Renaissance paintings by scripts/cutouts.mjs. Sources in CREDITS.md.
// Around them, three musician angels at Christmas; at Tết, two sprigs and a lantern, taken from the site's drawings by scripts/prelude-tet.mjs.
const PORTRAITS = [['toque', '#34506A'], ['eleonore', '#2F4634'], ['veil', '#8E2C22'], ['bindo', '#C08A3A']] as const;
const PLAY = 2300, PLAY_REDUCED = 800;               // the scene, from the first flash to the exit
const PATIENCE = 3000, MAXIMUM = 7000;           // without the images, we do not wait for the scene; without the page, we open anyway with what we have
const RAYS = Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * 2 * Math.PI, r = i % 2 ? 360 : i % 4 ? 440 : 500, p = (d: number) => `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`; return `M${p(150)}L${p(r)}`; }).join('');
let seen = false;
/** True if the home page has already been shown since the site loaded. */
export const alreadySeen = () => seen;

const Cutout = ({ name }: { name: string }) => <picture><source type="image/avif" srcSet={`/paintings/prelude/${name}.avif`} /><img src={`/paintings/prelude/${name}.webp`} alt="" fetchPriority="high" decoding="async" /></picture>;
const AROUND = { tet: ['lantern', 'nhanh-dao', 'nhanh-mai'], christmas: ['flute', 'fiddle', 'lute'] }[SEASON];
const Angel = ({ name }: { name: string }) => <div className={`angel angel-${name}`}><Cutout name={name} /></div>;

/** While the painting and the booth are being painted: Renaissance characters step into the photobooth. Present from the HTML, before any script. */
export function Prelude({ ready, onLeave }: { ready: boolean; onLeave: () => void }) {
  const t = useTranslations(), [state, setState] = useState<'here' | 'leaving' | 'gone'>(seen ? 'gone' : 'here'), [playing, setPlaying] = useState(false), [view, setView] = useState(false), [late, setLate] = useState(false), scene = useRef<HTMLDivElement>(null);
  useEffect(() => { const id = setTimeout(() => setLate(true), MAXIMUM); return () => clearTimeout(id); }, []);
  useEffect(() => {
    if (!scene.current) return; let alive = true, id = window.setTimeout(() => setView(true), PATIENCE);
    void Promise.all([...scene.current.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))).then(() => {
      if (!alive) return; clearTimeout(id); setPlaying(true); id = window.setTimeout(() => setView(true), matchMedia('(prefers-reduced-motion: reduce)').matches ? PLAY_REDUCED : PLAY);
    });
    return () => { alive = false; clearTimeout(id); };
  }, []);
  const leaving = state === 'here' && ((ready && view) || late);
  useEffect(() => { if (!leaving) return; const id = setTimeout(() => { seen = true; setState('leaving'); onLeave(); }); return () => clearTimeout(id); }, [leaving, onLeave]);
  if (state === 'gone') return null;
  return (
    <div ref={scene} className="prelude" data-playing={playing || undefined} data-leaving={state === 'leaving' || undefined} onClick={() => setView(true)} onTransitionEnd={(e) => { if (e.target === e.currentTarget) setState('gone'); }}>
      <svg aria-hidden className="prelude-rays" viewBox="-500 -500 1000 1000"><path d={RAYS} /></svg>
      <div aria-hidden className="prelude-world">
        <Angel name={AROUND[0]} />
        <div className="prelude-strip">{PORTRAITS.map(([name, tint], n) => <div key={name} className="prelude-cell" style={{ '--n': n, '--tint': tint } as React.CSSProperties}><Cutout name={name} /></div>)}</div>
        <Angel name={AROUND[1]} /><Angel name={AROUND[2]} />
      </div>
      <p role="status" className="sr-only">{t('preparing')}</p>
    </div>
  );
}
