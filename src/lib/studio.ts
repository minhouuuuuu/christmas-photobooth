import { create } from 'zustand';
import { MUSIC } from '@/config';
import type { Guide } from '@/features/capture/poses';
import type { Track } from './audio/tracks';
import { closeScene } from './deco';
import type { Photo } from './film/film';
import { DEFAULT_FILM, type FilmId } from './film/presets';
import type { Reference } from './references';
import { count, type FormatId } from './scene/formats';
import { clearClips } from './timelapse/clips';

export const VEIL = 0.35;      // starting opacity of a photo to reproduce
export type Mode = 'music' | 'free';
export const START_MODE: Mode = MUSIC ? 'music' : 'free';
type Studio = {
  mode: Mode; format: FormatId; delay: 3 | 5 | 10; guide: Guide; film: FilmId; face: 'user' | 'environment';
  device: string | null;                  // the camera chosen on a computer that has several
  track: Track | null;                      // null: the main song
  photos: (Photo | null)[];
  references: (Reference | null)[]; veil: number;   // photos to reproduce, one per pose, and their opacity in the viewfinder
  targets: number[] | null;                  // poses to retake. null: the whole session
  auto: boolean;                            // the machine starts by itself after a session with music
  saved: boolean;                          // an image has been saved or shared since this session
  lags: number[];                         // lag of each shutter release, in ms
  update: (p: Partial<Omit<Studio, 'update'>>) => void;
};
export const useStudio = create<Studio>((set) => ({
  mode: START_MODE, format: 'pair4', delay: 3, guide: 'duo', film: DEFAULT_FILM, face: 'user', device: null, track: null,
  photos: [], references: [], veil: VEIL, targets: null, auto: false, saved: false, lags: [], update: (p) => set(p),
}));
export const allTaken = (photos: (Photo | null)[], format: FormatId) => photos.length === count(format) && photos.every(Boolean);

export function swap(a: number, b: number) {
  const photos = [...useStudio.getState().photos]; [photos[a], photos[b]] = [photos[b], photos[a]];
  useStudio.setState({ photos });
}
export function replace(i: number, photo: Photo) {
  const photos = [...useStudio.getState().photos]; photos[i] = photo; useStudio.setState({ photos });
}
export const empty = () => { closeScene(); clearClips(); useStudio.setState({ photos: [], targets: null, auto: false, saved: false, lags: [] }); };
let n = 0;
export const newPhoto = (image: HTMLCanvasElement): Photo => ({ id: `p${Date.now().toString(36)}${(n++).toString(36)}`, image, crop: { x: 0.5, y: 0.5, zoom: 1 } });
