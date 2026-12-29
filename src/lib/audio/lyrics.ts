// Synchronised lyrics, in LRC format: one line per verse, “[mm:ss.cc] text”. The file is not in the repository, like the music.
export type Verse = { t: number; text: string };

/** Times in seconds within the whole song. `[offset:+500]` brings the lyrics forward by half a second. */
export function readLrc(source: string): Verse[] {
  const offset = Number(/\[offset:\s*([+-]?\d+)\s*\]/i.exec(source)?.[1] ?? 0) / 1000;
  return source.split(/\r?\n/).flatMap((l) => {
    const times = [...l.matchAll(/\[(\d+):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)], text = l.replace(/\[[^\]]*\]|<[^>]*>/g, '').trim();
    return times.map(([, m, s]) => ({ t: Math.max(0, Number(m) * 60 + Number(s.replace(':', '.')) - offset), text }));
  }).sort((a, b) => a.t - b.t);
}
/** The verse sung at time t, empty before the first or during a silence. */
export const verseAt = (verses: readonly Verse[], t: number) => verses.findLast((v) => v.t <= t)?.text ?? '';

let cache: Promise<Verse[]> | null = null;
export function loadLyrics(): Promise<Verse[]> {
  if (!process.env.LYRICS) return Promise.resolve([]);
  return (cache ??= fetch('/audio/lyrics.lrc').then((r) => (r.ok ? r.text() : '')).then(readLrc).catch(() => { cache = null; return []; }));
}
