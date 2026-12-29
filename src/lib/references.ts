import { priority } from '@/features/capture/session';
import type { Placement } from './crop';
import { toImage, readImage, quarterTurn } from './image';
import { useStudio } from './studio';

/** A photo to reproduce. It is overlaid on the viewfinder, never on the photo taken, and does not leave the tab. */
export type Reference = { id: string; image: HTMLImageElement; url: string; placement: Placement };
type List = (Reference | null)[];

/** Files the images: the first in the requested place, the next in the empty places that follow. */
export function putAway<T>(list: readonly (T | null)[], incoming: readonly T[], n: number, start: number | null): (T | null)[] {
  const l = Array.from({ length: Math.max(n, list.length) }, (_, k) => list[k] ?? null), rest = [...incoming];
  if (start !== null && rest.length) l[start] = rest.shift()!;
  for (let k = 0; k < n && rest.length; k++) { const j = ((start ?? 0) + k) % n; if (!l[j]) l[j] = rest.shift()!; }
  return l;
}
let n = 0;
async function create(c: HTMLCanvasElement): Promise<Reference> {
  const { image, url } = await toImage(c);
  return { id: `m${n++}`, image, url, placement: { x: 0.5, y: image.height > image.width ? 0.3 : 0.5, zoom: 1 } };      // a portrait: faces are at the top
}
/** Returns the number of unreadable files. The viewfinder freezes while reading: encoding waits for an idle moment, and there was hardly any left on a slow device. */
export async function importModels(files: File[], places: number, start: number | null) {
  const loaded: Reference[] = []; let failed = 0;
  priority.photo = true;
  try { for (const f of files.slice(0, places)) { try { loaded.push(await create(await readImage(f, 1600))); } catch { failed++; } } } finally { priority.photo = false; }
  useStudio.setState((s) => ({ references: putAway(s.references, loaded, places, start) })); return failed;
}
const change = (f: (l: List) => List) => useStudio.setState((s) => ({ references: f(s.references) }));
export const placeReference = (id: string, placement: Placement) => change((l) => l.map((m) => (m?.id === id ? { ...m, placement } : m)));
export async function turnModel(m: Reference) { const x = await create(quarterTurn(m.image)); change((l) => l.map((y) => (y?.id === m.id ? { ...x, id: m.id } : y))); URL.revokeObjectURL(m.url); }
export function removeReferences(id?: string) { change((l) => l.map((m) => { if (!m || (id && m.id !== id)) return m; URL.revokeObjectURL(m.url); return null; })); }
