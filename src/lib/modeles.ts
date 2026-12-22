import { priorite } from '@/features/capture/seance';
import type { Placement } from './cadrage';
import { enImage, lireImage, quartDeTour } from './image';
import { useStudio } from './studio';

/** Une photo à reproduire. Elle se superpose au viseur, jamais à la photo prise, et ne quitte pas l'onglet. */
export type Modele = { id: string; image: HTMLImageElement; url: string; placement: Placement };
type Liste = (Modele | null)[];

/** Range les images : la première à la place demandée, les suivantes dans les places vides qui viennent après. */
export function ranger<T>(liste: readonly (T | null)[], nouveaux: readonly T[], n: number, depuis: number | null): (T | null)[] {
  const l = Array.from({ length: Math.max(n, liste.length) }, (_, k) => liste[k] ?? null), reste = [...nouveaux];
  if (depuis !== null && reste.length) l[depuis] = reste.shift()!;
  for (let k = 0; k < n && reste.length; k++) { const j = ((depuis ?? 0) + k) % n; if (!l[j]) l[j] = reste.shift()!; }
  return l;
}
let n = 0;
async function creer(c: HTMLCanvasElement): Promise<Modele> {
  const { image, url } = await enImage(c);
  return { id: `m${n++}`, image, url, placement: { x: 0.5, y: image.height > image.width ? 0.3 : 0.5, zoom: 1 } };      // un portrait : les visages sont dans le haut
}
/** Rend le nombre de fichiers illisibles. Le viseur se fige pendant la lecture : l'encodage attend un temps mort, et il n'en laissait presque pas sur un appareil lent. */
export async function importerModeles(fichiers: File[], places: number, depuis: number | null) {
  const lus: Modele[] = []; let ratees = 0;
  priorite.photo = true;
  try { for (const f of fichiers.slice(0, places)) { try { lus.push(await creer(await lireImage(f, 1600))); } catch { ratees++; } } } finally { priorite.photo = false; }
  useStudio.setState((s) => ({ modeles: ranger(s.modeles, lus, places, depuis) })); return ratees;
}
const changer = (f: (l: Liste) => Liste) => useStudio.setState((s) => ({ modeles: f(s.modeles) }));
export const placerModele = (id: string, placement: Placement) => changer((l) => l.map((m) => (m?.id === id ? { ...m, placement } : m)));
export async function tournerModele(m: Modele) { const x = await creer(quartDeTour(m.image)); changer((l) => l.map((y) => (y?.id === m.id ? { ...x, id: m.id } : y))); URL.revokeObjectURL(m.url); }
export function retirerModeles(id?: string) { changer((l) => l.map((m) => { if (!m || (id && m.id !== id)) return m; URL.revokeObjectURL(m.url); return null; })); }
