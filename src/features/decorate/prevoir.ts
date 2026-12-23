import { useEffect } from 'react';
import { enAvance, parPas } from '@/lib/avance';
import { useCadeau } from '@/lib/cadeau';
import { derniereVue, ouvrirScene, scene as enCours } from '@/lib/deco';
import { useEcran } from '@/lib/ecran';
import type { Photo } from '@/lib/film/film';
import type { FilmId } from '@/lib/film/presets';
import { fondAccueil, useFonds } from '@/lib/fonds';
import { garderTableau } from '@/lib/paintings/garder';
import { usePreferences } from '@/lib/preferences';
import { creerScene } from '@/lib/scene/creer';
import { bandesParPas, drawScene, etapesBandes, fondParPas } from '@/lib/scene/dessiner';
import { formatDe, type FormatId } from '@/lib/scene/formats';
import { preparer, ressources, sticker } from '@/lib/scene/ressources';
import type { Scene } from '@/lib/scene/schema';
import { couleurAuto } from '@/lib/scene/stickers';
import { useLegende } from '@/lib/scene/useLegende';
import { useStudio } from '@/lib/studio';
import { ajuster, densite, disposer } from './mesures';
import { prevoirCadres, prevoirOnglets } from './Vignettes';

type Depart = { photos: Photo[]; format: FormatId; film: FilmId; legende: string; mot: string };
let prevue: (Depart & { scene: Scene }) | null = null;
useStudio.subscribe((s) => { if (!s.photos.length) prevue = null; });
/** La composition de départ. La même tant que rien n'a changé : ce qui a été préparé pour elle sert à l'ouverture. */
export function composer(d: Depart): Scene {
  if (!prevue || (Object.keys(d) as (keyof Depart)[]).some((k) => prevue![k] !== d[k])) prevue = { ...d, scene: creerScene(d.photos, d.format, d.film, d.legende, d.mot) };
  return prevue.scene;
}

/** Tout ce que l'atelier montre en s'ouvrant, en petits travaux : le tableau, les stickers, les photos, les bandes, le velours, puis l'image entière et les vignettes. */
function* travaux(s: Scene, photos: Photo[], W: number, H: number, bas: number): Generator<() => unknown> {
  const { tableau, choisi } = usePreferences.getState(), r = ressources(photos), auto = couleurAuto(s.background), { place } = disposer(W, H, bas), a = ajuster(s, place.w, place.h), d = densite(a.W, a.H), e = (a.W * d) / a.tw;
  if (!fondAccueil(useFonds.getState())) yield () => garderTableau(choisi ? tableau : 'bg-1');
  for (const i of s.items) if (i.kind === 'sticker') yield () => sticker(i.ref, i.couleur ?? auto);
  yield () => preparer(s);
  yield* etapesBandes(s, r, e); yield* parPas(fondParPas(s));
  yield () => { if (derniereVue.scene === s) return; const c = document.createElement('canvas'); c.width = a.W * d; c.height = a.H * d; drawScene(c.getContext('2d')!, s, r, c.width / a.tw); if (!enCours()) { derniereVue.scene = s; derniereVue.toile = c; } };
  yield* prevoirCadres(s, photos);
}

/** Depuis la planche et la machine : prépare l'atelier pendant que la personne regarde ses photos. Rend de quoi l'ouvrir. */
export function usePrevoirAtelier(actif: boolean, delai = 0) {
  const { photos, format, film } = useStudio(), { legende } = useLegende(), mot = useCadeau((x) => x.cadeau?.message ?? ''), { w, h, bas } = useEcran(), complet = photos.length > 0 && photos.every(Boolean);
  useEffect(() => {
    if (!actif || !complet) return; const l = photos as Photo[], deja = enCours();
    return enAvance(travaux(deja && formatDe(deja.format) === format ? deja : composer({ photos: l, format, film, legende, mot }), l, w, h, bas), delai);
  }, [actif, delai, complet, photos, format, film, legende, mot, w, h, bas]);
  return () => { if (complet && !enCours()) ouvrirScene(composer({ photos: photos as Photo[], format, film, legende, mot })); };
}
/** Depuis l'atelier : les onglets pas encore ouverts, puis les photos à la taille du fichier. L'écran final n'a plus qu'à poser le décor autour. */
function* suite(s: Scene, photos: (Photo | null)[]): Generator<() => unknown> { if (photos[0]) yield* prevoirOnglets(photos[0]); yield* parPas(bandesParPas(s, ressources(photos))); }
export function usePrevoirExport(s: Scene | undefined, photos: (Photo | null)[]) {
  useEffect(() => { if (s && photos.every(Boolean)) return enAvance(suite(s, photos), 1200); }, [s, photos]);
}
