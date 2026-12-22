'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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

// Les vignettes se rendent entre deux images, quelques millisecondes à la fois : le geste en cours reste fluide.
// Une photo développée occupe la carte graphique bien après l'appel : jamais deux dans la même image.
const file: { faire: () => void; photo: boolean }[] = [], TRANCHE = 6; let tourne = false;
function enFile(faire: () => void, photo: boolean) {
  file.push({ faire, photo }); if (tourne) return; tourne = true;
  const suivant = () => { const t0 = performance.now(); do file.shift()?.faire(); while (file.length && !file[0].photo && performance.now() - t0 < TRANCHE); if (file.length) requestAnimationFrame(suivant); else tourne = false; };
  quandParti(suivant);
}
// Une fois faite, une vignette est gardée : revenir sur un onglet ne redessine rien.
const faites = new Map<string, HTMLCanvasElement>(), GARDEES = 240;
function garder(cle: string, c: HTMLCanvasElement) { faites.delete(cle); faites.set(cle, c); if (faites.size > GARDEES) faites.delete(faites.keys().next().value!); }

function Dessin({ w, h, faire, cle, photo = false }: { w: number; h: number; cle: string; photo?: boolean; faire: (c: CanvasRenderingContext2D, w: number, h: number) => void | Promise<void> }) {
  const ref = useRef<HTMLCanvasElement>(null), f = useRef(faire);
  useLayoutEffect(() => { f.current = faire; });
  useLayoutEffect(() => {
    let vivant = true; const montrer = (v: HTMLCanvasElement) => { const c = ref.current; if (!vivant || !c) return; c.width = v.width; c.height = v.height; c.getContext('2d')!.drawImage(v, 0, 0); garder(cle, v); }, deja = faites.get(cle);
    if (deja) montrer(deja);
    else enFile(() => { if (!vivant) return; const d = Math.min(2, devicePixelRatio || 1), [v, x] = creerToile(w * d, h * d); x.imageSmoothingQuality = 'high'; const p = f.current(x, v.width, v.height); if (p) void p.then(() => montrer(v)); else montrer(v); }, photo);
    return () => { vivant = false; };
  }, [cle, w, h, photo]);
  return <canvas ref={ref} width={w} height={h} aria-hidden />;
}
/** Une valeur qui attend la fin de la frappe. */
function useCalme<T>(v: T, ms = 350) { const [x, setX] = useState(v); useEffect(() => { const m = setTimeout(() => setX(v), ms); return () => clearTimeout(m); }, [v, ms]); return x; }

const vue = (p: Photo) => `${p.id}${p.cadrage.x},${p.cadrage.y},${p.cadrage.zoom}`;
export const VignetteFilm = ({ photo, id }: { photo: Photo; id: FilmId }) => <Dessin photo w={92} h={69} cle={`film|${vue(photo)}|${id}`} faire={(c, w, h) => { c.drawImage(tirer(photo, reglage(id), w, h), 0, 0); }} />;

/** Le bas de la vraie bande : dernière photo, ornements et légende. */
export function VignetteCadre({ scene: s, id, photos }: { scene: Scene; id: CadreId; photos: (Photo | null)[] }) {
  const legende = useCalme(s.strips[0].caption);
  return (
    <Dessin photo w={84} h={80} cle={`cadre|${id}|${photos.map((p) => (p ? vue(p) : '-')).join()}|${legende}|${s.film.id}`} faire={async (c, w, h) => {
      const b = { ...s.strips[0], frame: id, caption: legende }; await preparer({ ...s, items: [], background: { kind: 'color', id: '#ffffff' }, strips: [b] });
      const e = w / FORMES[formatDe(s.format)].w, cv = dessinerBande(b, formatDe(s.format), reglage(s.film.id), ressources(photos), e, false); c.drawImage(cv, 0, h - cv.height);
    }} />
  );
}
const COTE = 68;
/** La silhouette tient dans un carré à marges ; le creux efface la toile, donc une toile par dessin. */
export const VignetteSilhouette = ({ id, couleur }: { id: SilhouetteId; couleur: string }) => (
  <Dessin w={COTE} h={COTE} cle={`forme|${id}|${couleur}`} faire={(c, n) => { const r = ratioSticker(id), l = Math.min(n * (r < 0.5 ? 0.9 : 0.74), (n * 0.74) / r); c.translate((n - l) / 2, (n - l * r) / 2); silhouette(c, id, l, couleur); }} />
);
export const VignetteOrnement = ({ id }: { id: string }) => <Dessin w={COTE} h={COTE} cle={`ornement|${id}`} faire={(c, n) => { sticker(id, ''); const im = images.get(`s:${id}`), r = ratioSticker(id); if (im) c.drawImage(im, -n * 0.8, (n - 2.6 * n * r) / 2, 2.6 * n, 2.6 * n * r); }} />;
export const VignetteMatiere = ({ id }: { id: MatiereId }) => <Dessin w={COTE} h={COTE} cle={`matiere|${id}`} faire={(c, n) => { const [cv, x] = creerToile(150, 150); MATIERES[id].dessiner(x, 150, 150); c.drawImage(cv, 0, 0, n, n); }} />;
export const VignetteMotif = ({ id }: { id: MotifId }) => (
  <Dessin w={COTE} h={COTE} cle={`motif|${id}`} faire={(c, n) => {
    const l = new Map<string, HTMLCanvasElement>(); for (const m of MOTIFS[id].semis ?? []) { const [cv, x] = creerToile(96, Math.round(96 * ratioSticker(m.ref))); silhouette(x, m.ref, 96, m.couleur); l.set(cleSilhouette(m.ref, m.couleur), cv); }
    dessinerMotif(c, id, l, n * 2.3, n * 2.3);
  }} />
);
