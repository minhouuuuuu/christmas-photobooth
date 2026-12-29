import raw from './presets.json';

export type FilmId = keyof typeof raw;
export type Preset = (typeof raw)['nang-san'];
export const FILMS: Record<FilmId, Preset> = raw;
export const FILM_IDS = Object.keys(raw) as FilmId[];
export const DEFAULT_FILM: FilmId = 'nang-san';
export type FilmSetting = { id: FilmId; strength: number; grain: number; exposure: number; leak: number; dust: number };
export const setting = (id: FilmId = DEFAULT_FILM): FilmSetting => ({ id, strength: 1, grain: 1, exposure: 0, leak: 1, dust: 1 });

/** A photo's id becomes a stable seed: same photo, same grain, everywhere. */
export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}
