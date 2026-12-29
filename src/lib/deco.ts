import { create } from 'zustand';
import { undo, begin, push, redoLast, type History } from './scene/history';
import { newId } from './scene/create';
import { places, canvasSize } from './scene/layout';
import type { Pose } from './scene/gestures';
import type { Item, Scene } from './scene/schema';

type Deco = { h: History<Scene> | null; selection: string | null; backSide: number | null };
export const useDeco = create<Deco>(() => ({ h: null, selection: null, backSide: null }));
export const scene = () => useDeco.getState().h?.present ?? null;

export const openScene = (s: Scene) => useDeco.setState({ h: begin(s), selection: null, backSide: null });
export const closeScene = () => { lastView.scene = lastView.canvas = null; useDeco.setState({ h: null, selection: null, backSide: null }); };
/** What the editor has just displayed: the next screen shows it at once, while waiting for its own image. */
export const lastView: { scene: Scene | null; canvas: HTMLCanvasElement | null } = { scene: null, canvas: null };
/** One change is worth one undo step. `key` groups a burst (typing, slider) into a single one. */
let last: { key: string; t: number } | null = null;
export function edit(f: (s: Scene) => Scene, key?: string) {
  const { h } = useDeco.getState(); if (!h) return; const x = f(h.present); if (x === h.present) return;
  const next = key && last?.key === key && performance.now() - last.t < 1500; last = key ? { key, t: performance.now() } : null;
  useDeco.setState({ h: next ? { ...h, present: x, future: [] } : push(h, x) });
}
const kept = (h: History<Scene>) => { const { selection } = useDeco.getState(); return { h, selection: selection?.startsWith('strip-') || h.present.items.some((i) => i.id === selection) ? selection : null }; };
export const undoLast = () => { const { h } = useDeco.getState(); last = null; if (h) useDeco.setState(kept(undo(h))); };
export const redo = () => { const { h } = useDeco.getState(); last = null; if (h) useDeco.setState(kept(redoLast(h))); };

export function add(i: Item) { edit((s) => (s.items.length >= 80 ? s : { ...s, items: [...s.items, i] })); useDeco.setState({ selection: i.id }); }
export const changeItem = (id: string, f: (i: Item) => Item, key?: string) => edit((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? f(i) : i)) }), key);
/** Moves, turns or enlarges a sticker, a text or a strip (`strip-0`, `strip-1`), which then goes in front of the other. */
export function changePose(id: string, f: (p: Pose) => Pose, key?: string) {
  if (!id.startsWith('strip-')) { changeItem(id, (i) => { const { x, y, scale, rotation } = f(i); return { ...i, x, y, scale, rotation }; }, key); return; }
  const k = Number(id.slice(6));
  edit((s) => { const [W, H] = canvasSize(s), p = places(s)[k]; if (!p) return s; const { x, y, scale, rotation } = f({ x: p.x / W, y: p.y / H, scale: p.w / W, rotation: p.a }); return { ...s, front: k, strips: s.strips.map((b, i) => (i === k ? { ...b, pose: { x, y, scale, rotation } } : b)) }; }, key);
}
/** A quarter turn. Lying down, a tall strip would stick out: it shrinks to fit in the image. */
export const quarterTurn = (id: string, direction: 1 | -1) => changePose(id, (p) => {
  const s = scene()!, [W, H] = canvasSize(s), q = places(s)[Number(id.slice(6))], ratio = q.h / q.w, a = p.rotation + (direction * Math.PI) / 2, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), w = p.scale * W;
  return { x: p.x, y: p.y, rotation: a, scale: p.scale * Math.min(1, (W * 0.94) / (w * (c + ratio * n)), (H * 0.94) / (w * (n + ratio * c))) };
});
/** The strip takes its place back, in depth as well. */
export const putBack = (id: string) => edit((s) => ({ ...s, front: `strip-${s.front}` === id ? undefined : s.front, strips: s.strips.map((b, i) => (`strip-${i}` === id ? { ...b, pose: undefined } : b)) }));
export function remove(id: string) { edit((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })); useDeco.setState({ selection: null }); }
export function duplicate(id: string) { const i = scene()?.items.find((x) => x.id === id); if (i) add({ ...i, id: newId(), x: Math.min(1, i.x + 0.05), y: Math.min(1, i.y + 0.04) }); }
export function restack(id: string, step: 1 | -1) {
  edit((s) => {
    const a = s.items.findIndex((i) => i.id === id), self = s.items[a]; let b = a + step;
    while (b >= 0 && b < s.items.length && s.items[b].behindStrip !== self.behindStrip) b += step;         // same side of the strip
    if (a < 0 || b < 0 || b >= s.items.length) return s; const items = [...s.items]; [items[a], items[b]] = [items[b], items[a]]; return { ...s, items };
  });
}
