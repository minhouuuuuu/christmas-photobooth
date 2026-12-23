import { enBlob } from '../encoder';
import type { Photo } from '../film/film';

/** Les secondes qui précèdent chaque photo, en petites images. Rangées par photo : elles la suivent si on l'échange, et partent avec elle. Jamais sur le réseau. */
const clips = new Map<string, Blob[]>();
export const CADENCE = 10, LARGEUR = 640;
const GARDEES = 33, EN_ROUTE = 3;      // 3,3 s par pose

export const clipDe = (p: Photo | null) => (p && clips.get(p.id)) || null;
export const aUnClip = (photos: (Photo | null)[]) => photos.some((p) => clipDe(p));
export const viderClips = () => clips.clear();

/** Filme une séance. `voir` rend l'image du moment, en petit. Une image en retard est sautée : la photo passe avant. */
export function filmer(voir: () => HTMLCanvasElement | null) {
  let images: (Blob | null)[] = [], dernier = -Infinity, enRoute = 0;
  return {
    image(t: number) {
      if (t - dernier < 1 / CADENCE - 0.005 || enRoute >= EN_ROUTE) return; const c = voir(); if (!c) return;
      dernier = t; enRoute++; const l = images, k = l.push(null) - 1;
      enBlob(c, 'image/jpeg', 0.82).then((b) => { l[k] = b; }, () => {}).finally(() => { enRoute--; });
    },
    /** La photo est prise : ce qui précède est à elle. */
    ranger(photo: Photo, photos: (Photo | null)[]) {
      const l = images; images = []; const restent = new Set(photos.map((p) => p?.id)); for (const id of clips.keys()) if (!restent.has(id)) clips.delete(id);
      setTimeout(() => { const b = l.filter((x) => x !== null).slice(-GARDEES); if (b.length > 4) clips.set(photo.id, b); }, 400);      // les dernières finissent de s'encoder
    },
  };
}
