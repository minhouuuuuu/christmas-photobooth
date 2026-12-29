import type { Photo } from '@/lib/film/film';
import { source, type PaintingId } from '@/lib/paintings';
import { createCanvas } from '@/lib/skins/skins';
import { ORNAMENTS } from './frames';
import { images, type Image_ } from './images';
import { silhouetteKey, PATTERNS } from './patterns';
import type { Scene } from './schema';
import { isSilhouette, silhouette, SILHOUETTES } from './silhouettes';
import { autoColor } from './stickers';

/** `todo`, if given: a photo not yet developed at the right size is shown at another, and what is left to do is added here. For the screen only. */
export type Resources = { photos: Map<string, Photo>; images: Map<string, Image_>; todo?: (() => void)[]; /** A plain colour in place of the photos, to know where they show. Nothing is kept. */ flatFill?: string };
const running = new Map<string, Promise<void>>();
export const resources = (photos: (Photo | null)[]): Resources => ({ photos: new Map(photos.flatMap((p) => (p ? [[p.id, p]] : []))), images });

function image(key: string, urls: string[]): Promise<void> | null {
  if (images.has(key)) return null;
  const p = running.get(key) ?? (async () => {
    for (const u of urls) { const i = new Image(); i.src = u; try { await i.decode(); images.set(key, i); return; } catch { /* next format */ } }
  })().finally(() => running.delete(key));
  running.set(key, p); return p;
}
const WIDE = 800, MAX_KEPT = 40;      // sharp enough in the export, small enough for a phone's memory
/** Prepares a sticker in its colour. Immediate: everything is drawn on the spot. */
export function sticker(ref: string, color: string) {
  if (isSilhouette(ref)) {
    const key = silhouetteKey(ref, color), already = images.get(key); if (already) { images.delete(key); images.set(key, already); return; }
    const s = SILHOUETTES[ref], [c, x] = createCanvas(WIDE, Math.round((WIDE * (s.h ?? 100)) / (s.w ?? 100))); silhouette(x, ref, WIDE, color); images.set(key, c);
    const l = [...images.keys()].filter((k) => k.includes('#')); for (const k of l.slice(0, Math.max(0, l.length - MAX_KEPT))) images.delete(k); return;
  }
  const o = ORNAMENTS[ref]; if (o && !images.has(`s:${ref}`)) { const [c, x] = createCanvas(o.w, o.h); o.draw(x); images.set(`s:${ref}`, c); }
}

/** Draws at once what can be drawn on the spot, and returns what is still to wait for. Empty: the scene is complete. */
export function missing(s: Scene): Promise<void>[] {
  const auto = autoColor(s.background), l: (Promise<void> | null)[] = [];
  for (const i of s.items) if (i.kind === 'sticker') sticker(i.ref, i.color ?? auto);
  if (s.background.kind === 'pattern') for (const m of PATTERNS[s.background.id].scattering ?? []) sticker(m.ref, m.color);
  if (s.background.kind === 'painting') { const id = s.background.id as PaintingId; l.push(image(`t:${id}`, [source(id, 2560, 'avif'), source(id, 2560, 'webp')])); }
  return l.filter((p) => p !== null);
}
/** Loads everything a scene needs. What is still missing is simply skipped by drawScene. */
export const prepare = async (s: Scene) => { await Promise.all(missing(s)); };
