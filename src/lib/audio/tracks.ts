import tempoMap from './tempo-map.json';
import { makeSchedule, estimateTempo, RHYTHM, type TempoMap } from './tempo';

export type Track = { id: 'main' | 'own'; buffer: AudioBuffer | null; offset: number; tempoMap: TempoMap; rightsConfirmed: boolean };

/** The song named in tempo-map.json. When `false`, the live site plays a beat in its place: go back to `false` when the song changes, until its rights are confirmed. */
export const RIGHTS_CONFIRMED: boolean = true;
const online = process.env.NEXT_PUBLIC_VERCEL_ENV === 'production';

async function read(ctx: BaseAudioContext, url: string) {
  const r = await fetch(url);
  if (!r.ok || !/audio|octet/.test(r.headers.get('content-type') ?? '')) throw new Error(url);
  return ctx.decodeAudioData(await r.arrayBuffer());
}
let main: Promise<Track> | null = null;

/** The excerpt, or else the whole file, or else the metronome alone: the session always has a rhythm. */
export function mainTrack(ctx: BaseAudioContext): Promise<Track> {
  const base = { id: 'main' as const, rightsConfirmed: RIGHTS_CONFIRMED, tempoMap };
  if (online && !RIGHTS_CONFIRMED) return Promise.resolve({ ...base, buffer: null, offset: 0 });
  main ??= read(ctx, '/audio/excerpt.m4a').then((buffer) => ({ ...base, buffer, offset: 0 }))
    .catch(() => read(ctx, `/audio/${tempoMap.source}`).then((buffer) => ({ ...base, buffer, offset: tempoMap.start })))
    .catch(() => { main = null; return { ...base, buffer: null, offset: 0 }; });
  return main;
}

/** The user's file, read on the spot: it is sent nowhere. */
export async function ownTrack(ctx: BaseAudioContext, file: File): Promise<Track> {
  const buffer = await ctx.decodeAudioData(await file.arrayBuffer()), sr = buffer.sampleRate;
  const start = buffer.duration > 75 ? buffer.duration * 0.3 : 0, a = Math.floor(start * sr), b = Math.min(buffer.length, a + Math.floor(40 * sr));
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i)), mono = new Float32Array(b - a);
  for (const c of channels) for (let i = a; i < b; i++) mono[i - a] += c[i] / channels.length;
  const { bpm, firstBeat } = estimateTempo(mono, sr);
  const c: TempoMap = { bpm, beatsPerBar: 4, firstBeat: start + firstBeat, start };
  if (buffer.duration - start < makeSchedule(c, RHYTHM).end) throw new Error('too short');
  return { id: 'own', buffer, offset: start, tempoMap: c, rightsConfirmed: false };
}
