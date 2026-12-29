// What is costly the first time is prepared while nothing moves: the next screen only has to show it.
let held = false, last = 0, attached = false;
/** An animation driven by code is running (the machine is printing): work done ahead waits. */
export const animation = { running: false };

function attach() {
  if (attached) return; attached = true; const o = { capture: true, passive: true }, end = () => { held = false; last = performance.now(); };
  addEventListener('pointerdown', () => { held = true; last = performance.now(); }, o); addEventListener('keydown', () => { last = performance.now(); }, o); addEventListener('wheel', () => { last = performance.now(); }, o);
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, end, o);
}
/** No screen transition, no finger down, no tap just released. */
const idle = () => !held && !animation.running && performance.now() - last > 450 && !document.hidden && !document.documentElement.dataset.direction;

/** Does a list of small jobs, one by one, letting the page breathe in between. An error stops nothing: the job will be redone in its own time. Returns what it takes to stop everything. */
export function runAhead(jobs: Iterable<() => unknown>, delay = 0): () => void {
  attach(); const l = jobs[Symbol.iterator](); let alive = true, id = 0;
  const nextJob = async () => {
    if (!alive) return; if (!idle()) { id = window.setTimeout(nextJob, 120); return; }
    const t = performance.now(); let x; try { x = l.next(); if (x.done) return; await x.value(); } catch { if (!x) return; }
    const duration = performance.now() - t; if (alive) id = window.setTimeout(nextJob, duration < 6 ? 4 : Math.min(160, duration * 1.3));
  };
  id = window.setTimeout(nextJob, delay); return () => { alive = false; clearTimeout(id); };
}

/** Waits for the end of a screen transition. */
export const whenSettled = async () => { while (document.documentElement.dataset.direction) await new Promise((ok) => setTimeout(ok, 40)); };
/** A job cut into steps, to slip into a list of jobs. */
export function* inSteps(g: Generator<void, unknown>): Generator<() => unknown> { for (let finished = false; !finished;) yield () => { finished = !!g.next().done; }; }
/** The next frame, once this one is on screen. */
export const breathe = () => new Promise<void>((ok) => { if (document.hidden) setTimeout(ok); else requestAnimationFrame(() => setTimeout(ok)); });
/** Runs a job cut into steps, one step per frame. `null` if it is no longer needed. */
export async function runSteps<T>(step: Generator<void, T>, useful: () => boolean): Promise<T | null> {
  for (;;) { const x = step.next(); if (x.done) return x.value; await breathe(); if (!useful()) return null; }
}
