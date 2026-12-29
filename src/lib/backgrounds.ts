import { create } from 'zustand';
import { CENTER, type Placement } from './crop';
import { toImage, readImage, quarterTurn } from './image';
import { images } from './scene/images';

// The person's own background images. They live in the tab: neither sent nor stored.
export type OwnBackground = { id: string; url: string };
export const MAX_BACKGROUNDS = 6;
/** `home`: the one replacing the painting behind the booth, if there is one. */
export const useBackgrounds = create<{ list: OwnBackground[]; home: string | null; placement: Placement }>(() => ({ list: [], home: null, placement: CENTER }));
export const homeBackground = (s: { list: OwnBackground[]; home: string | null }) => s.list.find((f) => f.id === s.home) ?? null;
export const backgroundKey = (id: string) => `f:${id}`;

let n = 0;
/** Reads the image, keeps it as JPEG and makes it usable by the composition. Throws if the file is unreadable. */
export const importBackground = async (f: File) => putAway(await readImage(f, 2700));
async function putAway(c: HTMLCanvasElement, replaced?: string): Promise<OwnBackground> {
  const { image, url } = await toImage(c), p = { id: `u${Date.now().toString(36)}${(n++).toString(36)}`, url };
  images.set(backgroundKey(p.id), image); useBackgrounds.setState((s) => ({ list: replaced ? s.list.map((x) => (x.id === replaced ? p : x)) : [p, ...s.list].slice(0, MAX_BACKGROUNDS) }));
  return p;
}
/** A quarter turn. It is a new image: the old one stays available for “undo”. */
export const turnBackground = (f: OwnBackground) => putAway(quarterTurn(images.get(backgroundKey(f.id)) as HTMLImageElement), f.id);
export const removeBackground = (id: string) => useBackgrounds.setState((s) => ({ list: s.list.filter((x) => x.id !== id), home: s.home === id ? null : s.home }));
