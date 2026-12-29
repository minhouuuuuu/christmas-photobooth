import type { Cue } from '@/lib/audio/sounds';

/** Progress of the strip at time t: it follows the motor's jolts, and stops between two. */
export function progress(r: Cue, t: number) {
  let a = 0, previous = 0;
  for (const c of r.jolts) { if (t < c.t) break; previous = a; a = c.progress; const k = Math.min(1, (t - c.t) / 0.045); if (k < 1) return previous + (a - previous) * k; }
  return a;
}
/** Fall height from 0 to 1, then a small bounce in pixels at the second “thud”. */
export function fall(r: Cue, t: number): { y: number; bounce: number } {
  if (t < r.release) return { y: 0, bounce: 0 };
  if (t < r.impact) return { y: ((t - r.release) / (r.impact - r.release)) ** 2, bounce: 0 };
  const u = (t - r.impact) / 0.13; return { y: 1, bounce: u < 1 ? 3.5 * 4 * u * (1 - u) : 0 };
}
/** The developer: a pale veil from 0.85 in the slot to 0 one and a half seconds after the impact. */
export const veil = (r: Cue, t: number) => (t < r.release ? 0.85 - 0.2 * progress(r, t) : Math.max(0, 0.65 * (1 - (t - r.release) / (r.impact - r.release + 1.5)) ** 1.6 || 0));
