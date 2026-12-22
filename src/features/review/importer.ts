import { nouvellePhoto, useStudio } from '@/lib/studio';
import type { Photo } from '@/lib/film/film';
import { formatPour, nombre } from '@/lib/scene/formats';

const MAX = 1920;
async function ouvrir(f: File): Promise<ImageBitmap> {
  try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch (e) {
    if (!/hei[cf]/i.test(f.type + f.name)) throw e;
    const { heicTo } = await import('heic-to/next');      // lourd, chargé seulement si le navigateur ne sait pas lire le HEIC
    return heicTo({ blob: f, type: 'bitmap' });
  }
}
async function lirePhoto(f: File): Promise<Photo> {
  const b = await ouvrir(f), e = Math.min(1, MAX / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
  const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
  return nouvellePhoto(c);
}

/** Range les fichiers dans la planche. Une séance interrompue est complétée, sinon le format s'adapte au nombre. */
export async function importer(fichiers: File[]): Promise<{ lues: number; ratees: number; gardees: number }> {
  const lues: Photo[] = []; let ratees = 0;
  for (const f of fichiers.slice(0, 24)) { try { lues.push(await lirePhoto(f)); } catch { ratees++; } }      // une à la fois : la mémoire des téléphones est courte
  if (!lues.length) return { lues: 0, ratees, gardees: 0 };
  const s = useStudio.getState(), reprise = s.photos.some(Boolean) && s.photos.some((p) => !p);
  const format = reprise ? s.format : formatPour(lues.length), n = nombre(format);
  let k = 0; const base = reprise ? s.photos : Array.from({ length: n }, () => null);
  // moins de photos que de cases : on les répète, chaque copie garde sa propre graine
  const photos = base.map((p) => p ?? (k < lues.length ? lues[k++] : { ...lues[k++ % lues.length], id: `${lues[(k - 1) % lues.length].id}-${k}` }));
  s.regler({ photos, format, cibles: null, auto: false });
  return { lues: lues.length, ratees, gardees: Math.min(k, lues.length) };
}
