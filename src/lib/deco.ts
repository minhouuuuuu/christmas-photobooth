import { create } from 'zustand';
import { annuler, debuter, pousser, retablir, type Historique } from './scene/historique';
import { nouvelId } from './scene/creer';
import { places, toile } from './scene/disposition';
import type { Pose } from './scene/gestes';
import type { Item, Scene } from './scene/schema';

type Deco = { h: Historique<Scene> | null; selection: string | null; verso: number | null };
export const useDeco = create<Deco>(() => ({ h: null, selection: null, verso: null }));
export const scene = () => useDeco.getState().h?.present ?? null;

export const ouvrirScene = (s: Scene) => useDeco.setState({ h: debuter(s), selection: null, verso: null });
export const fermerScene = () => { derniereVue.scene = derniereVue.toile = null; useDeco.setState({ h: null, selection: null, verso: null }); };
/** Ce que l'atelier vient d'afficher : l'écran suivant le montre tout de suite, en attendant sa propre image. */
export const derniereVue: { scene: Scene | null; toile: HTMLCanvasElement | null } = { scene: null, toile: null };
/** Une modification vaut une étape d'annulation. `cle` regroupe une rafale (frappe, curseur) en une seule. */
let derniere: { cle: string; t: number } | null = null;
export function modifier(f: (s: Scene) => Scene, cle?: string) {
  const { h } = useDeco.getState(); if (!h) return; const x = f(h.present); if (x === h.present) return;
  const suite = cle && derniere?.cle === cle && performance.now() - derniere.t < 1500; derniere = cle ? { cle, t: performance.now() } : null;
  useDeco.setState({ h: suite ? { ...h, present: x, futur: [] } : pousser(h, x) });
}
const garde = (h: Historique<Scene>) => { const { selection } = useDeco.getState(); return { h, selection: selection?.startsWith('bande-') || h.present.items.some((i) => i.id === selection) ? selection : null }; };
export const defaire = () => { const { h } = useDeco.getState(); derniere = null; if (h) useDeco.setState(garde(annuler(h))); };
export const refaire = () => { const { h } = useDeco.getState(); derniere = null; if (h) useDeco.setState(garde(retablir(h))); };

export function ajouter(i: Item) { modifier((s) => (s.items.length >= 80 ? s : { ...s, items: [...s.items, i] })); useDeco.setState({ selection: i.id }); }
export const changerItem = (id: string, f: (i: Item) => Item, cle?: string) => modifier((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? f(i) : i)) }), cle);
/** Déplace, tourne ou agrandit un sticker, un texte ou une bande (`bande-0`, `bande-1`), qui passe alors devant l'autre. */
export function changerPose(id: string, f: (p: Pose) => Pose, cle?: string) {
  if (!id.startsWith('bande-')) { changerItem(id, (i) => { const { x, y, scale, rotation } = f(i); return { ...i, x, y, scale, rotation }; }, cle); return; }
  const k = Number(id.slice(6));
  modifier((s) => { const [W, H] = toile(s), p = places(s)[k]; if (!p) return s; const { x, y, scale, rotation } = f({ x: p.x / W, y: p.y / H, scale: p.w / W, rotation: p.a }); return { ...s, devant: k, strips: s.strips.map((b, i) => (i === k ? { ...b, pose: { x, y, scale, rotation } } : b)) }; }, cle);
}
/** Un quart de tour. Couchée, une bande haute dépasserait : elle rétrécit pour tenir dans l'image. */
export const quartDeTour = (id: string, sens: 1 | -1) => changerPose(id, (p) => {
  const s = scene()!, [W, H] = toile(s), q = places(s)[Number(id.slice(6))], ratio = q.h / q.w, a = p.rotation + (sens * Math.PI) / 2, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), w = p.scale * W;
  return { x: p.x, y: p.y, rotation: a, scale: p.scale * Math.min(1, (W * 0.94) / (w * (c + ratio * n)), (H * 0.94) / (w * (n + ratio * c))) };
});
/** La bande reprend sa place, en profondeur aussi. */
export const replacer = (id: string) => modifier((s) => ({ ...s, devant: `bande-${s.devant}` === id ? undefined : s.devant, strips: s.strips.map((b, i) => (`bande-${i}` === id ? { ...b, pose: undefined } : b)) }));
export function supprimer(id: string) { modifier((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })); useDeco.setState({ selection: null }); }
export function dupliquer(id: string) { const i = scene()?.items.find((x) => x.id === id); if (i) ajouter({ ...i, id: nouvelId(), x: Math.min(1, i.x + 0.05), y: Math.min(1, i.y + 0.04) }); }
export function decaler(id: string, pas: 1 | -1) {
  modifier((s) => {
    const a = s.items.findIndex((i) => i.id === id), moi = s.items[a]; let b = a + pas;
    while (b >= 0 && b < s.items.length && s.items[b].behindStrip !== moi.behindStrip) b += pas;         // même côté de la bande
    if (a < 0 || b < 0 || b >= s.items.length) return s; const items = [...s.items]; [items[a], items[b]] = [items[b], items[a]]; return { ...s, items };
  });
}
