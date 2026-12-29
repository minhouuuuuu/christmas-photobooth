import { describe, expect, it } from 'vitest';
import { CENTER, cutOut, moveCrop, fromCenter, toCenter, ZOOM_MAX, type Placement } from '@/lib/crop';
import { cropWindow } from '@/lib/film/film';

const cases: [number, number, number][] = [[1600, 900, 0.8], [900, 1600, 0.8], [1000, 1000, 4 / 3], [800, 1000, 0.8]], settings: Placement[] = [CENTER, { x: 0, y: 1, zoom: 1 }, { x: 0.2, y: 0.7, zoom: 2.4 }, { x: 1, y: 0, zoom: ZOOM_MAX }];
describe('crop', () => {
  it('always fills the area, without leaving the image or distorting it', () => {
    for (const [w, h, r] of cases) for (const p of settings) { const d = cutOut(w, h, r, p); expect(d.w / d.h).toBeCloseTo(r); expect(d.x).toBeGreaterThanOrEqual(-1e-9); expect(d.y).toBeGreaterThanOrEqual(-1e-9); expect(d.x + d.w).toBeLessThanOrEqual(w + 1e-6); expect(d.y + d.h).toBeLessThanOrEqual(h + 1e-6); }
  });
  it('dragging follows the finger: 10 px to the right show 10 px more on the left', () => {
    const a = cutOut(1600, 900, 0.8, CENTER), b = cutOut(1600, 900, 0.8, moveCrop(1600, 900, 0.8, CENTER, 300, { dx: 10 })); expect(a.x - b.x).toBeCloseTo((10 * a.w) / 300); expect(b.y).toBe(a.y);
  });
  it('zooming keeps the touched point under the finger', () => {
    const p = moveCrop(1600, 900, 0.8, CENTER, 300, { k: 2, px: 0.3, py: 0.6 }), a = cutOut(1600, 900, 0.8, CENTER), b = cutOut(1600, 900, 0.8, p); expect(p.zoom).toBe(2); expect(b.x + b.w * 0.3).toBeCloseTo(a.x + a.w * 0.3); expect(b.y + b.h * 0.6).toBeCloseTo(a.y + a.h * 0.6);
  });
  it('stops at the edges and at the zoom limits', () => {
    expect(moveCrop(1600, 900, 0.8, CENTER, 300, { dx: 9999 }).x).toBe(0); expect(moveCrop(1600, 900, 0.8, CENTER, 300, { dx: -9999 }).x).toBe(1); expect(moveCrop(1600, 900, 0.8, CENTER, 300, { dy: 500 }).y).toBe(0.5);
    expect(moveCrop(1600, 900, 0.8, CENTER, 300, { k: 99 }).zoom).toBe(ZOOM_MAX); expect(moveCrop(1600, 900, 0.8, CENTER, 300, { k: 0.01 }).zoom).toBe(1);
  });
  it('photos go through their centre and come back to the same place', () => {
    for (const [w, h, r] of cases) for (const p of settings) { const c = toCenter(w, h, r, p), a = cutOut(w, h, r, p), b = cropWindow(w, h, r, c), d = cutOut(w, h, r, fromCenter(w, h, r, c)); for (const k of ['x', 'y', 'w', 'h'] as const) { expect(b[k]).toBeCloseTo(a[k]); expect(d[k]).toBeCloseTo(a[k]); } }
  });
});
