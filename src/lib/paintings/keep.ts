import { source, srcset, type PaintingId } from './index';

const kept = new Map<PaintingId, HTMLImageElement>();
/** Loads and decodes a painting at screen size, and keeps it: the screen that shows it no longer waits. */
export function keepPainting(id: PaintingId): Promise<void> | undefined {
  if (kept.has(id)) return; const i = new Image(); kept.set(id, i); i.sizes = '100vw'; i.srcset = srcset(id, 'avif'); i.src = source(id, 1600, 'webp');
  return i.decode().catch(() => { kept.delete(id); });
}
