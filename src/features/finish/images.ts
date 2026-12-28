import { FICHIER } from '@/config';
import { create } from 'zustand';
import { auRepos, derouler } from '@/lib/avance';
import { enBlob } from '@/lib/encoder';
import type { Photo } from '@/lib/film/film';
import { mettreEnPage } from '@/lib/scene/creer';
import { dessinerVerso, exporterParPas } from '@/lib/scene/dessiner';
import { dateCourte } from '@/lib/scene/legende';
import { preparer, ressources } from '@/lib/scene/ressources';
import type { Scene } from '@/lib/scene/schema';
import { useStudio } from '@/lib/studio';

export const FORMATS_FIN = [['9:16', 'sizeStory'], ['4:5', 'sizePost'], ['1:1', 'sizeSquare']] as const;
type Photos = (Photo | null)[];
/** `image` garde le décodage en mémoire : l'afficher ne coûte plus rien. */
export type ImageFinie = { scene: Scene; photos: Photos; url: string; fichier: File; image: HTMLImageElement };
type Dos = { cle: string; fichiers: File[] };

// Les fichiers déjà faits, le plus récent en dernier : revenir à un format ne refait rien.
const GARDEES = 4, usePretes = create<{ l: ImageFinie[]; dos: Dos | null }>(() => ({ l: [], dos: null }));
const jeter = (l: ImageFinie[]) => { for (const i of l) setTimeout(() => URL.revokeObjectURL(i.url), 1000); };
useStudio.subscribe((s) => { const { l } = usePretes.getState(); if (s.photos.length || !l.length) return; jeter(l); usePretes.setState({ l: [], dos: null }); fratrie = {}; });
const chercher = (s: Scene | undefined, photos: Photos) => usePretes.getState().l.find((i) => i.scene === s && i.photos === photos);
export const useImage = (s: Scene | undefined, photos: Photos) => usePretes((x) => x.l.find((i) => i.scene === s && i.photos === photos));

// ---------- la même composition dans les trois formats ----------
let fratrie: Record<string, Scene> = {};
/** La même composition dans un autre format, ou avec l'autre signature. Toujours la même scène pour le même choix : ce qui est prêt sert, et un placement fait à la main se retrouve. */
export function soeur(s: Scene, canvas: Scene['canvas'], signature = s.signature): Scene {
  const cle = (c: Scene['canvas'], x: boolean) => `${c}|${x}`; if (fratrie[cle(s.canvas, s.signature)] !== s) fratrie = { [cle(s.canvas, s.signature)]: s };
  const memeFormat = fratrie[cle(canvas, s.signature)] ?? (fratrie[cle(canvas, s.signature)] = canvas === s.canvas ? s : mettreEnPage(s, { canvas }));
  return (fratrie[cle(canvas, signature)] ??= { ...memeFormat, signature });
}

// ---------- les fichiers ----------
/** L'écran final est affiché : sans lui, un travail commencé s'arrête. */
export const ecran = { ouvert: false };
const enCours = new Map<Scene, Promise<void>>();
/** Dessine et encode une image, un petit pas à la fois. Demandée deux fois, elle n'est faite qu'une. */
export function fabriquer(s: Scene, photos: Photos): Promise<void> {
  if (chercher(s, photos)) return Promise.resolve();
  const p = enCours.get(s) ?? (async () => {
    await preparer(s); await auRepos(); const transparent = s.canvas === 'alone', c = await derouler(exporterParPas(s, ressources(photos)), () => ecran.ouvert); if (!c) return;
    const b = await enBlob(c, transparent ? 'image/png' : 'image/jpeg', 0.93), url = URL.createObjectURL(b), image = new Image(); image.src = url; await image.decode().catch(() => {});
    const l = [...usePretes.getState().l, { scene: s, photos, url, image, fichier: new File([b], `${FICHIER}-${dateCourte(new Date())}.${transparent ? 'png' : 'jpg'}`, { type: b.type }) }]; jeter(l.slice(0, -GARDEES)); usePretes.setState({ l: l.slice(-GARDEES) });
  })().finally(() => enCours.delete(s));
  enCours.set(s, p); return p;
}

const cleDos = (s: Scene, tampon: string) => JSON.stringify([s.format, tampon, s.strips.map((b) => b.back.message)]);
export const useDos = (s: Scene | undefined, tampon: string) => usePretes((x) => (s && x.dos?.cle === cleDos(s, tampon) ? x.dos.fichiers : null));
/** Le dos des bandes, un fichier par bande. Un mot écrit sur une seule : le dos vide de l'autre ne sert à rien. */
export async function fabriquerDos(s: Scene, tampon: string, suffixe: string) {
  const cle = cleDos(s, tampon); if (usePretes.getState().dos?.cle === cle) return; const ecrits = s.strips.some((b) => b.back.message), fichiers: File[] = [];
  await preparer(s); await auRepos();
  for (const [i, b] of s.strips.entries()) {
    if (ecrits && !b.back.message) continue; const v = await enBlob(dessinerVerso(b, s.format, tampon, 1), 'image/jpeg', 0.9); if (!ecran.ouvert) return;
    fichiers.push(new File([v], `${FICHIER}-${dateCourte(new Date())}-${suffixe}-${i + 1}.jpg`, { type: v.type }));
  }
  usePretes.setState({ dos: { cle, fichiers } });
}
