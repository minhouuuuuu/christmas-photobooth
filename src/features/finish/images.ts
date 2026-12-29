import { FILE_NAME } from '@/config';
import { create } from 'zustand';
import { whenSettled, runSteps } from '@/lib/ahead';
import { toBlobAsync } from '@/lib/encoder';
import type { Photo } from '@/lib/film/film';
import { layOut } from '@/lib/scene/create';
import { drawBack, exportInSteps } from '@/lib/scene/draw';
import { shortDate } from '@/lib/scene/caption';
import { prepare, resources } from '@/lib/scene/resources';
import type { Scene } from '@/lib/scene/schema';
import { useStudio } from '@/lib/studio';

export const FINISH_FORMATS = [['9:16', 'sizeStory'], ['4:5', 'sizePost'], ['1:1', 'sizeSquare']] as const;
type Photos = (Photo | null)[];
/** `image` keeps the decoding in memory: showing it costs nothing any more. */
export type FinishedImage = { scene: Scene; photos: Photos; url: string; file: File; image: HTMLImageElement };
type Back = { key: string; files: File[] };

// The files already made, the most recent last: going back to a format redoes nothing.
const MAX_KEPT = 4, useReadyImages = create<{ l: FinishedImage[]; back: Back | null }>(() => ({ l: [], back: null }));
const discard = (l: FinishedImage[]) => { for (const i of l) setTimeout(() => URL.revokeObjectURL(i.url), 1000); };
useStudio.subscribe((s) => { const { l } = useReadyImages.getState(); if (s.photos.length || !l.length) return; discard(l); useReadyImages.setState({ l: [], back: null }); siblings = {}; });
const find = (s: Scene | undefined, photos: Photos) => useReadyImages.getState().l.find((i) => i.scene === s && i.photos === photos);
export const useImage = (s: Scene | undefined, photos: Photos) => useReadyImages((x) => x.l.find((i) => i.scene === s && i.photos === photos));

// ---------- the same composition in the three formats ----------
let siblings: Record<string, Scene> = {};
/** The same composition in another format, or with the other signature. Always the same scene for the same choice: what is ready is used, and a placement made by hand is found again. */
export function sibling(s: Scene, canvas: Scene['canvas'], signature = s.signature): Scene {
  const key = (c: Scene['canvas'], x: boolean) => `${c}|${x}`; if (siblings[key(s.canvas, s.signature)] !== s) siblings = { [key(s.canvas, s.signature)]: s };
  const sameFormat = siblings[key(canvas, s.signature)] ?? (siblings[key(canvas, s.signature)] = canvas === s.canvas ? s : layOut(s, { canvas }));
  return (siblings[key(canvas, signature)] ??= { ...sameFormat, signature });
}

// ---------- the files ----------
/** The final screen is displayed: without it, a job already begun stops. */
export const screen = { open: false };
const running = new Map<Scene, Promise<void>>();
/** Draws and encodes an image, one small step at a time. Asked for twice, it is only made once. */
export function build(s: Scene, photos: Photos): Promise<void> {
  if (find(s, photos)) return Promise.resolve();
  const p = running.get(s) ?? (async () => {
    await prepare(s); await whenSettled(); const transparent = s.canvas === 'alone', c = await runSteps(exportInSteps(s, resources(photos)), () => screen.open); if (!c) return;
    const b = await toBlobAsync(c, transparent ? 'image/png' : 'image/jpeg', 0.93), url = URL.createObjectURL(b), image = new Image(); image.src = url; await image.decode().catch(() => {});
    const l = [...useReadyImages.getState().l, { scene: s, photos, url, image, file: new File([b], `${FILE_NAME}-${shortDate(new Date())}.${transparent ? 'png' : 'jpg'}`, { type: b.type }) }]; discard(l.slice(0, -MAX_KEPT)); useReadyImages.setState({ l: l.slice(-MAX_KEPT) });
  })().finally(() => running.delete(s));
  running.set(s, p); return p;
}

const backKey = (s: Scene, stamp: string) => JSON.stringify([s.format, stamp, s.strips.map((b) => b.back.message)]);
export const useBacks = (s: Scene | undefined, stamp: string) => useReadyImages((x) => (s && x.back?.key === backKey(s, stamp) ? x.back.files : null));
/** The back of the strips, one file per strip. A note written on only one: the empty back of the other is useless. */
export async function buildBack(s: Scene, stamp: string, suffix: string) {
  const key = backKey(s, stamp); if (useReadyImages.getState().back?.key === key) return; const written = s.strips.some((b) => b.back.message), files: File[] = [];
  await prepare(s); await whenSettled();
  for (const [i, b] of s.strips.entries()) {
    if (written && !b.back.message) continue; const v = await toBlobAsync(drawBack(b, s.format, stamp, 1), 'image/jpeg', 0.9); if (!screen.open) return;
    files.push(new File([v], `${FILE_NAME}-${shortDate(new Date())}-${suffix}-${i + 1}.jpg`, { type: v.type }));
  }
  useReadyImages.setState({ back: { key, files } });
}
