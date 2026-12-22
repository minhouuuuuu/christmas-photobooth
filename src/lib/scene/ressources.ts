import type { Photo } from '@/lib/film/film';
import { source, type TableauId } from '@/lib/paintings';
import { fonte } from '@/lib/police';
import { toile as creerToile } from '@/lib/skins/skins';
import { cadre, ORNEMENTS } from './cadres';
import { images, type Image_ } from './images';
import { cleSilhouette, MOTIFS } from './motifs';
import type { PoliceTexte, Scene } from './schema';
import { estSilhouette, silhouette, SILHOUETTES } from './silhouettes';
import { couleurAuto } from './stickers';

/** `manque`, s'il est donné : une photo pas encore développée à la bonne taille est montrée à une autre, et ce qu'il reste à faire s'ajoute ici. Pour l'écran seulement. */
export type Ressources = { photos: Map<string, Photo>; images: Map<string, Image_>; manque?: (() => void)[] };
const enCours = new Map<string, Promise<void>>();
export const ressources = (photos: (Photo | null)[]): Ressources => ({ photos: new Map(photos.flatMap((p) => (p ? [[p.id, p]] : []))), images });

function image(cle: string, urls: string[]): Promise<void> | null {
  if (images.has(cle)) return null;
  const p = enCours.get(cle) ?? (async () => {
    for (const u of urls) { const i = new Image(); i.src = u; try { await i.decode(); images.set(cle, i); return; } catch { /* format suivant */ } }
  })().finally(() => enCours.delete(cle));
  enCours.set(cle, p); return p;
}
const LARGE = 800, GARDEES = 40;      // assez net à l'export, assez peu pour la mémoire d'un téléphone
/** Prépare un sticker dans sa couleur. Immédiat : tout est dessiné sur place. */
export function sticker(ref: string, couleur: string) {
  if (estSilhouette(ref)) {
    const cle = cleSilhouette(ref, couleur), deja = images.get(cle); if (deja) { images.delete(cle); images.set(cle, deja); return; }
    const s = SILHOUETTES[ref], [c, x] = creerToile(LARGE, Math.round((LARGE * (s.h ?? 100)) / (s.w ?? 100))); silhouette(x, ref, LARGE, couleur); images.set(cle, c);
    const l = [...images.keys()].filter((k) => k.includes('#')); for (const k of l.slice(0, Math.max(0, l.length - GARDEES))) images.delete(k); return;
  }
  const o = ORNEMENTS[ref]; if (o && !images.has(`s:${ref}`)) { const [c, x] = creerToile(o.w, o.h); o.dessiner(x); images.set(`s:${ref}`, c); }
}
const lues = new Set<PoliceTexte>();
export const police = (p: PoliceTexte): Promise<void> | null => (lues.has(p) ? null : document.fonts.load(fonte(p, 40), 'Thược dược ở Đà Lạt, ẳẵ 0123').then(() => { lues.add(p); }, () => {}));

/** Dessine tout de suite ce qui se dessine sur place, et rend ce qu'il faut encore attendre. Vide : la scène est complète. */
export function manquants(s: Scene): Promise<void>[] {
  const auto = couleurAuto(s.background), l = s.items.map((i) => (i.kind === 'text' ? police(i.police) : null));
  for (const i of s.items) if (i.kind === 'sticker') sticker(i.ref, i.couleur ?? auto);
  if (s.background.kind === 'pattern') for (const m of MOTIFS[s.background.id].semis ?? []) sticker(m.ref, m.couleur);
  if (s.background.kind === 'painting') { const id = s.background.id as TableauId; l.push(image(`t:${id}`, [source(id, 2560, 'avif'), source(id, 2560, 'webp')])); }
  for (const b of s.strips) l.push(police(cadre(b.frame).legende.police));
  l.push(police('pinyon'), police('patrick'), police('xanh')); return l.filter((p) => p !== null);
}
/** Charge tout ce dont une scène a besoin. Ce qui manque encore est simplement sauté par drawScene. */
export const preparer = async (s: Scene) => { await Promise.all(manquants(s)); };
