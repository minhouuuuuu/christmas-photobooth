// Tempo et calendrier de la séance. Fonctions pures, testables sans navigateur.

export type Carte = { bpm: number; tempsParMesure: number; premierTemps: number; debut: number };
export type Calendrier = { temps: number; mesure: number; parPhoto: number; ecart: number; premier: number; photos: number[]; fin: number };

// Environ 3,3 s par pose : une seconde pour voir la photo, le reste pour la pose suivante et le 3, 2, 1.
export const RYTHME = { ecartVise: 3.3, ecartMin: 2.8 };

// ---------- calendrier ----------
// carte : { bpm, tempsParMesure, premierTemps (s, dans le fichier), debut (s, début de l'extrait) }
// Rend les instants des tops, des photos et de la fin, en secondes depuis le début de la musique.
export function calendrier(carte: Carte, { poses = 8, ecartVise = 2.6, ecartMin = 2.1 } = {}): Calendrier {
  const temps = 60 / carte.bpm, mesure = temps * carte.tempsParMesure;
  // nombre entier de demi-mesures par photo (deux temps à 4/4, donc toujours un temps fort ; la mesure entière à 3/4), le plus proche de l'écart visé, jamais sous le minimum
  const appui = carte.tempsParMesure % 2 ? mesure : mesure / 2;
  let parPhoto = Math.max(1, Math.round(ecartVise / appui));
  while (parPhoto * appui < ecartMin) parPhoto++;
  const ecart = parPhoto * appui;
  let premier = carte.premierTemps - carte.debut;
  while (premier < 0) premier += mesure;
  const photos = Array.from({ length: poses }, (_, i) => premier + ecart * (i + 1));
  return { temps, mesure, parPhoto, ecart, premier, photos, fin: photos[poses - 1] + mesure };
}

// Progression de la séance à l'instant t : à lire à chaque image, jamais à accumuler
export function etat(cal: Calendrier, t: number) {
  const i = cal.photos.findIndex((p) => t < p);
  if (i < 0) return { pose: cal.photos.length - 1, avance: 1, finie: true };
  const d = i ? cal.photos[i - 1] : cal.premier;
  return { pose: i, avance: Math.min(1, Math.max(0, (t - d) / (cal.photos[i] - d))), finie: false };
}

// ---------- estimation du tempo d'un mp3 ----------
// mono : Float32Array (moyenne des canaux). Rend { bpm, premierTemps, confiance }.
// L'estimation peut se tromper d'un facteur 2, ou tomber sur le mauvais temps de la mesure :
// toujours faire confirmer à l'oreille sur /dev/tempo.
export function estimerTempo(mono: Float32Array, sr: number, { min = 70, max = 170 } = {}) {
  const pas = Math.round(sr / 200), fe = sr / pas;                                  // une mesure toutes les 5 ms
  const N = Math.floor(mono.length / pas), eg = new Float32Array(N), ea = new Float32Array(N);
  let g1 = 0, g2 = 0, p1 = 0, x0 = 0; const cg = Math.exp((-2 * Math.PI * 160) / sr);
  for (let i = 0; i < N; i++) {
    let g = 0, h = 0;
    for (let k = 0; k < pas; k++) {
      const x = mono[i * pas + k]; g1 = g1 * cg + x * (1 - cg); g2 = g2 * cg + g1 * (1 - cg); g += g2 * g2;    // graves : grosse caisse
      p1 = 0.86 * (p1 + x - x0); x0 = x; h += p1 * p1;                                                          // aigus : attaques
    }
    eg[i] = g / pas; ea[i] = h / pas;
  }
  // énergie lissée sur 40 ms (sinon une note tenue bat avec la fenêtre), puis montée d'énergie
  const L = 8, n = N - L - 1, env = new Float32Array(n);
  for (const [src, poids] of [[eg, 1], [ea, 0.7]] as [Float32Array, number][]) {
    let som = 0; const v = new Float32Array(n + 1); for (let i = 0; i < L; i++) som += src[i];
    for (let i = 0; i <= n; i++) { v[i] = Math.log1p((som / L) * 4000); som += src[i + L] - src[i]; }
    for (let i = 4; i < n; i++) env[i] += poids * Math.max(0, v[i] - v[i - 4]);
  }
  const moy = env.reduce((s, v) => s + v, 0) / n; for (let i = 0; i < n; i++) env[i] -= moy;
  const ac = (lag: number) => {                                                            // autocorrélation interpolée
    const L = Math.floor(lag), f = lag - L; let s = 0;
    for (let i = 0; i + L + 1 < n; i++) s += env[i] * (env[i + L] * (1 - f) + env[i + L + 1] * f);
    return s / (n - L);
  };
  const zero = ac(0) || 1e-9; let best = { s: -1e9, bpm: 0 };
  const note = (bpm: number) => { const l = (60 * fe) / bpm; return (ac(l) + 0.6 * ac(2 * l) + 0.4 * ac(4 * l)) * Math.exp(-0.5 * (Math.log2(bpm / 112) / 0.7) ** 2); };
  for (let bpm = min; bpm <= max; bpm += 0.5) { const s = note(bpm); if (s > best.s) best = { s, bpm }; }
  for (let b = best.bpm - 0.5, fin = best.bpm + 0.5; b <= fin; b += 0.05) { const s = note(b); if (s > best.s) best = { s, bpm: b }; }
  const T = (60 * fe) / best.bpm; let ph = 0, m = -1e9;                             // phase : où tombent les temps
  for (let p = 0; p < T; p++) { let s = 0; for (let t = p; t < n - 1; t += T) s += Math.max(env[Math.round(t)], env[Math.round(t) + 1] || 0); if (s > m) { m = s; ph = p; } }
  // l'enveloppe regarde 40 ms en avant : on recale sur l'attaque
  const premierTemps = (ph + L - 2) / fe;
  return { bpm: Math.round(best.bpm * 10) / 10, premierTemps: Math.round(premierTemps * 1000) / 1000, confiance: Math.min(1, Math.max(0, ac(T) / zero)) };
}

// Tempo tapé au doigt : au moins 4 appuis, en secondes
export function tempoTape(appuis: number[]) {
  if (appuis.length < 4) return null;
  const d = appuis.slice(1).map((t, i) => t - appuis[i]).sort((x, y) => x - y), med = d[d.length >> 1];
  const bons = d.filter((x) => Math.abs(x - med) < med * 0.25);
  return Math.round((600 * bons.length) / bons.reduce((s, x) => s + x, 0)) / 10;
}
