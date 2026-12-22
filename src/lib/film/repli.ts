import type { Preset, ReglageFilm } from './presets';

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mel = (a: number, b: number, t: number) => a + (b - a) * t;
const pas = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Sans WebGL2 : mêmes couleurs que le shader (exposition, courbe, virage, noirs relevés, vignettage) et un grain
 * à deux tailles. Sans halation, fuite ni poussière. Fonction pure, modifie `d` sur place.
 */
export function developperPixels(d: Uint8ClampedArray, w: number, h: number, p: Preset, r: ReglageFilm, graine: number) {
  const S = rgb(p.shadow), H = rgb(p.high), expo = 2 ** (p.exposure + r.exposure);
  const gain = [expo * (1 + p.temp * 0.12), expo * (1 - p.tint * 0.06), expo * (1 - p.temp * 0.14)];
  let a = graine | 0; const T = 256, tuile = new Float32Array(T * T);
  for (let i = 0; i < tuile.length; i++) { a = (Math.imul(a, 1664525) + 1013904223) | 0; tuile[i] = (a >>> 0) / 2147483648 - 1; }
  const cellule = Math.max(0.6, (p.grainSize * w) / 1200), force = p.grain * r.grain * 0.8 * (0.3 + 0.7 * Math.min(1, (p.grainSize * w) / 1200));
  const c = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    for (let k = 0; k < 3; k++) { const v = Math.min(1, (d[i + k] / 255) * gain[k]); c[k] = mel(v, v * v * (3 - 2 * v), p.contrast); }
    const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, ton = pas(0, 1, l);
    const vx = x / w - 0.5, vy = (y / h - 0.5) * (h / w) * 1.15, ombre = 1 - p.vignette * pas(0.18, 0.78, Math.hypot(vx, vy) * 1.25);
    const g = tuile[(((y / cellule) | 0) % T) * T + (((x / cellule) | 0) % T)] * force * mel(0.35, 1, pas(0, 0.35, l)) * mel(1, 0.3, pas(0.55, 1, l));
    for (let k = 0; k < 3; k++) {
      let v = mel(l, c[k], p.saturation * (1 - p.mono));
      v = mel(v, p.mono > 0.5 ? mel(S[k], H[k], l) : v * (0.5 + 1.05 * mel(S[k], H[k], ton)), p.split);
      v = p.fade * 0.24 * mel(1, S[k] * 1.7, 0.6 * (1 - p.mono)) + v * (1 - p.fade * 0.27);
      d[i + k] = mel(d[i + k], (v * ombre + g) * 255, r.strength);
    }
  }
}
