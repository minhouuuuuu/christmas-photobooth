'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { afterTakeoff } from '@/lib/stages';
import { printPhoto, type Photo } from '@/lib/film/film';
import { FILM_IDS, setting, type FilmId } from '@/lib/film/presets';
import { SHOWN_FRAMES, type FrameId } from '@/lib/scene/frames';
import { drawStrip } from '@/lib/scene/draw';
import { formatOf, SHAPES } from '@/lib/scene/formats';
import { images } from '@/lib/scene/images';
import { SHOWN_TEXTURES, TEXTURES, type TextureId } from '@/lib/scene/textures';
import { silhouetteKey, drawPattern, SHOWN_PATTERNS, PATTERNS, type PatternId } from '@/lib/scene/patterns';
import { prepare, resources, sticker } from '@/lib/scene/resources';
import type { Scene } from '@/lib/scene/schema';
import { silhouette, type SilhouetteId } from '@/lib/scene/silhouettes';
import { ratioSticker } from '@/lib/scene/stickers';
import { createCanvas } from '@/lib/skins/skins';
import { density } from './measures';

// Thumbnails are rendered between two frames, a few milliseconds at a time: the gesture in progress stays smooth.
// A developed photo keeps the graphics card busy well after the call: never two in the same frame.
const queue: { run: () => void; photo: boolean }[] = [], SLICE = 6; let running = false;
function enqueue(run: () => void, photo: boolean) {
  queue.push({ run, photo }); if (running) return; running = true;
  const next = () => { const t0 = performance.now(); do queue.shift()?.run(); while (queue.length && !queue[0].photo && performance.now() - t0 < SLICE); if (queue.length) requestAnimationFrame(next); else running = false; };
  afterTakeoff(next);
}
// Once made, a thumbnail is kept: going back to a tab redraws nothing.
const made = new Map<string, HTMLCanvasElement>(), MAX_KEPT = 240;
function remember(key: string, c: HTMLCanvasElement) { made.delete(key); made.set(key, c); if (made.size > MAX_KEPT) made.delete(made.keys().next().value!); }

type Thumb = { cacheKey: string; w: number; h: number; /** Develops a photo. */ photo?: boolean; run: (c: CanvasRenderingContext2D, w: number, h: number) => void | Promise<void> };
async function paint({ w, h, cacheKey: key, run }: Thumb) {
  const d = density(w, h), [v, x] = createCanvas(w * d, h * d); x.imageSmoothingQuality = 'high'; const p = run(x, v.width, v.height); if (p) await p; remember(key, v); return v;
}
function Drawing({ w, h, run, cacheKey: key, photo = false }: Thumb) {
  const ref = useRef<HTMLCanvasElement>(null), f = useRef(run);
  useLayoutEffect(() => { f.current = run; });
  useLayoutEffect(() => {
    let alive = true; const show = (v: HTMLCanvasElement) => { const c = ref.current; if (!alive || !c) return; c.width = v.width; c.height = v.height; c.getContext('2d')!.drawImage(v, 0, 0); }, already = made.get(key);
    if (already) { remember(key, already); show(already); } else enqueue(() => { if (alive) void paint({ w, h, cacheKey: key, run: f.current }).then(show); }, photo);
    return () => { alive = false; };
  }, [key, w, h, photo]);
  return <canvas ref={ref} width={w} height={h} aria-hidden />;
}
/** Draws the missing ones ahead of time, one per job. */
function* warmThumbs(l: Thumb[]): Generator<() => unknown> { for (const v of l) yield () => (made.has(v.cacheKey) ? undefined : paint(v)); }
/** A value that waits for the end of the typing. */
function useSettled<T>(v: T, ms = 350) { const [x, setX] = useState(v); useEffect(() => { const m = setTimeout(() => setX(v), ms); return () => clearTimeout(m); }, [v, ms]); return x; }

