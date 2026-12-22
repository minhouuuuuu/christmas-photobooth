// Paroles synchronisées, au format LRC : une ligne par vers, « [mm:ss.cc] texte ». Le fichier n'est pas dans le dépôt, comme la musique.
export type Vers = { t: number; texte: string };

/** Instants en secondes dans la chanson entière. `[offset:+500]` avance les paroles d'une demi-seconde. */
export function lireLrc(source: string): Vers[] {
  const offset = Number(/\[offset:\s*([+-]?\d+)\s*\]/i.exec(source)?.[1] ?? 0) / 1000;
  return source.split(/\r?\n/).flatMap((l) => {
    const temps = [...l.matchAll(/\[(\d+):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)], texte = l.replace(/\[[^\]]*\]|<[^>]*>/g, '').trim();
    return temps.map(([, m, s]) => ({ t: Math.max(0, Number(m) * 60 + Number(s.replace(':', '.')) - offset), texte }));
  }).sort((a, b) => a.t - b.t);
}
/** Le vers chanté à l'instant t, vide avant le premier ou pendant un silence. */
export const versA = (vers: readonly Vers[], t: number) => vers.findLast((v) => v.t <= t)?.texte ?? '';

let cache: Promise<Vers[]> | null = null;
export function chargerParoles(): Promise<Vers[]> {
  if (!process.env.PAROLES) return Promise.resolve([]);
  return (cache ??= fetch('/audio/paroles.lrc').then((r) => (r.ok ? r.text() : '')).then(lireLrc).catch(() => { cache = null; return []; }));
}
