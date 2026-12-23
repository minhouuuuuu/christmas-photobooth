import type { Photo } from '../film/film';
import { tirer } from '../film/film';
import type { ReglageFilm } from '../film/presets';
import { respirer } from '../avance';
import { empilement, places, toile } from '../scene/disposition';
import { drawScene } from '../scene/dessiner';
import { emplacements, FORMES } from '../scene/formats';
import { preparer, ressources } from '../scene/ressources';
import type { Scene } from '../scene/schema';
import { clipDe } from './clips';

export const IPS = 30, LARGE = 1080;
const VIDE = '#1B1712', ECLAIR = 5, DEBUT = 14, ATTENTE = 8, FIN = 50;      // en images

type Moment = { faites: number; pose?: number; image?: number; eclair?: number };
/** Le film, image par image : la bande finie un instant, puis vide, puis une pose après l'autre, et la bande finie. */
export function derouleDe(clips: number[]): Moment[] {
  const n = clips.length, l: Moment[] = [...Array<Moment>(DEBUT).fill({ faites: n }), ...Array<Moment>(ATTENTE).fill({ faites: 0 })];
  clips.forEach((images, pose) => {
    for (let image = 0; image < images; image++) l.push({ faites: pose, pose, image });
    for (let k = images ? ECLAIR : 10; k--;) l.push({ faites: pose + 1, pose, eclair: images ? (k + 1) / ECLAIR : 0 });
  });
  return [...l, ...Array<Moment>(FIN).fill({ faites: n })];
}

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; return [c, x] as const; };
type Case = { photo: Photo | null; bande: number; x: number; y: number; w: number; h: number; tw: number; th: number };

/**
 * De quoi dessiner n'importe quelle image du film sans refaire la composition. Elle est dessinée deux fois, cases noires puis cases blanches :
 * la différence dit combien de photo passe à chaque pixel, et la version noire tout ce qui la recouvre. Papier, stickers et ombres tombent donc juste.
 */
function monter(s: Scene, photos: (Photo | null)[]) {
  const [tw] = toile(s), e = LARGE / tw, H = 2 * Math.round((toile(s)[1] * e) / 2), r = ressources(photos), parId = new Map(photos.map((p) => [p?.id, p]));
  const [noir, n] = canvas(LARGE, H), [masque, m] = canvas(LARGE, H), [sortie, c] = canvas(LARGE, H);
  drawScene(n, s, { ...r, aplat: '#000' }, e); drawScene(m, s, { ...r, aplat: '#fff' }, e); m.globalCompositeOperation = 'difference'; m.drawImage(noir, 0, 0);
  const l = places(s), f = FORMES[s.format], cases: Case[] = s.strips.flatMap((b, bande) => emplacements(s.format).map((p, k) => { const z = (l[bande].w * e) / f.w; return { photo: parId.get(b.photoIds[k]) ?? null, bande, ...p, tw: Math.round(p.w * z), th: Math.round(p.h * z) }; }));
  const tirages = new Map<number, HTMLCanvasElement>(), finie = (i: number) => { const q = cases[i]; if (!q.photo) return null; let t = tirages.get(i); if (!t) tirages.set(i, (t = tirer(q.photo, s.film, q.tw, q.th))); return t; };
  const enPlace = (bande: number, faire: () => void) => { const p = l[bande]; c.save(); c.scale(e, e); c.translate(p.x, p.y); c.rotate(p.a); c.scale(p.w / f.w, p.h / f.h); c.translate(-f.w / 2, -f.h / 2); faire(); c.restore(); };
  /** `vivante` : l'image du clip à montrer dans la case `pose`. */
  const dessiner = ({ faites, pose, eclair = 0 }: Moment, vivante: HTMLCanvasElement | null) => {
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, LARGE, H);
    for (const bande of empilement(s)) enPlace(bande, () => {
      cases.forEach((q, i) => {
        if (q.bande !== bande) return; const im = i < faites ? finie(i) : i === pose ? vivante : null;
        if (im) c.drawImage(im, q.x - 2, q.y - 2, q.w + 4, q.h + 4); else { c.fillStyle = VIDE; c.fillRect(q.x - 2, q.y - 2, q.w + 4, q.h + 4); }
        if (i === pose && eclair) { c.fillStyle = `rgb(255 250 240 / ${eclair * 0.9})`; c.fillRect(q.x - 2, q.y - 2, q.w + 4, q.h + 4); }
      });
    });
    c.globalCompositeOperation = 'multiply'; c.drawImage(masque, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(noir, 0, 0);
  };
  return { sortie, H, cases, dessiner };
}

/** Une image du clip, recadrée et développée comme la photo : même film, même grain, la dernière se fond dans la vraie. */
async function developper(b: Blob, q: Case, film: ReglageFilm, petite: HTMLCanvasElement, cible: HTMLCanvasElement) {
  const im = await createImageBitmap(b); if (petite.width !== im.width || petite.height !== im.height) { petite.width = im.width; petite.height = im.height; }
  petite.getContext('2d')!.drawImage(im, 0, 0); im.close(); return tirer({ ...q.photo!, image: petite }, film, q.tw, q.th, cible);
}

/** Fabrique le film en mp4, dans le navigateur. `null` si on l'a abandonné en route. Échoue là où le navigateur ne sait pas encoder. */
export async function monterVideo(s: Scene, photos: (Photo | null)[], avancer: (p: number) => void, utile: () => boolean): Promise<Blob | null> {
  const { BufferTarget, CanvasSource, getFirstEncodableVideoCodec, Mp4OutputFormat, Output } = await import('mediabunny'); await preparer(s); if (!utile()) return null;
  const { sortie, H, cases, dessiner } = monter(s, photos), clips = cases.map((q) => clipDe(q.photo) ?? []), film = derouleDe(clips.map((l) => l.length)), bitrate = 7e6;
  const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width: LARGE, height: H, bitrate }); if (!codec) throw new Error('aucun encodeur vidéo');
  const cible = new BufferTarget(), o = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: cible }), source = new CanvasSource(sortie, { codec, bitrate, keyFrameInterval: 2 });
  o.addVideoTrack(source, { frameRate: IPS }); await o.start();
  const petite = document.createElement('canvas'), vivante = document.createElement('canvas'); let avant: Moment | null = null, t0 = performance.now();
  for (const [k, x] of film.entries()) {
    if (x !== avant) { const im = x.image === undefined ? null : await developper(clips[x.pose!][x.image], cases[x.pose!], s.film, petite, vivante); dessiner(x, im); avant = x; }
    await source.add(k / IPS, 1 / IPS);
    if (performance.now() - t0 > 24) { avancer(k / film.length); await respirer(); t0 = performance.now(); }      // la page continue de répondre
    if (!utile()) { await o.cancel(); return null; }
  }
  await o.finalize(); avancer(1); return new Blob([cible.buffer!], { type: 'video/mp4' });
}
/** Le navigateur sait-il encoder ? Sans réponse sûre avant d'essayer, on regarde s'il a l'outil. */
export const saitMonter = () => typeof VideoEncoder !== 'undefined';
