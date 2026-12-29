'use client';
// Everything the season offers, large. /dev/catalogue?what=frames|ornaments|prelude|stickers|patterns|textures&only=id&width=pixels
import { useEffect, useRef, useState } from 'react';
import type { Photo } from '@/lib/film/film';
import { setting } from '@/lib/film/presets';
import { SHOWN_FRAMES, ORNAMENTS, SHOWN_ORNAMENTS } from '@/lib/scene/frames';
import { changeStyle, createScene } from '@/lib/scene/create';
import { drawStrip, exportImage } from '@/lib/scene/draw';
import { SHAPES, type ShapeId } from '@/lib/scene/formats';
import { TEXTURES, SHOWN_TEXTURES } from '@/lib/scene/textures';
import { silhouetteKey, drawPattern, PATTERNS, SHOWN_PATTERNS } from '@/lib/scene/patterns';
import { prepare, resources } from '@/lib/scene/resources';
import { silhouette, SHOWN_STICKERS } from '@/lib/scene/silhouettes';
import { ratioSticker } from '@/lib/scene/stickers';
import { createCanvas } from '@/lib/skins/skins';
import { lantern } from '@/lib/skins/tet';

type Drawing = { name: string; w: number; h: number; draw: (c: CanvasRenderingContext2D) => void | Promise<void> };
async function fakePhotos(): Promise<Photo[]> {
  return Promise.all(Array.from({ length: 8 }, async (_, i) => {
    const im = new Image(); im.src = `/paintings/prelude/${['toque', 'eleonore', 'veil', 'bindo'][i % 4]}.webp`; await im.decode(); const [cv, c] = createCanvas(1200, 900);
    c.fillStyle = ['#9DB3BE', '#E9DCC3', '#C9B9C4', '#B9C4AE'][i % 4]; c.fillRect(0, 0, 1200, 900); const h = 880, w = (h * im.width) / im.height; c.drawImage(im, 600 - w / 2 + (i > 3 ? 90 : -40), 20, w, h);
    return { id: `f${i}`, image: cv, crop: { x: 0.5, y: 0.5, zoom: 1 } };
  }));
}
function Cell({ d }: { d: Drawing }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const cv = ref.current!, c = cv.getContext('2d')!; cv.width = d.w * 2; cv.height = d.h * 2; c.scale(2, 2); void Promise.resolve(d.draw(c)).then(() => { cv.dataset.ready = 'yes'; }); }, [d]);
  return <figure style={{ margin: 0 }}><canvas ref={ref} data-name={d.name} style={{ width: d.w, height: d.h, display: 'block' }} /><figcaption style={{ font: '12px system-ui', padding: '4px 0' }}>{d.name}</figcaption></figure>;
}
export function Catalogue() {
  const [l, setL] = useState<Drawing[]>([]);
  useEffect(() => { void (async () => {
    const q = new URLSearchParams(location.search), what = q.get('what') ?? 'frames', alone = q.get('only'), width = +(q.get('width') ?? 0), wanted = (id: string) => !alone || alone === id; let r: Drawing[] = [];
    if (what === 'frames') {
      const photos = await fakePhotos(), shape = (q.get('shape') ?? 'strip4') as ShapeId, f = SHAPES[shape], w = width || 230;
      r = SHOWN_FRAMES.filter(wanted).map((id) => ({ name: id, w, h: (w * f.h) / f.w, draw: (c) => { const b = { photoIds: photos.map((p) => p.id), frame: id, caption: q.get('caption') ?? 'Còn 40 ngày nữa là tới Tết', back: { message: '' } }; c.drawImage(drawStrip(b, shape, setting(), resources(photos), (2 * w) / f.w, false), 0, 0, w, (w * f.h) / f.w); } }));
    } else if (what === 'compositions') {
      // what is seen on arriving at the decoration: four assortments
      const photos = await fakePhotos(), w = width || 330;
      r = [0, 1, 2, 3].flatMap((i) => (['strip4', 'pair4'] as const).map((f) => ({ name: `${f} ${i}`, w, h: w * 1.25, draw: async (c: CanvasRenderingContext2D) => { let s = createScene(photos, f, setting().id, 'Còn 40 ngày nữa là tới Tết'); for (let k = 0; k < i; k++) s = changeStyle(s); await prepare(s); c.imageSmoothingQuality = 'high'; c.drawImage(exportImage(s, resources(photos)), 0, 0, w, w * 1.25); } })));
    } else if (what === 'ornaments') r = SHOWN_ORNAMENTS.filter(wanted).map((id) => { const o = ORNAMENTS[id], w = width || 480; return { name: id, w, h: (w * o.h) / o.w, draw: (c) => { c.scale(w / o.w, w / o.w); o.draw(c); } }; });
    else if (what === 'prelude') r = [...(['nhanh-dao', 'nhanh-mai'] as const).map((id) => ({ name: id, w: 480, h: 384, draw: (c: CanvasRenderingContext2D) => { c.scale(0.48, 0.48); ORNAMENTS[id].draw(c); } })), { name: 'lantern', w: 360, h: 430, draw: (c) => { c.translate(180, 70); lantern(c, 88); } }];      // read by scripts/prelude-tet.mjs
    else if (what === 'stickers') r = Object.values(SHOWN_STICKERS).flat().filter(wanted).map((id) => { const w = width || 150; return { name: id, w, h: w * ratioSticker(id), draw: (c) => silhouette(c, id, w, q.get('color') ? `#${q.get('color')}` : '#9A2F22') }; });
    else if (what === 'patterns') r = SHOWN_PATTERNS.filter(wanted).map((id) => { const w = width || 260; return { name: id, w, h: w * 1.25, draw: (c) => { const m = new Map<string, HTMLCanvasElement>(); for (const s of PATTERNS[id].scattering ?? []) { const [cv, x] = createCanvas(256, Math.round(256 * ratioSticker(s.ref))); silhouette(x, s.ref, 256, s.color); m.set(silhouetteKey(s.ref, s.color), cv); } drawPattern(c, id, m, w, w * 1.25); } }; });
    else r = SHOWN_TEXTURES.filter(wanted).map((id) => { const w = width || 260; return { name: id, w, h: w * 1.25, draw: (c) => { const [cv, x] = createCanvas(540, 675); TEXTURES[id].draw(x, 540, 675); c.drawImage(cv, 0, 0, w, w * 1.25); } }; });
    setL(r);
  })(); }, []);
  return <main style={{ position: 'absolute', inset: 0, overflow: 'auto', background: '#EDEBE2', padding: 20, display: 'flex', flexWrap: 'wrap', gap: 20, alignContent: 'flex-start' }}>{l.map((d) => <Cell key={d.name} d={d} />)}</main>;
}
