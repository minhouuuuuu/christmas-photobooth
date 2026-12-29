import { describe, expect, it } from 'vitest';
import { developPixels } from '@/lib/film/fallback';
import { FILM_IDS, FILMS, setting, type FilmId } from '@/lib/film/presets';
import { FRAG } from '@/lib/film/shader';

/** Average of a developed flat colour, at the centre of the image to leave the vignetting aside. */
function render(id: FilmId, color: readonly number[]) {
  const w = 96, h = 72, d = new Uint8ClampedArray(w * h * 4), m = [0, 0, 0]; let n = 0, burned = 0;
  for (let i = 0; i < d.length; i += 4) d.set([...color, 255], i);
  developPixels(d, w, h, FILMS[id], setting(id), 3);
  for (let y = 27; y < 45; y++) for (let x = 36; x < 60; x++) { const i = (y * w + x) * 4; n++; if (d[i] === 255) burned++; for (let k = 0; k < 3; k++) m[k] += d[i + k]; }
  return { r: m[0] / n, g: m[1] / n, b: m[2] / n, lightness: (m[0] * 0.2126 + m[1] * 0.7152 + m[2] * 0.0722) / n, burned: burned / n };
}
const FAIR = [240, 208, 186], HIGHLIGHT = [250, 228, 212], MATTE = [172, 126, 98], colors = FILM_IDS.filter((id) => !FILMS[id].mono);

describe('skin tones', () => {
  it.each(FILM_IDS)('%s: fair skin keeps its relief and does not burn out', (id) => {
    const a = render(id, FAIR), b = render(id, HIGHLIGHT); expect(a.burned).toBeLessThan(0.02); expect(b.burned).toBeLessThan(0.05); expect(b.lightness - a.lightness).toBeGreaterThan(2);
  });
  it.each(colors)('%s: fair skin stays redder than green, so neither grey nor greenish', (id) => {
    const a = render(id, FAIR), m = render(id, MATTE); expect(a.r - a.g).toBeGreaterThan(id === 'da-lat' ? 0 : 8); expect(m.r - m.g).toBeGreaterThan(4); expect(a.lightness).toBeGreaterThan(m.lightness + 25);
  });
});
it('the shader and its fallback share the same shoulder', () => { expect(FRAG).toContain('mix(slope(c), c*slope(vec3(m)).r/m, .5)'); expect(FRAG.match(/shoulder\(/g)).toHaveLength(2); });

