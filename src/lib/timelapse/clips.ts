import { toBlobAsync } from '../encoder';
import type { Photo } from '../film/film';

/** The seconds before each photo, as small images. Filed by photo: they follow it if it is swapped, and go with it. Never on the network. */
const clips = new Map<string, Blob[]>();
export const FRAME_RATE = 10, WIDTH = 640;
const MAX_KEPT = 33, IN_FLIGHT = 3;      // 3.3 s per pose

export const clipOf = (p: Photo | null) => (p && clips.get(p.id)) || null;
export const hasClip = (photos: (Photo | null)[]) => photos.some((p) => clipOf(p));
export const clearClips = () => clips.clear();

/** Films a session. `grabFrame` returns the current image, small. A late image is skipped: the photo comes first. */
export function record(grabFrame: () => HTMLCanvasElement | null) {
  let images: (Blob | null)[] = [], last = -Infinity, inFlight = 0;
  return {
    image(t: number) {
      if (t - last < 1 / FRAME_RATE - 0.005 || inFlight >= IN_FLIGHT) return; const c = grabFrame(); if (!c) return;
      last = t; inFlight++; const l = images, k = l.push(null) - 1;
      toBlobAsync(c, 'image/jpeg', 0.82).then((b) => { l[k] = b; }, () => {}).finally(() => { inFlight--; });
    },
    /** The photo is taken: what comes before belongs to it. */
    putAway(photo: Photo, photos: (Photo | null)[]) {
      const l = images; images = []; const remaining = new Set(photos.map((p) => p?.id)); for (const id of clips.keys()) if (!remaining.has(id)) clips.delete(id);
      setTimeout(() => { const b = l.filter((x) => x !== null).slice(-MAX_KEPT); if (b.length > 4) clips.set(photo.id, b); }, 400);      // the last ones finish encoding
    },
  };
}
