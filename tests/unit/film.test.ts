import { describe, expect, it } from 'vitest';
import { developperPixels } from '@/lib/film/repli';
import { FILM_IDS, FILMS, reglage, type FilmId } from '@/lib/film/presets';
import { FRAG } from '@/lib/film/shader';

/** Moyenne d'un aplat développé, au centre de l'image pour laisser le vignettage de côté. */
function rendre(id: FilmId, couleur: readonly number[]) {
  const w = 96, h = 72, d = new Uint8ClampedArray(w * h * 4), m = [0, 0, 0]; let n = 0, brules = 0;
  for (let i = 0; i < d.length; i += 4) d.set([...couleur, 255], i);
  developperPixels(d, w, h, FILMS[id], reglage(id), 3);
  for (let y = 27; y < 45; y++) for (let x = 36; x < 60; x++) { const i = (y * w + x) * 4; n++; if (d[i] === 255) brules++; for (let k = 0; k < 3; k++) m[k] += d[i + k]; }
  return { r: m[0] / n, v: m[1] / n, b: m[2] / n, clarte: (m[0] * 0.2126 + m[1] * 0.7152 + m[2] * 0.0722) / n, brules: brules / n };
}
const CLAIRE = [240, 208, 186], REFLET = [250, 228, 212], MATE = [172, 126, 98], couleurs = FILM_IDS.filter((id) => !FILMS[id].mono);

describe('les peaux', () => {
  it.each(FILM_IDS)('%s : une peau claire garde du relief et ne brûle pas', (id) => {
    const a = rendre(id, CLAIRE), b = rendre(id, REFLET); expect(a.brules).toBeLessThan(0.02); expect(b.brules).toBeLessThan(0.05); expect(b.clarte - a.clarte).toBeGreaterThan(2);
  });
  it.each(couleurs)('%s : la peau claire reste plus rouge que verte, donc ni grise ni verdâtre', (id) => {
    const a = rendre(id, CLAIRE), m = rendre(id, MATE); expect(a.r - a.v).toBeGreaterThan(id === 'da-lat' ? 0 : 8); expect(m.r - m.v).toBeGreaterThan(4); expect(a.clarte).toBeGreaterThan(m.clarte + 25);
  });
});
it('le shader et son repli partagent la même épaule', () => { expect(FRAG).toContain('mix(pente(c), c*pente(vec3(m)).r/m, .5)'); expect(FRAG.match(/epaule\(/g)).toHaveLength(2); });

