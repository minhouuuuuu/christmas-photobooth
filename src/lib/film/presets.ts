import brut from './presets.json';

export type FilmId = keyof typeof brut;
export type Preset = (typeof brut)['nang-san'];
export const FILMS: Record<FilmId, Preset> = brut;
export const FILM_IDS = Object.keys(brut) as FilmId[];
export const FILM_DEFAUT: FilmId = 'nang-san';
export type ReglageFilm = { id: FilmId; strength: number; grain: number; exposure: number; leak: number; dust: number };
export const reglage = (id: FilmId = FILM_DEFAUT): ReglageFilm => ({ id, strength: 1, grain: 1, exposure: 0, leak: 1, dust: 1 });

/** L'identifiant d'une photo devient une graine stable : même photo, même grain, partout. */
export function graineDe(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}
