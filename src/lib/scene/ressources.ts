import type { Photo } from '@/lib/film/film';
import { source, type TableauId } from '@/lib/paintings';
import { fonte } from '@/lib/police';
import { toile as creerToile } from '@/lib/skins/skins';
import { cadre, ORNEMENTS } from './cadres';
import type { PoliceTexte, Scene } from './schema';
import { estDecoupe } from './stickers';

type Image_ = HTMLImageElement | HTMLCanvasElement;
export type Ressources = { photos: Map<string, Photo>; images: Map<string, Image_> };
const images = new Map<string, Image_>(), enCours = new Map<string, Promise<void>>();
export const ressources = (photos: (Photo | null)[]): Ressources => ({ photos: new Map(photos.flatMap((p) => (p ? [[p.id, p]] : []))), images });

function image(cle: string, urls: string[]): Promise<void> {
  if (images.has(cle)) return Promise.resolve();
  const p = enCours.get(cle) ?? (async () => {
    for (const u of urls) { const i = new Image(); i.src = u; try { await i.decode(); images.set(cle, i); return; } catch { /* format suivant */ } }
  })().finally(() => enCours.delete(cle));
  enCours.set(cle, p); return p;
}
export function sticker(ref: string): Promise<void> {
  if (estDecoupe(ref)) return image(`s:${ref}`, [`/stickers/${ref}.webp`]);
  const o = ORNEMENTS[ref];
  if (o && !images.has(`s:${ref}`)) { const [c, x] = creerToile(o.w, o.h); o.dessiner(x); images.set(`s:${ref}`, c); }
  return Promise.resolve();
}
export const police = (p: PoliceTexte) => document.fonts.load(fonte(p, 40), 'Thược dược ở Đà Lạt, ẳẵ 0123').then(() => {}, () => {});

/** Charge tout ce dont une scène a besoin. Ce qui manque encore est simplement sauté par drawScene. */
export async function preparer(s: Scene) {
  const l: Promise<void>[] = s.items.map((i) => (i.kind === 'sticker' ? sticker(i.ref) : police(i.police)));
  if (s.background.kind === 'painting') { const id = s.background.id as TableauId; l.push(image(`t:${id}`, [source(id, 2560, 'avif'), source(id, 2560, 'webp')])); }
  for (const b of s.strips) l.push(police(cadre(b.frame).legende.police));
  l.push(police('pinyon'), police('patrick'), police('xanh')); await Promise.all(l);
}
