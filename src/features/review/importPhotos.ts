import { readImage } from '@/lib/image';
import { newPhoto, useStudio, empty } from '@/lib/studio';
import type { Photo } from '@/lib/film/film';
import { formatFor, count } from '@/lib/scene/formats';

const readPhoto = async (f: File): Promise<Photo> => newPhoto(await readImage(f, 1920));

/** Puts the files on the board. `complete`: an interrupted session keeps its photos. Otherwise we start from scratch, and the format adapts to the number. */
export async function importPhotos(files: File[], complete: boolean): Promise<{ loaded: number; failed: number; kept: number }> {
  const loaded: Photo[] = []; let failed = 0;
  for (const f of files.slice(0, 24)) { try { loaded.push(await readPhoto(f)); } catch { failed++; } }      // one at a time: phones are short of memory
  if (!loaded.length) return { loaded: 0, failed, kept: 0 };
  const s = useStudio.getState(), resuming = complete && s.photos.some(Boolean) && s.photos.some((p) => !p);
  const format = resuming ? s.format : formatFor(loaded.length), n = count(format);
  let k = 0; const base = resuming ? s.photos : Array.from({ length: n }, () => null);
  // fewer photos than slots: they are repeated, each copy keeps its own seed
  const photos = base.map((p) => p ?? (k < loaded.length ? loaded[k++] : { ...loaded[k++ % loaded.length], id: `${loaded[(k - 1) % loaded.length].id}-${k}` }));
  if (!resuming) empty(); s.update({ photos, format, targets: null, auto: false });
  return { loaded: loaded.length, failed, kept: Math.min(k, loaded.length) };
}
