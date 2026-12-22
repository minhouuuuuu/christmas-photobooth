import { describe, expect, it } from 'vitest';
import { CENTRE, decouper, deplacer, depuisCentre, versCentre, ZOOM_MAX, type Placement } from '@/lib/cadrage';
import { fenetre } from '@/lib/film/film';

const cas: [number, number, number][] = [[1600, 900, 0.8], [900, 1600, 0.8], [1000, 1000, 4 / 3], [800, 1000, 0.8]], reglages: Placement[] = [CENTRE, { x: 0, y: 1, zoom: 1 }, { x: 0.2, y: 0.7, zoom: 2.4 }, { x: 1, y: 0, zoom: ZOOM_MAX }];
describe('cadrage', () => {
  it('remplit toujours la zone, sans sortir de l’image ni la déformer', () => {
    for (const [w, h, r] of cas) for (const p of reglages) { const d = decouper(w, h, r, p); expect(d.w / d.h).toBeCloseTo(r); expect(d.x).toBeGreaterThanOrEqual(-1e-9); expect(d.y).toBeGreaterThanOrEqual(-1e-9); expect(d.x + d.w).toBeLessThanOrEqual(w + 1e-6); expect(d.y + d.h).toBeLessThanOrEqual(h + 1e-6); }
  });
  it('glisser suit le doigt : 10 px à droite montrent 10 px de plus à gauche', () => {
    const a = decouper(1600, 900, 0.8, CENTRE), b = decouper(1600, 900, 0.8, deplacer(1600, 900, 0.8, CENTRE, 300, { dx: 10 })); expect(a.x - b.x).toBeCloseTo((10 * a.w) / 300); expect(b.y).toBe(a.y);
  });
  it('zoomer garde sous le doigt le point qu’il touche', () => {
    const p = deplacer(1600, 900, 0.8, CENTRE, 300, { k: 2, px: 0.3, py: 0.6 }), a = decouper(1600, 900, 0.8, CENTRE), b = decouper(1600, 900, 0.8, p); expect(p.zoom).toBe(2); expect(b.x + b.w * 0.3).toBeCloseTo(a.x + a.w * 0.3); expect(b.y + b.h * 0.6).toBeCloseTo(a.y + a.h * 0.6);
  });
  it('s’arrête aux bords et aux limites du zoom', () => {
    expect(deplacer(1600, 900, 0.8, CENTRE, 300, { dx: 9999 }).x).toBe(0); expect(deplacer(1600, 900, 0.8, CENTRE, 300, { dx: -9999 }).x).toBe(1); expect(deplacer(1600, 900, 0.8, CENTRE, 300, { dy: 500 }).y).toBe(0.5);
    expect(deplacer(1600, 900, 0.8, CENTRE, 300, { k: 99 }).zoom).toBe(ZOOM_MAX); expect(deplacer(1600, 900, 0.8, CENTRE, 300, { k: 0.01 }).zoom).toBe(1);
  });
  it('les photos passent par leur centre et reviennent au même endroit', () => {
    for (const [w, h, r] of cas) for (const p of reglages) { const c = versCentre(w, h, r, p), a = decouper(w, h, r, p), b = fenetre(w, h, r, c), d = decouper(w, h, r, depuisCentre(w, h, r, c)); for (const k of ['x', 'y', 'w', 'h'] as const) { expect(b[k]).toBeCloseTo(a[k]); expect(d[k]).toBeCloseTo(a[k]); } }
  });
});
