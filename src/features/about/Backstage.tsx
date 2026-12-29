'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { Pills } from '@/components/Pills';
import { Author } from './Author';
import { Feedback } from './Feedback';
import { Questions } from './Questions';

const VIEWS = [['help', Questions], ['maker', Author], ['feedback', Feedback]] as const;
export type Preview = (typeof VIEWS)[number][0];

/** Questions, author, feedback: a single sheet, three panes side by side. Each keeps its position and what was written in it. It opens over the session without losing anything. */
export function Backstage({ initial, onClose }: { initial: Preview; onClose: () => void }) {
  const t = useTranslations(), [view, setView] = useState<Preview>(initial), n = VIEWS.findIndex(([v]) => v === view);
  function onKeyboard(e: React.KeyboardEvent<HTMLElement>) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return; const k = (n + step + VIEWS.length) % VIEWS.length; setView(VIEWS[k][0]); (e.currentTarget.querySelectorAll('[role="tab"]')[k] as HTMLElement).focus();
  }
  return (
    <Sheet title={t(view)} onClose={onClose} careful={view === 'feedback'} className="sheet-tall">
      <Pills role="tablist" className="segments" onKeyDown={onKeyboard}>{VIEWS.map(([v]) => <button key={v} type="button" role="tab" tabIndex={view === v ? 0 : -1} data-pill={view === v ? 'yes' : ''} aria-selected={view === v} onClick={() => setView(v)}>{t(v)}</button>)}</Pills>
      <div className="panes">{VIEWS.map(([v, Content], k) => <div key={v} role="tabpanel" aria-label={t(v)} inert={k !== n} data-side={k < n ? 'left' : k > n ? 'right' : undefined} className="pane"><Content /></div>)}</div>
    </Sheet>
  );
}
