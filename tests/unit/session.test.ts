import { describe, expect, it } from 'vitest';
import { read, freePlan, musicPlan } from '@/features/capture/session';
import { otherPose, choosePoses, POSES } from '@/features/capture/poses';
import tempoMap from '@/lib/audio/tempo-map.json';

const track = { id: 'main' as const, buffer: null, offset: 0, tempoMap, rightsConfirmed: false };
describe('session plan', () => {
  it('the song: eight photos, less than 4 s apart, within the excerpt', () => {
    const p = musicPlan(track, 8);
    for (let i = 1; i < 8; i++) { const e = p.photos[i] - p.photos[i - 1]; expect(e).toBeCloseTo(8 * p.beat); expect(e).toBeGreaterThan(3.2); expect(e).toBeLessThan(3.8); }
    expect(p.end + 0.7).toBeLessThan(tempoMap.duration); expect(p.ticks).toHaveLength(3);
    expect(p.unit / p.beat).toBeCloseTo(Math.round(p.unit / p.beat)); expect(p.unit).toBeGreaterThanOrEqual(0.5); expect(p.unit).toBeLessThan(1);      // 3, 2, 1 on the beats of the music
  });
  it('at your own pace: the delay is respected, then a one-second preview', () => {
    const p = freePlan(5, 4); expect(p.photos[0]).toBe(5); expect(p.photos[1] - p.photos[0]).toBeCloseTo(6);
  });
  it('counts 3, 2, 1 before the photo', () => {
    const p = freePlan(3, 1); expect([0.1, 1.1, 2.1].map((t) => read(p, t).remaining)).toEqual([3, 2, 1]); expect(read(p, 3.1).progress).toBe(1);
    const m = musicPlan({ ...track, tempoMap: { ...tempoMap, bpm: 150 } }, 1); expect(m.unit).toBeCloseTo(0.8);      // a fast song: two beats per digit, otherwise unreadable
  });
});
describe('pose guide', () => {
  it('three sets of eight, unique ids', () => {
    const l = Object.values(POSES); expect(l.map((x) => x.length)).toEqual([8, 8, 8]); expect(new Set(l.flat().map((x) => x.id)).size).toBe(24);
  });
  it('always ends with the free pose and offers no duplicate', () => {
    for (const g of ['duo', 'solo', 'group', 'mixed'] as const) for (const n of [3, 4, 6, 8]) {
      const l = choosePoses(g, n); expect(l).toHaveLength(n); expect(l[n - 1]!.name.vi).toBe('Tự do!'); expect(new Set(l.map((x) => x!.id)).size).toBe(n);
      expect(l.map((x) => x!.id)).not.toContain(otherPose(g, l)?.id);
    }
  });
});
