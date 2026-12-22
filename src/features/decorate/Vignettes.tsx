'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { quandParti } from '@/lib/etapes';
import { tirer, type Photo } from '@/lib/film/film';
import { reglage, type FilmId } from '@/lib/film/presets';
import type { CadreId } from '@/lib/scene/cadres';
import { dessinerBande } from '@/lib/scene/dessiner';
import { formatDe, FORMES } from '@/lib/scene/formats';
import { images } from '@/lib/scene/images';
import { MATIERES, type MatiereId } from '@/lib/scene/matieres';
import { cleSilhouette, dessinerMotif, MOTIFS, type MotifId } from '@/lib/scene/motifs';
import { preparer, ressources, sticker } from '@/lib/scene/ressources';
import type { Scene } from '@/lib/scene/schema';
import { silhouette, type SilhouetteId } from '@/lib/scene/silhouettes';
import { ratioSticker } from '@/lib/scene/stickers';
import { toile as creerToile } from '@/lib/skins/skins';

// Les vignettes se rendent une par une, entre deux images : le geste en cours reste fluide.
const file: (() => void)[] = []; let tourne = false;
function enFile(f: () => void) { file.push(f); if (tourne) return; tourne = true; const suivant = () => { file.shift()?.(); if (file.length) requestAnimationFrame(suivant); else tourne = false; }; quandParti(suivant); }

function Dessin({ w, h, faire, cle }: { w: number; h: number; cle: string; faire: (c: CanvasRenderingContext2D, w: number, h: number) => void | Promise<void> }) {
  const ref = useRef<HTMLCanvasElement>(null), f = useRef(faire);
  useEffect(() => { f.current = faire; });
  useEffect(() => { let vivant = true; enFile(() => { const c = ref.current; if (!vivant || !c) return; const d = Math.min(2, devicePixelRatio || 1); c.width = w * d; c.height = h * d; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; void f.current(x, c.width, c.height); }); return () => { vivant = false; }; }, [cle, w, h]);
  return <canvas ref={ref} aria-hidden className="block bg-nuage" style={{ width: w, height: h }} />;
}

export const VignetteFilm = ({ photo, id }: { photo: Photo; id: FilmId }) => <Dessin w={92} h={69} cle={`${photo.id}${id}`} faire={(c, w, h) => { c.drawImage(tirer(photo, reglage(id), w, h), 0, 0); }} />;

/** Le bas de la vraie bande : dernière photo, ornements et légende. */
export const VignetteCadre = ({ scene: s, id, photos }: { scene: Scene; id: CadreId; photos: (Photo | null)[] }) => (
  <Dessin w={84} h={80} cle={`${id}${s.strips[0].photoIds.join()}${s.strips[0].caption}${s.film.id}`} faire={async (c, w, h) => {
    const b = { ...s.strips[0], frame: id }; await preparer({ ...s, items: [], background: { kind: 'color', id: '#ffffff' }, strips: [b] });
    const e = w / FORMES[formatDe(s.format)].w, cv = dessinerBande(b, formatDe(s.format), s.film, ressources(photos), e, false); c.drawImage(cv, 0, h - cv.height);
  }} />
);
/** Dessin immédiat, pour les tuiles : cinquante silhouettes coûtent moins qu'une photo développée. */
function Tuilette({ cle, faire }: { cle: string; faire: (c: CanvasRenderingContext2D, cote: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), f = useRef(faire);
  useLayoutEffect(() => { f.current = faire; });
  useLayoutEffect(() => { const c = ref.current!, d = Math.min(2, devicePixelRatio || 1); c.width = c.height = 68 * d; f.current(c.getContext('2d')!, 68 * d); }, [cle]);
  return <canvas ref={ref} aria-hidden />;
}
/** La silhouette tient dans un carré à marges ; le creux efface la toile, donc une toile par dessin. */
export const VignetteSilhouette = ({ id, couleur }: { id: SilhouetteId; couleur: string }) => (
  <Tuilette cle={`${id}${couleur}`} faire={(c, n) => { const r = ratioSticker(id), l = Math.min(n * (r < 0.5 ? 0.9 : 0.74), (n * 0.74) / r); c.translate((n - l) / 2, (n - l * r) / 2); silhouette(c, id, l, couleur); }} />
);
export const VignetteOrnement = ({ id }: { id: string }) => <Tuilette cle={id} faire={(c, n) => { sticker(id, ''); const im = images.get(`s:${id}`), r = ratioSticker(id); if (im) c.drawImage(im, -n * 0.8, (n - 2.6 * n * r) / 2, 2.6 * n, 2.6 * n * r); }} />;
export const VignetteMatiere = ({ id }: { id: MatiereId }) => <Tuilette cle={id} faire={(c, n) => { const [cv, x] = creerToile(150, 150); MATIERES[id].dessiner(x, 150, 150); c.drawImage(cv, 0, 0, n, n); }} />;
export const VignetteMotif = ({ id }: { id: MotifId }) => (
  <Tuilette cle={id} faire={(c, n) => {
    const l = new Map<string, HTMLCanvasElement>(); for (const m of MOTIFS[id].semis ?? []) { const [cv, x] = creerToile(96, Math.round(96 * ratioSticker(m.ref))); silhouette(x, m.ref, 96, m.couleur); l.set(cleSilhouette(m.ref, m.couleur), cv); }
    dessinerMotif(c, id, l, n * 2.3, n * 2.3);
  }} />
);
