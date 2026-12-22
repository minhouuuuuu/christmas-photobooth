import type { Repere } from '@/lib/audio/bruitages';

/** Avance de la bande à l'instant t : elle suit les à-coups du moteur, et s'arrête entre deux. */
export function avance(r: Repere, t: number) {
  let a = 0, precedent = 0;
  for (const c of r.acoups) { if (t < c.t) break; precedent = a; a = c.avance; const k = Math.min(1, (t - c.t) / 0.045); if (k < 1) return precedent + (a - precedent) * k; }
  return a;
}
/** Hauteur de chute de 0 à 1, puis petit rebond en pixels au moment du second « toc ». */
export function chute(r: Repere, t: number): { y: number; rebond: number } {
  if (t < r.lacher) return { y: 0, rebond: 0 };
  if (t < r.impact) return { y: ((t - r.lacher) / (r.impact - r.lacher)) ** 2, rebond: 0 };
  const u = (t - r.impact) / 0.13; return { y: 1, rebond: u < 1 ? 3.5 * 4 * u * (1 - u) : 0 };
}
/** Le révélateur : voile pâle de 0,85 dans la fente à 0 une seconde et demie après l'impact. */
export const voile = (r: Repere, t: number) => (t < r.lacher ? 0.85 - 0.2 * avance(r, t) : Math.max(0, 0.65 * (1 - (t - r.lacher) / (r.impact - r.lacher + 1.5)) ** 1.6 || 0));
