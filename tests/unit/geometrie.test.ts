import { describe, expect, it } from 'vitest';
import { BOUTONS, geometrie, zoom } from '@/features/booth/geometrie';

describe.each([[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]])('%i × %i', (W, H) => {
  const g = geometrie(W, H);
  it('tient dans l’écran, avec la place du déclencheur', () => {
    expect(g.X).toBeGreaterThanOrEqual(0); expect(g.X + g.L).toBeLessThanOrEqual(W); expect(g.Y + g.T).toBeLessThan(H);
    expect(g.cible.x).toBeGreaterThanOrEqual(0); expect(g.cible.y + g.cible.h).toBeLessThanOrEqual(H - 200);
  });
  it('garde une photo en 4:3 et un cadre à l’intérieur de la porte', () => {
    expect((g.cible.w - 2 * g.cible.e) / (g.cible.h - 2 * g.cible.e)).toBeCloseTo(4 / 3, 5);
    expect(g.viseur.w).toBeLessThan(g.porte.w); expect(g.viseur.y + g.viseur.h).toBeLessThan(g.porte.y + g.porte.h);
  });
  it('garde les boutons d’entrée sur le rideau, sous la guirlande', () => {
    expect(g.bouton.y).toBeGreaterThan(g.porte.y + g.porte.h * 0.3); expect(g.bouton.y + BOUTONS).toBeLessThanOrEqual(g.porte.y + g.porte.h);
  });
  it('part de la cabine et finit exactement sur le viseur', () => {
    const a = zoom(g, 0), b = zoom(g, 1);
    expect([a.monde.x, a.monde.y, a.monde.s].map((v) => Math.round(v * 1e6) / 1e6 + 0)).toEqual([0, 0, 1]);
    expect(a.viseur.s).toBeCloseTo(g.viseur.w / g.cible.w); expect(b.viseur.x).toBeCloseTo(0); expect(b.viseur.y).toBeCloseTo(0); expect(b.viseur.s).toBeCloseTo(1);
  });
});
