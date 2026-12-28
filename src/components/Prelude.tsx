'use client';
import { useTranslations } from 'next-intl';
import { SAISON } from '@/config';
import { useEffect, useRef, useState } from 'react';

// Quatre portraits découpés dans des tableaux de la Renaissance par scripts/decoupes.mjs. Sources dans CREDITS.md.
// Autour d'eux, trois anges musiciens à Noël ; au Tết, deux rameaux et un lampion, tirés des dessins du site par scripts/prelude-tet.mjs.
const PORTRAITS = [['toque', '#34506A'], ['eleonore', '#2F4634'], ['voile', '#8E2C22'], ['bindo', '#C08A3A']] as const;
const JEU = 2300, JEU_CALME = 800;               // la scène, du premier éclair au départ
const PATIENCE = 3000, MAXIMUM = 7000;           // sans les images, on n'attend pas la scène ; sans la page, on ouvre quand même avec ce qu'on a
const RAYONS = Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * 2 * Math.PI, r = i % 2 ? 360 : i % 4 ? 440 : 500, p = (d: number) => `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`; return `M${p(150)}L${p(r)}`; }).join('');
let vu = false;
/** Vrai si la page d'accueil a déjà été montrée depuis le chargement du site. */
export const dejaVu = () => vu;

const Decoupe = ({ nom }: { nom: string }) => <picture><source type="image/avif" srcSet={`/paintings/prelude/${nom}.avif`} /><img src={`/paintings/prelude/${nom}.webp`} alt="" fetchPriority="high" decoding="async" /></picture>;
const AUTOUR = { tet: ['lampion', 'nhanh-dao', 'nhanh-mai'], noel: ['flute', 'vielle', 'luth'] }[SAISON];
const Ange = ({ nom }: { nom: string }) => <div className={`ange ange-${nom}`}><Decoupe nom={nom} /></div>;

/** Pendant que le tableau et la cabine se peignent : des personnages de la Renaissance passent au photobooth. Présent dès le HTML, avant tout script. */
export function Prelude({ pret, surDepart }: { pret: boolean; surDepart: () => void }) {
  const t = useTranslations(), [etat, setEtat] = useState<'la' | 'part' | 'partie'>(vu ? 'partie' : 'la'), [joue, setJoue] = useState(false), [vue, setVue] = useState(false), [tard, setTard] = useState(false), scene = useRef<HTMLDivElement>(null);
  useEffect(() => { const id = setTimeout(() => setTard(true), MAXIMUM); return () => clearTimeout(id); }, []);
  useEffect(() => {
    if (!scene.current) return; let vivant = true, id = window.setTimeout(() => setVue(true), PATIENCE);
    void Promise.all([...scene.current.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))).then(() => {
      if (!vivant) return; clearTimeout(id); setJoue(true); id = window.setTimeout(() => setVue(true), matchMedia('(prefers-reduced-motion: reduce)').matches ? JEU_CALME : JEU);
    });
    return () => { vivant = false; clearTimeout(id); };
  }, []);
  const partir = etat === 'la' && ((pret && vue) || tard);
  useEffect(() => { if (!partir) return; const id = setTimeout(() => { vu = true; setEtat('part'); surDepart(); }); return () => clearTimeout(id); }, [partir, surDepart]);
  if (etat === 'partie') return null;
  return (
    <div ref={scene} className="prelude" data-joue={joue || undefined} data-part={etat === 'part' || undefined} onClick={() => setVue(true)} onTransitionEnd={(e) => { if (e.target === e.currentTarget) setEtat('partie'); }}>
      <svg aria-hidden className="prelude-rayons" viewBox="-500 -500 1000 1000"><path d={RAYONS} /></svg>
      <div aria-hidden className="prelude-monde">
        <Ange nom={AUTOUR[0]} />
        <div className="prelude-bande">{PORTRAITS.map(([nom, teinte], n) => <div key={nom} className="prelude-case" style={{ '--n': n, '--teinte': teinte } as React.CSSProperties}><Decoupe nom={nom} /></div>)}</div>
        <Ange nom={AUTOUR[1]} /><Ange nom={AUTOUR[2]} />
      </div>
      <p role="status" className="sr-only">{t('preparing')}</p>
    </div>
  );
}
