import type { Photo } from '../film/film';
import { printPhoto } from '../film/film';
import type { FilmSetting } from '../film/presets';
import { breathe } from '../ahead';
import { stackOrder, places, canvasSize } from '../scene/layout';
import { drawScene } from '../scene/draw';
import { spots, SHAPES } from '../scene/formats';
import { prepare, resources } from '../scene/resources';
import type { Scene } from '../scene/schema';
import { clipOf } from './clips';

export const IPS = 30, WIDE = 1080;
const EMPTY = '#1B1712', FLASH = 5, START = 14, WAIT = 8, END = 50;      // in frames

type Moment = { filled: number; pose?: number; image?: number; flash?: number };
/** The film, frame by frame: the finished strip for a moment, then empty, then one pose after another, and the finished strip. */
export function timeline(clips: number[]): Moment[] {
  const n = clips.length, l: Moment[] = [...Array<Moment>(START).fill({ filled: n }), ...Array<Moment>(WAIT).fill({ filled: 0 })];
  clips.forEach((images, pose) => {
    for (let image = 0; image < images; image++) l.push({ filled: pose, pose, image });
    for (let k = images ? FLASH : 10; k--;) l.push({ filled: pose + 1, pose, flash: images ? (k + 1) / FLASH : 0 });
  });
  return [...l, ...Array<Moment>(END).fill({ filled: n })];
}

const makeCanvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; return [c, x] as const; };
type Slot = { photo: Photo | null; strip: number; x: number; y: number; w: number; h: number; tw: number; th: number };

/**
 * What it takes to draw any frame of the film without redoing the composition. It is drawn twice, with black slots then white slots:
 * the difference says how much photo shows through at each pixel, and the black version everything that covers it. Paper, stickers and shadows therefore fall right.
 */
function assemble(s: Scene, photos: (Photo | null)[]) {
  const [tw] = canvasSize(s), e = WIDE / tw, H = 2 * Math.round((canvasSize(s)[1] * e) / 2), r = resources(photos), parId = new Map(photos.map((p) => [p?.id, p]));
  const [black, n] = makeCanvas(WIDE, H), [mask, m] = makeCanvas(WIDE, H), [output, c] = makeCanvas(WIDE, H);
  drawScene(n, s, { ...r, flatFill: '#000' }, e); drawScene(m, s, { ...r, flatFill: '#fff' }, e); m.globalCompositeOperation = 'difference'; m.drawImage(black, 0, 0);
  const l = places(s), f = SHAPES[s.format], slots: Slot[] = s.strips.flatMap((b, strip) => spots(s.format).map((p, k) => { const z = (l[strip].w * e) / f.w; return { photo: parId.get(b.photoIds[k]) ?? null, strip, ...p, tw: Math.round(p.w * z), th: Math.round(p.h * z) }; }));
  const prints = new Map<number, HTMLCanvasElement>(), finishedImage = (i: number) => { const q = slots[i]; if (!q.photo) return null; let t = prints.get(i); if (!t) prints.set(i, (t = printPhoto(q.photo, s.film, q.tw, q.th))); return t; };
  const inStrip = (strip: number, run: () => void) => { const p = l[strip]; c.save(); c.scale(e, e); c.translate(p.x, p.y); c.rotate(p.a); c.scale(p.w / f.w, p.h / f.h); c.translate(-f.w / 2, -f.h / 2); run(); c.restore(); };
  /** `live`: the clip image to show in slot `pose`. */
  const draw = ({ filled, pose, flash = 0 }: Moment, live: HTMLCanvasElement | null) => {
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, WIDE, H);
    for (const strip of stackOrder(s)) inStrip(strip, () => {
      slots.forEach((q, i) => {
        if (q.strip !== strip) return; const im = i < filled ? finishedImage(i) : i === pose ? live : null;
        if (im) c.drawImage(im, q.x - 2, q.y - 2, q.w + 4, q.h + 4); else { c.fillStyle = EMPTY; c.fillRect(q.x - 2, q.y - 2, q.w + 4, q.h + 4); }
        if (i === pose && flash) { c.fillStyle = `rgb(255 250 240 / ${flash * 0.9})`; c.fillRect(q.x - 2, q.y - 2, q.w + 4, q.h + 4); }
      });
    });
    c.globalCompositeOperation = 'multiply'; c.drawImage(mask, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(black, 0, 0);
  };
  return { output, H, slots, draw };
}

/** An image of the clip, cropped and developed like the photo: same film, same grain, the last one blends into the real one. */
async function develop(b: Blob, q: Slot, film: FilmSetting, small: HTMLCanvasElement, target: HTMLCanvasElement) {
  const im = await createImageBitmap(b); if (small.width !== im.width || small.height !== im.height) { small.width = im.width; small.height = im.height; }
  small.getContext('2d')!.drawImage(im, 0, 0); im.close(); return printPhoto({ ...q.photo!, image: small }, film, q.tw, q.th, target);
}

/** Makes the film as mp4, in the browser. `null` if it was abandoned on the way. Fails where the browser cannot encode. */
export async function makeVideo(s: Scene, photos: (Photo | null)[], advance: (p: number) => void, useful: () => boolean): Promise<Blob | null> {
  const { BufferTarget, CanvasSource, getFirstEncodableVideoCodec, Mp4OutputFormat, Output } = await import('mediabunny'); await prepare(s); if (!useful()) return null;
  const { output, H, slots, draw } = assemble(s, photos), clips = slots.map((q) => clipOf(q.photo) ?? []), film = timeline(clips.map((l) => l.length)), bitrate = 7e6;
  const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width: WIDE, height: H, bitrate }); if (!codec) throw new Error('no video encoder');
  const target = new BufferTarget(), o = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: target }), source = new CanvasSource(output, { codec, bitrate, keyFrameInterval: 2 });
  o.addVideoTrack(source, { frameRate: IPS }); await o.start();
  const small = document.createElement('canvas'), live = document.createElement('canvas'); let before: Moment | null = null, t0 = performance.now();
  for (const [k, x] of film.entries()) {
    if (x !== before) { const im = x.image === undefined ? null : await develop(clips[x.pose!][x.image], slots[x.pose!], s.film, small, live); draw(x, im); before = x; }
    await source.add(k / IPS, 1 / IPS);
    if (performance.now() - t0 > 24) { advance(k / film.length); await breathe(); t0 = performance.now(); }      // the page keeps responding
    if (!useful()) { await o.cancel(); return null; }
  }
  await o.finalize(); advance(1); return new Blob([target.buffer!], { type: 'video/mp4' });
}
/** Can the browser encode? With no sure answer before trying, we check that it has the tool. */
export const canMakeVideo = () => typeof VideoEncoder !== 'undefined';
