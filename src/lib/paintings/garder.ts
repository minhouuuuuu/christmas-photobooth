import { source, srcset, type TableauId } from './index';

const gardes = new Map<TableauId, HTMLImageElement>();
/** Charge et décode un tableau à la taille de l'écran, et le garde : l'écran qui le montre n'attend plus. */
export function garderTableau(id: TableauId): Promise<void> | undefined {
  if (gardes.has(id)) return; const i = new Image(); gardes.set(id, i); i.sizes = '100vw'; i.srcset = srcset(id, 'avif'); i.src = source(id, 1600, 'webp');
  return i.decode().catch(() => { gardes.delete(id); });
}
