import { lireImage } from '@/lib/image';
import { nouvellePhoto, useStudio, vider } from '@/lib/studio';
import type { Photo } from '@/lib/film/film';
import { formatPour, nombre } from '@/lib/scene/formats';

const lirePhoto = async (f: File): Promise<Photo> => nouvellePhoto(await lireImage(f, 1920));

/** Range les fichiers dans la planche. `completer` : une séance interrompue garde ses photos. Sinon on repart de zéro, et le format s'adapte au nombre. */
export async function importer(fichiers: File[], completer: boolean): Promise<{ lues: number; ratees: number; gardees: number }> {
  const lues: Photo[] = []; let ratees = 0;
  for (const f of fichiers.slice(0, 24)) { try { lues.push(await lirePhoto(f)); } catch { ratees++; } }      // une à la fois : la mémoire des téléphones est courte
  if (!lues.length) return { lues: 0, ratees, gardees: 0 };
  const s = useStudio.getState(), reprise = completer && s.photos.some(Boolean) && s.photos.some((p) => !p);
  const format = reprise ? s.format : formatPour(lues.length), n = nombre(format);
  let k = 0; const base = reprise ? s.photos : Array.from({ length: n }, () => null);
  // moins de photos que de cases : on les répète, chaque copie garde sa propre graine
  const photos = base.map((p) => p ?? (k < lues.length ? lues[k++] : { ...lues[k++ % lues.length], id: `${lues[(k - 1) % lues.length].id}-${k}` }));
  if (!reprise) vider(); s.regler({ photos, format, cibles: null, auto: false });
  return { lues: lues.length, ratees, gardees: Math.min(k, lues.length) };
}
