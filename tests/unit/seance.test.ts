import { describe, expect, it } from 'vitest';
import { lire, planLibre, planMusique } from '@/features/capture/seance';
import { autrePose, choisirPoses, POSES } from '@/features/capture/poses';
import carte from '@/lib/audio/carte.json';

const piste = { id: 'principal' as const, tampon: null, decalage: 0, carte, droitsConfirmes: false };
describe('plan de séance', () => {
  it('le morceau : huit photos, moins de 4 s d’écart, dans l’extrait', () => {
    const p = planMusique(piste, 8);
    for (let i = 1; i < 8; i++) { const e = p.photos[i] - p.photos[i - 1]; expect(e).toBeCloseTo(8 * p.temps); expect(e).toBeGreaterThan(3.2); expect(e).toBeLessThan(3.8); }
    expect(p.fin + 0.7).toBeLessThan(carte.duree); expect(p.tops).toHaveLength(3);
    expect(p.unite / p.temps).toBeCloseTo(Math.round(p.unite / p.temps)); expect(p.unite).toBeGreaterThanOrEqual(0.5); expect(p.unite).toBeLessThan(1);      // 3, 2, 1 sur les temps de la musique
  });
  it('à son rythme : le délai est respecté, puis une seconde d’aperçu', () => {
    const p = planLibre(5, 4); expect(p.photos[0]).toBe(5); expect(p.photos[1] - p.photos[0]).toBeCloseTo(6);
  });
  it('compte 3, 2, 1 avant la photo', () => {
    const p = planLibre(3, 1); expect([0.1, 1.1, 2.1].map((t) => lire(p, t).restant)).toEqual([3, 2, 1]); expect(lire(p, 3.1).avance).toBe(1);
    const m = planMusique({ ...piste, carte: { ...carte, bpm: 150 } }, 1); expect(m.unite).toBeCloseTo(0.8);      // un morceau rapide : deux temps par chiffre, sinon illisible
  });
});
describe('guide de poses', () => {
  it('trois jeux de huit, identifiants uniques', () => {
    const l = Object.values(POSES); expect(l.map((x) => x.length)).toEqual([8, 8, 8]); expect(new Set(l.flat().map((x) => x.id)).size).toBe(24);
  });
  it('finit toujours par la pose libre et ne propose pas de doublon', () => {
    for (const g of ['duo', 'solo', 'group', 'mixed'] as const) for (const n of [3, 4, 6, 8]) {
      const l = choisirPoses(g, n); expect(l).toHaveLength(n); expect(l[n - 1]!.nom.vi).toBe('Tự do!'); expect(new Set(l.map((x) => x!.id)).size).toBe(n);
      expect(l.map((x) => x!.id)).not.toContain(autrePose(g, l)?.id);
    }
  });
});
