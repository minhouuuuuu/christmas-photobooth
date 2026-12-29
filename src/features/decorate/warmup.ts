import { useEffect } from 'react';
import { runAhead, inSteps } from '@/lib/ahead';
import { useGift } from '@/lib/gift';
import { lastView, openScene, scene as running } from '@/lib/deco';
import { useScreen } from '@/lib/screen';
import type { Photo } from '@/lib/film/film';
import type { FilmId } from '@/lib/film/presets';
import { homeBackground, useBackgrounds } from '@/lib/backgrounds';
import { keepPainting } from '@/lib/paintings/keep';
import { usePreferences } from '@/lib/preferences';
import { createScene } from '@/lib/scene/create';
import { stripsInSteps, drawScene, stripSteps, backgroundInSteps } from '@/lib/scene/draw';
import { formatOf, type FormatId } from '@/lib/scene/formats';
import { prepare, resources, sticker } from '@/lib/scene/resources';
import type { Scene } from '@/lib/scene/schema';
import { autoColor } from '@/lib/scene/stickers';
import { useCaption } from '@/lib/scene/useCaption';
import { useStudio } from '@/lib/studio';
import { fit, density, arrange } from './measures';
import { warmFrames, warmTabs } from './Thumbs';

type Start = { photos: Photo[]; format: FormatId; film: FilmId; caption: string; word: string };
let planned: (Start & { scene: Scene }) | null = null;
useStudio.subscribe((s) => { if (!s.photos.length) planned = null; });
/** The starting composition. The same as long as nothing has changed: what was prepared for it is used on opening. */
export function compose(d: Start): Scene {
  if (!planned || (Object.keys(d) as (keyof Start)[]).some((k) => planned![k] !== d[k])) planned = { ...d, scene: createScene(d.photos, d.format, d.film, d.caption, d.word) };
  return planned.scene;
}

/** Everything the editor shows on opening, in small jobs: the painting, the stickers, the photos, the strips, the velvet, then the whole image and the thumbnails. */
function* jobs(s: Scene, photos: Photo[], W: number, H: number, bottom: number): Generator<() => unknown> {
  const { painting, chosen } = usePreferences.getState(), r = resources(photos), auto = autoColor(s.background), { place } = arrange(W, H, bottom), a = fit(s, place.w, place.h), d = density(a.W, a.H), e = (a.W * d) / a.tw;
  if (!homeBackground(useBackgrounds.getState())) yield () => keepPainting(chosen ? painting : 'bg-1');
  for (const i of s.items) if (i.kind === 'sticker') yield () => sticker(i.ref, i.color ?? auto);
  yield () => prepare(s);
  yield* stripSteps(s, r, e); yield* inSteps(backgroundInSteps(s));
  yield () => { if (lastView.scene === s) return; const c = document.createElement('canvas'); c.width = a.W * d; c.height = a.H * d; drawScene(c.getContext('2d')!, s, r, c.width / a.tw); if (!running()) { lastView.scene = s; lastView.canvas = c; } };
  yield* warmFrames(s, photos);
}

/** From the board and the machine: prepares the editor while the person looks at their photos. Returns what it takes to open it. */
export function useWarmEditor(active: boolean, delay = 0) {
  const { photos, format, film } = useStudio(), { caption } = useCaption(), word = useGift((x) => x.gift?.message ?? ''), { w, h, bottom } = useScreen(), complete = photos.length > 0 && photos.every(Boolean);
  useEffect(() => {
    if (!active || !complete) return; const l = photos as Photo[], already = running();
    return runAhead(jobs(already && formatOf(already.format) === format ? already : compose({ photos: l, format, film, caption, word }), l, w, h, bottom), delay);
  }, [active, delay, complete, photos, format, film, caption, word, w, h, bottom]);
  return () => { if (complete && !running()) openScene(compose({ photos: photos as Photo[], format, film, caption, word })); };
}
/** From the editor: the tabs not opened yet, then the photos at file size. The final screen only has to lay the backdrop around them. */
function* next(s: Scene, photos: (Photo | null)[]): Generator<() => unknown> { if (photos[0]) yield* warmTabs(photos[0]); yield* inSteps(stripsInSteps(s, resources(photos))); }
export function useWarmExport(s: Scene | undefined, photos: (Photo | null)[]) {
  useEffect(() => { if (s && photos.every(Boolean)) return runAhead(next(s, photos), 1200); }, [s, photos]);
}
