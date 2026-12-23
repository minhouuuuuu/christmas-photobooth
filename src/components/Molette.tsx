'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';

type Props = {
  nom: string; min: number; max: number; valeur: number; surChange: (v: number) => void;
  /** Là où l'aimant attire et où ramène un double appui : la valeur d'origine, qui n'est pas toujours zéro. */
  origine: number; /** la plus petite variation */ pas?: number; /** l'écart entre deux graduations */ trait?: number;
  lire?: (v: number) => string;
};
const ECART = 10, SEUIL = 6, AIMANT = 12, ELASTIQUE = 24, RAIDEUR = 21, FREIN = 0.99;
export const pourcent = (v: number) => String(Math.round(v * 100)).replace('-', '−');

/**
 * Une règle graduée qui glisse sous une aiguille fixe, comme sur un appareil photo.
 * Le vrai curseur reste là, invisible : il porte le nom, la valeur et le clavier. Le doigt, lui, déplace la règle,
 * car un `input range` de Safari ne connaît ni l'élan, ni l'aimant, ni le double appui.
 */
export function Molette({ nom, min, max, valeur, surChange, origine, pas = 0.01, trait = 0.05, lire = pourcent }: Props) {
  const bande = useRef<HTMLDivElement>(null), filet = useRef<HTMLElement>(null), px = ECART / trait;
  const m = useRef({ x: valeur, v: 0, cible: valeur, dit: valeur, boucle: 0, muet: true });
  const geste = useRef<{ id: number; x0: number; de: number; glisse: boolean; points: [t: number, x: number][] } | null>(null), appui = useRef({ t: 0, x: 0 });
  const dire = useRef(surChange); useEffect(() => { dire.current = surChange; });

  const borner = (v: number) => Math.min(max, Math.max(min, v)), arrondir = (v: number) => Number((Math.round(borner(v) / pas) * pas).toFixed(4));
  const peindre = () => {
    const { x } = m.current; bande.current!.style.transform = `translate3d(${(min - x) * px}px, 0, 0)`; filet.current!.style.transform = `scaleX(${(borner(x) - origine) * px})`;
    if (m.current.muet) return; const v = arrondir(x); if (v !== m.current.dit) { m.current.dit = v; dire.current(v); }
  };
  const arreter = () => { cancelAnimationFrame(m.current.boucle); m.current.boucle = 0; };
  /** Un ressort sans rebond, qui repart de la position et de la vitesse du moment. */
  const aller = (cible: number, muet = false) => {
    const e = m.current; arreter(); e.cible = cible; e.muet = muet;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { e.x = cible; e.v = 0; peindre(); return; }
    let avant = performance.now();
    const suite = (t: number) => {
      const d = Math.min(0.032, Math.max(0, t - avant) / 1000), ecart = e.x - e.cible, c = e.v + RAIDEUR * ecart, k = Math.exp(-RAIDEUR * d); avant = t;
      e.x = e.cible + (ecart + c * d) * k; e.v = (e.v - RAIDEUR * c * d) * k;
      const fini = Math.abs(e.x - e.cible) * px < 0.2 && Math.abs(e.v) * px < 4; if (fini) { e.x = e.cible; e.v = 0; }
      peindre(); e.boucle = fini ? 0 : requestAnimationFrame(suite);
    };
    e.boucle = requestAnimationFrame(suite);
  };
  const poser = (v: number) => aller(Math.abs(v - origine) * px < AIMANT ? origine : arrondir(v));

  useLayoutEffect(() => { peindre(); return arreter; }, []); // eslint-disable-line react-hooks/exhaustive-deps -- la première image seulement
  // une valeur venue d'ailleurs (annuler, pincer, clavier) : la règle la rejoint sans la répéter
  useEffect(() => { const e = m.current; if (valeur === e.dit) return; e.dit = valeur; if (!geste.current) aller(valeur, true); });  

  const lacher = (e: React.PointerEvent, annule: boolean) => {
    const g = geste.current; if (!g || g.id !== e.pointerId) return; geste.current = null; const s = m.current;
    if (g.glisse) {
      const recents = g.points.filter(([t]) => e.timeStamp - t < 90), a = recents[0], b = recents.at(-1), vite = !annule && a && b && b[0] > a[0] ? -(b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0;      // px/s
      s.v = vite / px; poser(borner(s.x + (vite / 1000) * FREIN / (1 - FREIN) / px)); return;
    }
    if (annule) { poser(s.x); return; }
    const p = appui.current; if (e.timeStamp - p.t < 300 && Math.abs(e.clientX - p.x) < 20) { appui.current = { t: 0, x: 0 }; aller(origine); return; }
    appui.current = { t: e.timeStamp, x: e.clientX }; const r = e.currentTarget.getBoundingClientRect(); poser(borner(s.x + (e.clientX - r.left - r.width / 2) / px));
  };
  const n = Math.round((max - min) / trait), zero = Math.round((origine - min) / trait);
  return (
    <div
      className="molette" title={nom}
      onPointerDown={(e) => { if (e.button || geste.current) return; e.currentTarget.setPointerCapture(e.pointerId); arreter(); m.current.v = 0; m.current.muet = false; geste.current = { id: e.pointerId, x0: e.clientX, de: m.current.x, glisse: false, points: [[e.timeStamp, e.clientX]] }; }}
      onPointerMove={(e) => {
        const g = geste.current; if (!g || g.id !== e.pointerId) return; const d = e.clientX - g.x0;
        if (!g.glisse) { if (Math.abs(d) < SEUIL) return; g.glisse = true; g.x0 += Math.sign(d) * SEUIL; }
        g.points.push([e.timeStamp, e.clientX]); if (g.points.length > 8) g.points.shift();
        const x = g.de - (e.clientX - g.x0) / px, dedans = borner(x), trop = (x - dedans) * px;
        m.current.x = dedans + Math.sign(trop) * ELASTIQUE * (1 - 1 / (1 + Math.abs(trop) * 0.55 / ELASTIQUE)) / px; peindre();
      }}
      onPointerUp={(e) => lacher(e, false)} onPointerCancel={(e) => lacher(e, true)}
    >
      <output aria-hidden>{lire(valeur)}</output>
      <div className="molette-regle" aria-hidden>
        <div ref={bande} className="molette-bande">
          {Array.from({ length: n + 1 }, (_, k) => <i key={k} data-sorte={k === zero ? 'origine' : (k - zero) % 5 ? undefined : 'long'} style={{ left: k * ECART }} />)}
          <b ref={filet} style={{ left: (origine - min) * px }} />
        </div>
      </div>
      <input
        type="range" aria-label={nom} aria-valuetext={lire(valeur)} min={min} max={max} step={pas} value={valeur} onChange={(e) => surChange(Number(e.target.value))}
        onKeyDown={(e) => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (s) { e.preventDefault(); surChange(arrondir(valeur + s * trait)); } }}
      />
    </div>
  );
}
