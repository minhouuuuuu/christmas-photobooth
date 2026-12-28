'use client';
// Tout ce que la saison propose, en grand. /dev/catalogue?quoi=cadres|ornements|prelude|stickers|motifs|matieres&seul=identifiant&large=pixels
import { useEffect, useRef, useState } from 'react';
import type { Photo } from '@/lib/film/film';
import { reglage } from '@/lib/film/presets';
import { CADRES_VUS, ORNEMENTS, ORNEMENTS_VUS } from '@/lib/scene/cadres';
import { changerStyle, creerScene } from '@/lib/scene/creer';
import { dessinerBande, exporter } from '@/lib/scene/dessiner';
import { FORMES, type FormeId } from '@/lib/scene/formats';
import { MATIERES, MATIERES_VUES } from '@/lib/scene/matieres';
import { cleSilhouette, dessinerMotif, MOTIFS, MOTIFS_VUS } from '@/lib/scene/motifs';
import { preparer, ressources } from '@/lib/scene/ressources';
import { silhouette, STICKERS_VUS } from '@/lib/scene/silhouettes';
import { ratioSticker } from '@/lib/scene/stickers';
import { toile } from '@/lib/skins/skins';
import { lampion } from '@/lib/skins/tet';

type Dessin = { nom: string; w: number; h: number; faire: (c: CanvasRenderingContext2D) => void | Promise<void> };
async function photosFactices(): Promise<Photo[]> {
  return Promise.all(Array.from({ length: 8 }, async (_, i) => {
    const im = new Image(); im.src = `/paintings/prelude/${['toque', 'eleonore', 'voile', 'bindo'][i % 4]}.webp`; await im.decode(); const [cv, c] = toile(1200, 900);
    c.fillStyle = ['#9DB3BE', '#E9DCC3', '#C9B9C4', '#B9C4AE'][i % 4]; c.fillRect(0, 0, 1200, 900); const h = 880, w = (h * im.width) / im.height; c.drawImage(im, 600 - w / 2 + (i > 3 ? 90 : -40), 20, w, h);
    return { id: `f${i}`, image: cv, cadrage: { x: 0.5, y: 0.5, zoom: 1 } };
  }));
}
function Case({ d }: { d: Dessin }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const cv = ref.current!, c = cv.getContext('2d')!; cv.width = d.w * 2; cv.height = d.h * 2; c.scale(2, 2); void Promise.resolve(d.faire(c)).then(() => { cv.dataset.pret = 'oui'; }); }, [d]);
  return <figure style={{ margin: 0 }}><canvas ref={ref} data-nom={d.nom} style={{ width: d.w, height: d.h, display: 'block' }} /><figcaption style={{ font: '12px system-ui', padding: '4px 0' }}>{d.nom}</figcaption></figure>;
}
export function Catalogue() {
  const [l, setL] = useState<Dessin[]>([]);
  useEffect(() => { void (async () => {
    const q = new URLSearchParams(location.search), quoi = q.get('quoi') ?? 'cadres', seul = q.get('seul'), large = +(q.get('large') ?? 0), garde = (id: string) => !seul || seul === id; let r: Dessin[] = [];
    if (quoi === 'cadres') {
      const photos = await photosFactices(), forme = (q.get('forme') ?? 'strip4') as FormeId, f = FORMES[forme], w = large || 230;
      r = CADRES_VUS.filter(garde).map((id) => ({ nom: id, w, h: (w * f.h) / f.w, faire: (c) => { const b = { photoIds: photos.map((p) => p.id), frame: id, caption: q.get('texte') ?? 'Còn 40 ngày nữa là tới Tết', back: { message: '' } }; c.drawImage(dessinerBande(b, forme, reglage(), ressources(photos), (2 * w) / f.w, false), 0, 0, w, (w * f.h) / f.w); } }));
    } else if (quoi === 'compositions') {
      // ce qu'on voit en arrivant à la décoration : quatre assortiments
      const photos = await photosFactices(), w = large || 330;
      r = [0, 1, 2, 3].flatMap((i) => (['strip4', 'pair4'] as const).map((f) => ({ nom: `${f} ${i}`, w, h: w * 1.25, faire: async (c: CanvasRenderingContext2D) => { let s = creerScene(photos, f, reglage().id, 'Còn 40 ngày nữa là tới Tết'); for (let k = 0; k < i; k++) s = changerStyle(s); await preparer(s); c.imageSmoothingQuality = 'high'; c.drawImage(exporter(s, ressources(photos)), 0, 0, w, w * 1.25); } })));
    } else if (quoi === 'ornements') r = ORNEMENTS_VUS.filter(garde).map((id) => { const o = ORNEMENTS[id], w = large || 480; return { nom: id, w, h: (w * o.h) / o.w, faire: (c) => { c.scale(w / o.w, w / o.w); o.dessiner(c); } }; });
    else if (quoi === 'prelude') r = [...(['nhanh-dao', 'nhanh-mai'] as const).map((id) => ({ nom: id, w: 480, h: 384, faire: (c: CanvasRenderingContext2D) => { c.scale(0.48, 0.48); ORNEMENTS[id].dessiner(c); } })), { nom: 'lampion', w: 360, h: 430, faire: (c) => { c.translate(180, 70); lampion(c, 88); } }];      // lu par scripts/prelude-tet.mjs
    else if (quoi === 'stickers') r = Object.values(STICKERS_VUS).flat().filter(garde).map((id) => { const w = large || 150; return { nom: id, w, h: w * ratioSticker(id), faire: (c) => silhouette(c, id, w, q.get('couleur') ? `#${q.get('couleur')}` : '#9A2F22') }; });
    else if (quoi === 'motifs') r = MOTIFS_VUS.filter(garde).map((id) => { const w = large || 260; return { nom: id, w, h: w * 1.25, faire: (c) => { const m = new Map<string, HTMLCanvasElement>(); for (const s of MOTIFS[id].semis ?? []) { const [cv, x] = toile(256, Math.round(256 * ratioSticker(s.ref))); silhouette(x, s.ref, 256, s.couleur); m.set(cleSilhouette(s.ref, s.couleur), cv); } dessinerMotif(c, id, m, w, w * 1.25); } }; });
    else r = MATIERES_VUES.filter(garde).map((id) => { const w = large || 260; return { nom: id, w, h: w * 1.25, faire: (c) => { const [cv, x] = toile(540, 675); MATIERES[id].dessiner(x, 540, 675); c.drawImage(cv, 0, 0, w, w * 1.25); } }; });
    setL(r);
  })(); }, []);
  return <main style={{ position: 'absolute', inset: 0, overflow: 'auto', background: '#EDEBE2', padding: 20, display: 'flex', flexWrap: 'wrap', gap: 20, alignContent: 'flex-start' }}>{l.map((d) => <Case key={d.nom} d={d} />)}</main>;
}
