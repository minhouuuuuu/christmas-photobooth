import { create } from 'zustand';
import { CENTRE, type Placement } from './cadrage';
import { enImage, lireImage, quartDeTour } from './image';
import { images } from './scene/images';

// Les images de fond de la personne. Elles vivent dans l'onglet : ni envoyées, ni enregistrées.
export type FondPerso = { id: string; url: string };
export const FONDS_MAX = 6;
/** `accueil` : celle qui remplace le tableau derrière la cabine, s'il y en a une. */
export const useFonds = create<{ liste: FondPerso[]; accueil: string | null; placement: Placement }>(() => ({ liste: [], accueil: null, placement: CENTRE }));
export const fondAccueil = (s: { liste: FondPerso[]; accueil: string | null }) => s.liste.find((f) => f.id === s.accueil) ?? null;
export const cleFond = (id: string) => `f:${id}`;

let n = 0;
/** Lit l'image, la garde en JPEG et la rend utilisable par la composition. Lève une erreur si le fichier est illisible. */
export const importerFond = async (f: File) => ranger(await lireImage(f, 2700));
async function ranger(c: HTMLCanvasElement, remplace?: string): Promise<FondPerso> {
  const { image, url } = await enImage(c), p = { id: `u${Date.now().toString(36)}${(n++).toString(36)}`, url };
  images.set(cleFond(p.id), image); useFonds.setState((s) => ({ liste: remplace ? s.liste.map((x) => (x.id === remplace ? p : x)) : [p, ...s.liste].slice(0, FONDS_MAX) }));
  return p;
}
/** Un quart de tour. C'est une nouvelle image : l'ancienne reste disponible pour « annuler ». */
export const tournerFond = (f: FondPerso) => ranger(quartDeTour(images.get(cleFond(f.id)) as HTMLImageElement), f.id);
export const retirerFond = (id: string) => useFonds.setState((s) => ({ liste: s.liste.filter((x) => x.id !== id), accueil: s.accueil === id ? null : s.accueil }));