const view = (p: Photo) => `${p.id}${p.crop.x},${p.crop.y},${p.crop.zoom}`;
const film = (photo: Photo, id: FilmId): Thumb => ({ photo: true, w: 92, h: 69, cacheKey: `film|${view(photo)}|${id}`, run: (c, w, h) => { c.drawImage(printPhoto(photo, setting(id), w, h), 0, 0); } });
export const FilmThumb = ({ photo, id }: { photo: Photo; id: FilmId }) => <Drawing {...film(photo, id)} />;

/** The bottom of the real strip: last photo, ornaments and caption. */
const bottom = (s: Scene, id: FrameId, photos: (Photo | null)[], caption: string): Thumb => ({
  photo: true, w: 84, h: 80, cacheKey: `frame|${id}|${photos.map((p) => (p ? view(p) : '-')).join()}|${caption}|${s.film.id}`, run: async (c, w, h) => {
    const b = { ...s.strips[0], frame: id, caption: caption }; await prepare({ ...s, items: [], background: { kind: 'color', id: '#ffffff' }, strips: [b] });
    const e = w / SHAPES[formatOf(s.format)].w, cv = drawStrip(b, formatOf(s.format), setting(s.film.id), resources(photos), e, false); c.drawImage(cv, 0, h - cv.height);
  },
});
export const FrameThumb = ({ scene: s, id, photos }: { scene: Scene; id: FrameId; photos: (Photo | null)[] }) => <Drawing {...bottom(s, id, photos, useSettled(s.strips[0].caption))} />;
export const warmFrames = (s: Scene, photos: (Photo | null)[]) => warmThumbs(SHOWN_FRAMES.map((id) => bottom(s, id, photos, s.strips[0].caption)));
const SIDE = 68;
/** The silhouette fits in a square with margins; carving erases the canvas, hence one canvas per drawing. */
export const SilhouetteThumb = ({ id, color }: { id: SilhouetteId; color: string }) => (
  <Drawing w={SIDE} h={SIDE} cacheKey={`shape|${id}|${color}`} run={(c, n) => { const r = ratioSticker(id), l = Math.min(n * (r < 0.5 ? 0.9 : 0.74), (n * 0.74) / r); c.translate((n - l) / 2, (n - l * r) / 2); silhouette(c, id, l, color); }} />
);
export const OrnamentThumb = ({ id }: { id: string }) => <Drawing w={SIDE} h={SIDE} cacheKey={`ornament|${id}`} run={(c, n) => { sticker(id, ''); const im = images.get(`s:${id}`), r = ratioSticker(id); if (im) c.drawImage(im, -n * 0.8, (n - 2.6 * n * r) / 2, 2.6 * n, 2.6 * n * r); }} />;
const texture = (id: TextureId): Thumb => ({ w: SIDE, h: SIDE, cacheKey: `texture|${id}`, run: (c, n) => { const [cv, x] = createCanvas(150, 150); TEXTURES[id].draw(x, 150, 150); c.drawImage(cv, 0, 0, n, n); } });
export const TextureThumb = ({ id }: { id: TextureId }) => <Drawing {...texture(id)} />;
const pattern = (id: PatternId): Thumb => ({
  w: SIDE, h: SIDE, cacheKey: `pattern|${id}`, run: (c, n) => {
    const l = new Map<string, HTMLCanvasElement>(); for (const m of PATTERNS[id].scattering ?? []) { const [cv, x] = createCanvas(96, Math.round(96 * ratioSticker(m.ref))); silhouette(x, m.ref, 96, m.color); l.set(silhouetteKey(m.ref, m.color), cv); }
    drawPattern(c, id, l, n * 2.3, n * 2.3);
  },
});
export const PatternThumb = ({ id }: { id: PatternId }) => <Drawing {...pattern(id)} />;
/** The tabs not opened yet: films, textures, patterns. */
export const warmTabs = (photo: Photo) => warmThumbs([...FILM_IDS.map((id) => film(photo, id)), ...SHOWN_TEXTURES.map(texture), ...SHOWN_PATTERNS.map(pattern)]);
