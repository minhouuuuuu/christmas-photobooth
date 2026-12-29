'use client';
import { ChevronDown } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Pills } from '@/components/Pills';
import { MUSIC } from '@/config';
import questions from '@/content/questions.json';
import type { Lang } from '@/lib/preferences';

const EASE = 'cubic-bezier(.32, .72, 0, 1)', DURATION = 320;
/**
 * One answer at a time. The questions below slide and uncover it, or cover it again: nothing changes size during the movement.
 * `leaving`: the answer being closed, left under the questions until they come back.
 */
export function Questions() {
  const lang = useLocale() as Lang, id = useId(), list = useRef<HTMLDivElement>(null), [open, setOpen] = useState<string | null>(null), [leaving, setLeaving] = useState<string | null>(null), before = useRef<Map<string, number> | null>(null);
  const rows = () => [...list.current!.querySelectorAll<HTMLElement>('[data-rank]')];

  function toggle(x: string) {
    before.current = new Map(rows().map((e) => [e.dataset.rank!, e.getBoundingClientRect().top])); setLeaving(open); setOpen(open === x ? null : x);
  }
  useLayoutEffect(() => {
    const l = before.current; before.current = null; if (!l) return; const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const e of rows()) {
      for (const a of e.getAnimations()) a.cancel(); const d = l.get(e.dataset.rank!)! - e.getBoundingClientRect().top; if (reduced || Math.abs(d) < 1) continue;
      e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: DURATION, easing: EASE });
    }
    const p = open && list.current!.querySelector('[data-answer="open"]'); if (p) p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 120 : 260, easing: 'ease-out' });
    const end = setTimeout(() => setLeaving(null), DURATION); return () => clearTimeout(end);
  }, [open]);

  return (
    <Pills className="questions"><div ref={list}>
      {questions[lang].filter((x) => MUSIC || x.id !== 'music').map((x) => { const yes = open === x.id; return (
        <div key={x.id} data-rank={x.id} className="question">
          <h3><button type="button" data-pill="" aria-expanded={yes} aria-controls={`${id}-${x.id}`} onClick={() => toggle(x.id)}>{x.q}<ChevronDown aria-hidden size={20} strokeWidth={1.75} /></button></h3>
          <p id={`${id}-${x.id}`} data-answer={yes ? 'open' : leaving === x.id ? 'leaving' : 'closed'} hidden={!yes && leaving !== x.id} aria-hidden={!yes}>{x.a}</p>
        </div>
      ); })}
    </div></Pills>
  );
}
