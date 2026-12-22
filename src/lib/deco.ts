import { create } from 'zustand';
import { annuler, debuter, pousser, retablir, type Historique } from './scene/historique';
import { nouvelId } from './scene/creer';
import type { Item, Scene } from './scene/schema';

type Deco = { h: Historique<Scene> | null; selection: string | null; verso: number | null };
export const useDeco = create<Deco>(() => ({ h: null, selection: null, verso: null }));
export const scene = () => useDeco.getState().h?.present ?? null;

export const ouvrirScene = (s: Scene) => useDeco.setState({ h: debuter(s), selection: null, verso: null });
export const fermerScene = () => useDeco.setState({ h: null, selection: null, verso: null });
/** Une modification vaut une étape d'annulation. `cle` regroupe une rafale (frappe, curseur) en une seule. */
let derniere: { cle: string; t: number } | null = null;
export function modifier(f: (s: Scene) => Scene, cle?: string) {
  const { h } = useDeco.getState(); if (!h) return; const x = f(h.present); if (x === h.present) return;
  const suite = cle && derniere?.cle === cle && performance.now() - derniere.t < 1500; derniere = cle ? { cle, t: performance.now() } : null;
  useDeco.setState({ h: suite ? { ...h, present: x, futur: [] } : pousser(h, x) });
}
const garde = (h: Historique<Scene>) => { const { selection } = useDeco.getState(); return { h, selection: h.present.items.some((i) => i.id === selection) ? selection : null }; };
export const defaire = () => { const { h } = useDeco.getState(); derniere = null; if (h) useDeco.setState(garde(annuler(h))); };
export const refaire = () => { const { h } = useDeco.getState(); derniere = null; if (h) useDeco.setState(garde(retablir(h))); };

export function ajouter(i: Item) { modifier((s) => (s.items.length >= 80 ? s : { ...s, items: [...s.items, i] })); useDeco.setState({ selection: i.id }); }
export const changerItem = (id: string, f: (i: Item) => Item, cle?: string) => modifier((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? f(i) : i)) }), cle);
export function supprimer(id: string) { modifier((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })); useDeco.setState({ selection: null }); }
export function dupliquer(id: string) { const i = scene()?.items.find((x) => x.id === id); if (i) ajouter({ ...i, id: nouvelId(), x: Math.min(1, i.x + 0.05), y: Math.min(1, i.y + 0.04) }); }
export function decaler(id: string, pas: 1 | -1) {
  modifier((s) => {
    const a = s.items.findIndex((i) => i.id === id), moi = s.items[a]; let b = a + pas;
    while (b >= 0 && b < s.items.length && s.items[b].behindStrip !== moi.behindStrip) b += pas;         // même côté de la bande
    if (a < 0 || b < 0 || b >= s.items.length) return s; const items = [...s.items]; [items[a], items[b]] = [items[b], items[a]]; return { ...s, items };
  });
}
