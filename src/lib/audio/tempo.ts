// Tempo and schedule of the session. Pure functions, testable without a browser.

export type TempoMap = { bpm: number; beatsPerBar: number; firstBeat: number; start: number };
export type Schedule = { beat: number; bar: number; perPhoto: number; gap: number; first: number; photos: number[]; end: number };

// About 3.3 s per pose: one second to see the photo, the rest for the next pose and the 3, 2, 1.
export const RHYTHM = { targetGap: 3.3, minGap: 2.8 };

// ---------- schedule ----------
// tempoMap: { bpm, beatsPerBar, firstBeat (s, in the file), start (s, start of the excerpt) }
// Returns the times of the ticks, the photos and the end, in seconds from the start of the music.
export function makeSchedule(tempoMap: TempoMap, { poses = 8, targetGap = 2.6, minGap = 2.1 } = {}): Schedule {
  const beat = 60 / tempoMap.bpm, bar = beat * tempoMap.beatsPerBar;
  // whole number of half bars per photo (two beats in 4/4, so always a strong beat; the whole bar in 3/4), the closest to the target gap, never under the minimum
  const press = tempoMap.beatsPerBar % 2 ? bar : bar / 2;
  let perPhoto = Math.max(1, Math.round(targetGap / press));
  while (perPhoto * press < minGap) perPhoto++;
  const gap = perPhoto * press;
  let first = tempoMap.firstBeat - tempoMap.start;
  while (first < 0) first += bar;
  const photos = Array.from({ length: poses }, (_, i) => first + gap * (i + 1));
  return { beat, bar, perPhoto, gap, first, photos, end: photos[poses - 1] + bar };
}

// Progress of the session at time t: read it on every frame, never accumulate it
export function state(cal: Schedule, t: number) {
  const i = cal.photos.findIndex((p) => t < p);
  if (i < 0) return { pose: cal.photos.length - 1, progress: 1, finished: true };
  const d = i ? cal.photos[i - 1] : cal.first;
  return { pose: i, progress: Math.min(1, Math.max(0, (t - d) / (cal.photos[i] - d))), finished: false };
}

// ---------- estimating the tempo of an mp3 ----------
// mono: Float32Array (average of the channels). Returns { bpm, firstBeat, confidence }.
// The estimate can be off by a factor of 2, or land on the wrong beat of the bar:
// always have it confirmed by ear on /dev/tempo.
export function estimateTempo(mono: Float32Array, sr: number, { min = 70, max = 170 } = {}) {
  const step = Math.round(sr / 200), fe = sr / step;                                  // one measurement every 5 ms
  const N = Math.floor(mono.length / step), eg = new Float32Array(N), ea = new Float32Array(N);
  let g1 = 0, g2 = 0, p1 = 0, x0 = 0; const cg = Math.exp((-2 * Math.PI * 160) / sr);
  for (let i = 0; i < N; i++) {
    let g = 0, h = 0;
    for (let k = 0; k < step; k++) {
      const x = mono[i * step + k]; g1 = g1 * cg + x * (1 - cg); g2 = g2 * cg + g1 * (1 - cg); g += g2 * g2;    // lows: kick drum
      p1 = 0.86 * (p1 + x - x0); x0 = x; h += p1 * p1;                                                          // highs: attacks
    }
    eg[i] = g / step; ea[i] = h / step;
  }
  // energy smoothed over 40 ms (otherwise a held note beats with the window), then rise in energy
  const L = 8, n = N - L - 1, env = new Float32Array(n);
  for (const [src, weight] of [[eg, 1], [ea, 0.7]] as [Float32Array, number][]) {
    let sum = 0; const v = new Float32Array(n + 1); for (let i = 0; i < L; i++) sum += src[i];
    for (let i = 0; i <= n; i++) { v[i] = Math.log1p((sum / L) * 4000); sum += src[i + L] - src[i]; }
    for (let i = 4; i < n; i++) env[i] += weight * Math.max(0, v[i] - v[i - 4]);
  }
  const mean = env.reduce((s, v) => s + v, 0) / n; for (let i = 0; i < n; i++) env[i] -= mean;
  const ac = (lag: number) => {                                                            // interpolated autocorrelation
    const L = Math.floor(lag), f = lag - L; let s = 0;
    for (let i = 0; i + L + 1 < n; i++) s += env[i] * (env[i + L] * (1 - f) + env[i + L + 1] * f);
    return s / (n - L);
  };
  const zero = ac(0) || 1e-9; let best = { s: -1e9, bpm: 0 };
  const note = (bpm: number) => { const l = (60 * fe) / bpm; return (ac(l) + 0.6 * ac(2 * l) + 0.4 * ac(4 * l)) * Math.exp(-0.5 * (Math.log2(bpm / 112) / 0.7) ** 2); };
  for (let bpm = min; bpm <= max; bpm += 0.5) { const s = note(bpm); if (s > best.s) best = { s, bpm }; }
  for (let b = best.bpm - 0.5, end = best.bpm + 0.5; b <= end; b += 0.05) { const s = note(b); if (s > best.s) best = { s, bpm: b }; }
  const T = (60 * fe) / best.bpm; let ph = 0, m = -1e9;                             // phase: where the beats fall
  for (let p = 0; p < T; p++) { let s = 0; for (let t = p; t < n - 1; t += T) s += Math.max(env[Math.round(t)], env[Math.round(t) + 1] || 0); if (s > m) { m = s; ph = p; } }
  // the envelope looks 40 ms ahead: realign on the attack
  const firstBeat = (ph + L - 2) / fe;
  return { bpm: Math.round(best.bpm * 10) / 10, firstBeat: Math.round(firstBeat * 1000) / 1000, confidence: Math.min(1, Math.max(0, ac(T) / zero)) };
}

// Tempo tapped by finger: at least 4 taps, in seconds
export function tappedTempo(taps: number[]) {
  if (taps.length < 4) return null;
  const d = taps.slice(1).map((t, i) => t - taps[i]).sort((x, y) => x - y), med = d[d.length >> 1];
  const kept = d.filter((x) => Math.abs(x - med) < med * 0.25);
  return Math.round((600 * kept.length) / kept.reduce((s, x) => s + x, 0)) / 10;
}
