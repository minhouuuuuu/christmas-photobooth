import { describe, expect, it } from 'vitest';
import { BUTTONS, geometry, zoom } from '@/features/booth/geometry';

describe.each([[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]])('%i × %i', (W, H) => {
  const g = geometry(W, H);
  it('fits the screen, with room for the shutter', () => {
    expect(g.X).toBeGreaterThanOrEqual(0); expect(g.X + g.L).toBeLessThanOrEqual(W); expect(g.Y + g.T).toBeLessThan(H);
    expect(g.target.x).toBeGreaterThanOrEqual(0); expect(g.target.y + g.target.h).toBeLessThanOrEqual(H - 200);
  });
  it('keeps a 4:3 photo and a frame inside the door', () => {
    expect((g.target.w - 2 * g.target.e) / (g.target.h - 2 * g.target.e)).toBeCloseTo(4 / 3, 5);
    expect(g.viewfinder.w).toBeLessThan(g.door.w); expect(g.viewfinder.y + g.viewfinder.h).toBeLessThan(g.door.y + g.door.h);
  });
  it('keeps the entry buttons on the curtain, under the garland', () => {
    expect(g.button.y).toBeGreaterThan(g.door.y + g.door.h * 0.3); expect(g.button.y + BUTTONS).toBeLessThanOrEqual(g.door.y + g.door.h);
  });
  it('leaves from the booth and ends exactly on the viewfinder', () => {
    const a = zoom(g, 0), b = zoom(g, 1);
    expect([a.world.x, a.world.y, a.world.s].map((v) => Math.round(v * 1e6) / 1e6 + 0)).toEqual([0, 0, 1]);
    expect(a.viewfinder.s).toBeCloseTo(g.viewfinder.w / g.target.w); expect(b.viewfinder.x).toBeCloseTo(0); expect(b.viewfinder.y).toBeCloseTo(0); expect(b.viewfinder.s).toBeCloseTo(1);
  });
});
