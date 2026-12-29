import { create } from 'zustand';
import { MUSIQUE } from '@/config';
import type { Guide } from '@/features/capture/poses';
import type { Piste } from './audio/pistes';
import { fermerScene } from './deco';
import type { Photo } from './film/film';
import { FILM_DEFAUT, type FilmId } from './film/presets';
import type { Modele } from './modeles';
import { nombre, type FormatId } from './scene/formats';
import { viderClips } from './timelapse/clips';

export const VOILE = 0.35;      // opacité de départ d'une photo à reproduire
export type Mode = 'musique' | 'libre';
export const MODE_DEPART: Mode = MUSIQUE ? 'musique' : 'libre';
type Studio = {
  mode: Mode; format: FormatId; delai: 3 | 5 | 10; guide: Guide; film: FilmId; face: 'user' | 'environment';
  appareil: string | null;                  // la caméra choisie sur un ordinateur qui en a plusieurs
  piste: Piste | null;                      // null : le morceau principal
  photos: (Photo | null)[];
  modeles: (Modele | null)[]; voile: number;   // photos à reproduire, une par pose, et leur opacité dans le viseur
  cibles: number[] | null;                  // poses à refaire. null : toute la séance
  auto: boolean;                            // la machine part seule après une séance en musique
  sauvee: boolean;                          // une image a été enregistrée ou partagée depuis cette séance
  ecarts: number[];                         // retard de chaque déclenchement, en ms
  regler: (p: Partial<Omit<Studio, 'regler'>>) => void;
};
export const useStudio = create<Studio>((set) => ({
  mode: MODE_DEPART, format: 'pair4', delai: 3, guide: 'duo', film: FILM_DEFAUT, face: 'user', appareil: null, piste: null,
  photos: [], modeles: [], voile: VOILE, cibles: null, auto: false, sauvee: false, ecarts: [], regler: (p) => set(p),
}));
export const completes = (photos: (Photo | null)[], format: FormatId) => photos.length === nombre(format) && photos.every(Boolean);

export function echanger(a: number, b: number) {
  const photos = [...useStudio.getState().photos]; [photos[a], photos[b]] = [photos[b], photos[a]];
  useStudio.setState({ photos });
}
export function remplacer(i: number, photo: Photo) {
  const photos = [...useStudio.getState().photos]; photos[i] = photo; useStudio.setState({ photos });
}
export const vider = () => { fermerScene(); viderClips(); useStudio.setState({ photos: [], cibles: null, auto: false, sauvee: false, ecarts: [] }); };
let n = 0;
export const nouvellePhoto = (image: HTMLCanvasElement): Photo => ({ id: `p${Date.now().toString(36)}${(n++).toString(36)}`, image, cadrage: { x: 0.5, y: 0.5, zoom: 1 } });
