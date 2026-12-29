import { flushSync } from 'react-dom';
import { create } from 'zustand';

export const STAGES = ['home', 'booth', 'review', 'print', 'decorate', 'finish'] as const;
export type Stage = (typeof STAGES)[number];

/** Allowed transitions. `home → review` is for importing photos. */
const NEXT: Record<Stage, readonly Stage[]> = {
  home: ['booth', 'review'],
  booth: ['review', 'home'],
  review: ['print', 'booth', 'home'],
  print: ['decorate', 'review', 'booth', 'home'],
  decorate: ['finish', 'review'],
  finish: ['decorate', 'home', 'booth'],
};
export const allowed = (from: Stage, to: Stage) => NEXT[from].includes(to);
export const isStage = (x: unknown): x is Stage => STAGES.includes(x as Stage);

type Machine = { stage: Stage; put: (e: Stage) => void };
export const useMachine = create<Machine>((set) => ({ stage: 'home', put: (stage) => set({ stage }) }));

// ---------- going from one stage to another ----------
type Direction = 'forward' | 'back';
let pending: Stage | null = null, last = 0;        // the promised stage, while the browser photographs the screen being left
let initial: Promise<void> | null = null;               // the movement has not been handed to the browser yet

/** The point the camera moves towards: the scene's `data-focus` element. */
function aim() {
  const b = document.querySelector('[data-focus]')?.getBoundingClientRect();
  document.documentElement.style.setProperty('--focus', b ? `${b.x + b.width / 2}px ${b.y + b.height / 2}px` : '50% 45%');
}
/**
 * We move forward into the scene being left, or back out of it: the movement is in globals.css. `onSwap` runs just before the change,
 * once the screen has been photographed: so what it erases does not vanish in plain sight.
 */
function goThrough(to: Stage, direction: Direction, onSwap?: () => void, direct = false) {
  const { stage, put } = useMachine.getState(), n = ++last, root = document.documentElement;
  const change = () => { onSwap?.(); if (n !== last) return; pending = null; put(to); };
  // between home and the booth, the booth does the zooming
  const booth = (to === 'home' || to === 'booth') && (stage === 'home' || stage === 'booth');
  if (direct || booth || document.hidden || !('startViewTransition' in document)) { delete root.dataset.direction; change(); return; }
  pending = to; root.dataset.direction = direction; aim();
  const v = document.startViewTransition(() => { flushSync(change); if (direction === 'back') aim(); });
  // `ready` fails if the transition is skipped (hidden tab, another transition): the stage changes all the same
  const p = (initial = v.ready.catch(() => {}).then(() => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => { if (initial === p) initial = null; ok(); })))));
  const finish = () => { if (n === last) delete root.dataset.direction; }; v.finished.then(finish, finish);
}

/** A heavy drawing, on the next frame. During a transition, it waits until the movement has left: after that, the browser plays it without us. Returns what it takes to cancel it. */
export function afterTakeoff(f: () => void) {
  let alive = true, id = 0; const launch = () => { if (alive) id = requestAnimationFrame(f); };
  if (initial) void initial.then(launch); else launch();
  return () => { alive = false; cancelAnimationFrame(id); };
}

/**
 * Goes forward one stage without changing the URL. `replace` avoids leaving in the history
 * a scene where the back button makes no sense (printing).
 */
export function goTo(to: Stage, { replace = false, onSwap }: { replace?: boolean; onSwap?: () => void } = {}) {
  const stage = pending ?? useMachine.getState().stage;
  if (stage === to) return false;
  if (!allowed(stage, to)) return false;
  const state = { ...history.state, stage: to };
  if (replace) history.replaceState(state, '');
  else history.pushState(state, '');
  goThrough(to, 'forward', onSwap);
  return true;
}

/** To connect once: the phone's back button goes back one stage. */
export function connectHistory() {
  // After a reload, the photos are no longer in memory: start again from home.
  history.replaceState({ ...history.state, stage: 'home' }, '');
  const goBack = (e: PopStateEvent) => {
    const x: unknown = e.state?.stage, to = isStage(x) ? x : 'home', from = pending ?? useMachine.getState().stage;
    goThrough(to, STAGES.indexOf(to) > STAGES.indexOf(from) ? 'forward' : 'back', undefined, e.hasUAVisualTransition);      // Safari already animates the back gesture
  };
  addEventListener('popstate', goBack);
  return () => removeEventListener('popstate', goBack);
}
