'use client';
import { useEffect, useRef } from 'react';
import { tirer, type Photo } from '@/lib/film/film';
import { reglage, type FilmId } from '@/lib/film/presets';
import type { CadreId } from '@/lib/scene/cadres';
import { dessinerBande, drawScene } from '@/lib/scene/dessiner';
import { toile } from '@/lib/scene/disposition';
import { FORMATS } from '@/lib/scene/formats';
import { preparer, ressources, sticker } from '@/lib/scene/ressources';
import type { Scene } from '@/lib/scene/schema';
import { ratioSticker } from '@/lib/scene/stickers';

// Les vignettes se rendent une par une, entre deux images : le geste en cours reste fluide.
const file: (() => void)[] = []; let tourne = false;
function enFile(f: () => void) { file.push(f); if (tourne) return; tourne = true; const suivant = () => { file.shift()?.(); if (file.length) requestAnimationFrame(suivant); else tourne = false; }; requestAnimationFrame(suivant); }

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
    const e = w / FORMATS[s.format].w, cv = dessinerBande(b, s.format, s.film, ressources(photos), e, false); c.drawImage(cv, 0, h - cv.height);
  }} />
);
export const VignetteSticker = ({ id }: { id: string }) => (
  <Dessin w={72} h={72} cle={id} faire={async (c, w, h) => { await sticker(id); const im = ressources([]).images.get(`s:${id}`); if (!im) return; const r = ratioSticker(id), e = (r < 0.3 ? 2.6 * w : Math.min(w, h / r) * 0.9); c.drawImage(im, r < 0.3 ? 0 : (w - e) / 2, (h - e * r) / 2, e, e * r); }} />
);
/** La composition entière, avec un réglage changé. */
export const VignetteScene = ({ scene: s, photos, cle }: { scene: Scene; photos: (Photo | null)[]; cle: string }) => {
  const [tw, th] = toile(s), h = 84, w = Math.max(64, Math.round((h * tw) / th));
  return <Dessin w={w} h={h} cle={cle} faire={async (c, cw, ch) => { await preparer(s); const e = Math.min(cw / tw, ch / th); c.translate((cw - tw * e) / 2, (ch - th * e) / 2); drawScene(c, s, ressources(photos), e); }} />;
};
