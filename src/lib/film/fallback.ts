import type { Preset, FilmSetting } from './presets';

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Above 0.7 the brightness slows down, and reaches 1 for a value of 1.35. Halfway between separate channels (neutral whites) and linked channels (true skin tones). */
const slope = (v: number) => (v < 0.7 ? v : 0.7 + 0.3 * Math.min(1, (1 - Math.exp(-(v - 0.7) / 0.3)) / 0.8854));
function shoulder(c: number[]) { const m = Math.max(c[0], c[1], c[2]); if (m < 0.7) return; const e = slope(m) / m; for (let k = 0; k < 3; k++) c[k] = mix(slope(c[k]), c[k] * e, 0.5); }

/**
 * Without WebGL2: same colours as the shader (exposure, curve, toning, raised blacks, vignetting) and a grain
 * of two sizes. No halation, leak or dust. Pure function, modifies `d` in place.
 */
export function developPixels(d: Uint8ClampedArray, w: number, h: number, p: Preset, r: FilmSetting, seed: number) {
  const S = rgb(p.shadow), H = rgb(p.high), exposure = 2 ** (p.exposure + r.exposure);
  const gain = [exposure * (1 + p.temp * 0.12), exposure * (1 - p.tint * 0.06), exposure * (1 - p.temp * 0.14)];
  let a = seed | 0; const T = 256, tile = new Float32Array(T * T);
  for (let i = 0; i < tile.length; i++) { a = (Math.imul(a, 1664525) + 1013904223) | 0; tile[i] = (a >>> 0) / 2147483648 - 1; }
  const cell = Math.max(0.6, (p.grainSize * w) / 1200), amount = p.grain * r.grain * 0.8 * (0.3 + 0.7 * Math.min(1, (p.grainSize * w) / 1200));
  const c = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    for (let k = 0; k < 3; k++) c[k] = (d[i + k] / 255) * gain[k];
    for (let k = 0; k < 3; k++) c[k] = mix(c[k], c[k] < 1 ? c[k] * c[k] * (3 - 2 * c[k]) : c[k], p.contrast);
    const raw = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, l = p.mono > 0.5 ? slope(raw) : Math.min(1, raw), tone = step(0, 1, l);
    const vx = x / w - 0.5, vy = (y / h - 0.5) * (h / w) * 1.15, shadow = 1 - p.vignette * step(0.18, 0.78, Math.hypot(vx, vy) * 1.25);
    const g = tile[(((y / cell) | 0) % T) * T + (((x / cell) | 0) % T)] * amount * mix(0.35, 1, step(0, 0.35, l)) * mix(1, 0.3, step(0.55, 1, l));
    for (let k = 0; k < 3; k++) {
      const v = mix(raw, c[k], p.saturation * (1 - p.mono));
      c[k] = mix(v, p.mono > 0.5 ? mix(S[k], H[k], l) : v * (0.5 + 1.05 * mix(S[k], H[k], tone)), p.split);
    }
    shoulder(c);
    for (let k = 0; k < 3; k++) {
      const v = p.fade * 0.24 * mix(1, S[k] * 1.7, 0.6 * (1 - p.mono)) + c[k] * (1 - p.fade * 0.27);
      d[i + k] = mix(d[i + k], (v * shadow + g) * 255, r.strength);
    }
  }
}
