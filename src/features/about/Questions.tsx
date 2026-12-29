'use client';
import { ChevronDown } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Pilules } from '@/components/Pilules';
import { MUSIQUE } from '@/config';
import questions from '@/contenu/questions.json';
import type { Langue } from '@/lib/preferences';

const COURBE = 'cubic-bezier(.32, .72, 0, 1)', DUREE = 320;
/**
 * Une réponse à la fois. Les questions du dessous glissent et la découvrent, ou la recouvrent : rien ne change de taille pendant le mouvement.
 * `sortante` : la réponse qu'on referme, laissée sous les questions le temps qu'elles reviennent.
 */
export function Questions() {
  const langue = useLocale() as Langue, id = useId(), liste = useRef<HTMLDivElement>(null), [ouverte, setOuverte] = useState<string | null>(null), [sortante, setSortante] = useState<string | null>(null), avant = useRef<Map<string, number> | null>(null);
  const rangs = () => [...liste.current!.querySelectorAll<HTMLElement>('[data-rang]')];

  function basculer(x: string) {
    avant.current = new Map(rangs().map((e) => [e.dataset.rang!, e.getBoundingClientRect().top])); setSortante(ouverte); setOuverte(ouverte === x ? null : x);
  }
  useLayoutEffect(() => {
    const l = avant.current; avant.current = null; if (!l) return; const doux = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const e of rangs()) {
      for (const a of e.getAnimations()) a.cancel(); const d = l.get(e.dataset.rang!)! - e.getBoundingClientRect().top; if (doux || Math.abs(d) < 1) continue;
      e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: DUREE, easing: COURBE });
    }
    const p = ouverte && liste.current!.querySelector('[data-reponse="ouverte"]'); if (p) p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: doux ? 120 : 260, easing: 'ease-out' });
    const fin = setTimeout(() => setSortante(null), DUREE); return () => clearTimeout(fin);
  }, [ouverte]);

  return (
    <Pilules className="questions"><div ref={liste}>
      {questions[langue].filter((x) => MUSIQUE || x.id !== 'musique').map((x) => { const oui = ouverte === x.id; return (
        <div key={x.id} data-rang={x.id} className="question">
          <h3><button type="button" data-pilule="" aria-expanded={oui} aria-controls={`${id}-${x.id}`} onClick={() => basculer(x.id)}>{x.q}<ChevronDown aria-hidden size={20} strokeWidth={1.75} /></button></h3>
          <p id={`${id}-${x.id}`} data-reponse={oui ? 'ouverte' : sortante === x.id ? 'sortante' : 'fermee'} hidden={!oui && sortante !== x.id} aria-hidden={!oui}>{x.r}</p>
        </div>
      ); })}
    </div></Pilules>
  );
}
