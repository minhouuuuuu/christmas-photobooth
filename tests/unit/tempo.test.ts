import { describe, expect, it } from 'vitest';
import { makeSchedule, estimateTempo, state, tappedTempo } from '@/lib/audio/tempo';

describe('schedule', () => {
  it.each([[70, 4], [90, 3], [112, 4], [128, 4], [160, 3], [170, 4]])('%i bpm in %i beats: eight photos on a downbeat', (bpm, beatsPerBar) => {
    const cal = makeSchedule({ bpm, beatsPerBar, firstBeat: 0.4, start: 12 });
    expect(cal.photos).toHaveLength(8);
    expect(cal.gap).toBeGreaterThanOrEqual(2.1);
    expect(cal.first).toBeGreaterThanOrEqual(0);
    for (const p of cal.photos) {
      const taps = (p + 12 - 0.4) / (beatsPerBar % 2 ? cal.bar : cal.bar / 2);      // start or middle of a bar, never between two beats
      expect(Math.abs(taps - Math.round(taps))).toBeLessThan(1e-6);
    }
  });
  it('returns the pose and its progress', () => {
    const cal = makeSchedule({ bpm: 120, beatsPerBar: 4, firstBeat: 0, start: 0 });
    expect(state(cal, 0)).toMatchObject({ pose: 0, progress: 0, finished: false });
    expect(state(cal, cal.photos[2] + 0.001).pose).toBe(3);
    expect(state(cal, cal.end).finished).toBe(true);
  });
});

it('recovers the tempo of a click track', () => {
  const sr = 22050, mono = new Float32Array(sr * 20);
  for (let t = 0.25; t < 20; t += 0.5) for (let i = 0; i < 900; i++) mono[Math.round(t * sr) + i] = Math.sin(i * 0.02) * Math.exp(-i / 200);
  expect(estimateTempo(mono, sr).bpm).toBeCloseTo(120, 0);
});

it('measures the tapped tempo', () => {
  expect(tappedTempo([0, 0.5, 1])).toBeNull();
  expect(tappedTempo([0, 0.5, 1, 1.5, 2])).toBe(120);
});
