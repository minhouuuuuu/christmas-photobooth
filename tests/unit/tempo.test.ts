import { describe, expect, it } from 'vitest';
import { calendrier, estimerTempo, etat, tempoTape } from '@/lib/audio/tempo';

describe('calendrier', () => {
  it.each([[70, 4], [90, 3], [112, 4], [128, 4], [160, 3], [170, 4]])('%i bpm à %i temps : huit photos sur un temps fort', (bpm, tempsParMesure) => {
    const cal = calendrier({ bpm, tempsParMesure, premierTemps: 0.4, debut: 12 });
    expect(cal.photos).toHaveLength(8);
    expect(cal.ecart).toBeGreaterThanOrEqual(2.1);
    expect(cal.premier).toBeGreaterThanOrEqual(0);
    for (const p of cal.photos) {
      const appuis = (p + 12 - 0.4) / (tempsParMesure % 2 ? cal.mesure : cal.mesure / 2);      // début ou milieu de mesure, jamais entre deux temps
      expect(Math.abs(appuis - Math.round(appuis))).toBeLessThan(1e-6);
    }
  });
  it('rend la pose et sa progression', () => {
    const cal = calendrier({ bpm: 120, tempsParMesure: 4, premierTemps: 0, debut: 0 });
    expect(etat(cal, 0)).toMatchObject({ pose: 0, avance: 0, finie: false });
    expect(etat(cal, cal.photos[2] + 0.001).pose).toBe(3);
    expect(etat(cal, cal.fin).finie).toBe(true);
  });
});

it('retrouve le tempo d’une piste de clics', () => {
  const sr = 22050, mono = new Float32Array(sr * 20);
  for (let t = 0.25; t < 20; t += 0.5) for (let i = 0; i < 900; i++) mono[Math.round(t * sr) + i] = Math.sin(i * 0.02) * Math.exp(-i / 200);
  expect(estimerTempo(mono, sr).bpm).toBeCloseTo(120, 0);
});

it('mesure le tempo tapé', () => {
  expect(tempoTape([0, 0.5, 1])).toBeNull();
  expect(tempoTape([0, 0.5, 1, 1.5, 2])).toBe(120);
});
