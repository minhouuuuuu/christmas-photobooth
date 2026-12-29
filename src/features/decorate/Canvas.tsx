'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { changePose, lastView, remove, useDeco } from '@/lib/deco';
import { afterTakeoff } from '@/lib/stages';
import { runSteps } from '@/lib/ahead';
import { detach, drawBack, drawScene, stripSteps, backgroundInSteps, backgroundReady, order, ratioItem, type Element, type Piece } from '@/lib/scene/draw';
import { SHAPES, directionOf, possibleDirections, turn } from '@/lib/scene/formats';
import { snap, gesture, placeHandle, handle, touch, type Point } from '@/lib/scene/gestures';
import { useCaption } from '@/lib/scene/useCaption';
import { missing, resources, type Resources } from '@/lib/scene/resources';
import type { Scene } from '@/lib/scene/schema';
import { useStudio } from '@/lib/studio';
import { fit, density as dpr } from './measures';

/** What changes the whole image at once: the old one fades into the new one. A slider or a keystroke is followed live. */
const look = (s: Scene, backSide: number | null) => [s.format, s.layout, s.canvas, s.background.kind, s.background.id, s.seed, backSide, ...s.strips.map((b) => b.frame)].join();
function crossfade(c: HTMLCanvasElement, v: HTMLCanvasElement) {
  const o = v.getAnimations().length ? Number(getComputedStyle(v).opacity) : 0; if (o > 0.02) { const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = o; g.drawImage(v, 0, 0); g.globalAlpha = 1; }      // a crossfade in progress: start again from what is on screen
  v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); for (const a of v.getAnimations()) a.cancel(); v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.3, 0, .3, 1)' });
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const equal = <T extends object>(a: T, b: T, except: string[]) => (Object.keys({ ...a, ...b }) as (keyof T)[]).every((c) => a[c] === b[c] || except.includes(c as string));
/** Two identical scenes, apart from the item `id`: what surrounds it does not need redrawing. */
function sameDecor(a: Scene, b: Scene, id: string) {
  const k = id.startsWith('strip-') ? Number(id.slice(6)) : -1; if (a === b) return true;
  return equal(a, b, ['strips', 'items', 'front']) && a.strips.length === b.strips.length && a.strips.every((x, i) => equal(x, b.strips[i], i === k ? ['pose'] : [])) && a.items.length === b.items.length && a.items.every((x, i) => x === b.items[i] || (x.id === id && b.items[i].id === id && x.behindStrip === b.items[i].behindStrip));
}
/** All it takes to move an item without redrawing anything: what is behind, the item and its shadow, what is in front. */
type Layers = { base: Scene; r: Resources; size: string; item: Element; before: HTMLCanvasElement; piece: Piece; after: HTMLCanvasElement };
const FLIGHT = 340, slowDown = (t: number) => 1 - (1 - t) ** 4;

/** The composition, drawn by drawScene. The only DOM element laid on it is the selection handle. */
export function Canvas({ scene: s, w, h, warm }: { scene: Scene; w: number; h: number; warm: boolean }) {
  const t = useTranslations(), photos = useStudio((x) => x.photos), { selection, backSide } = useDeco();
  const cv = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLCanvasElement>(null), shown = useRef(''), seenFilm = useRef(''), frame = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), corner = useRef(0), r = useMemo(() => resources(photos), [photos]);
  const { stamp } = useCaption();
  const { tw, W, H } = fit(s, w, h);
  // during a gesture nothing is redrawn: the graphics card moves the item's image between what is behind it and what is in front.
  const grab = useRef<{ item: Element; current: Element; fingers: Map<number, Point>; initial: { item: Element; pointers: Point[] }; frame: DOMRect; handle: Point | null; moved: boolean } | null>(null), image = useRef(0);
  const stack = useRef<HTMLDivElement>(null), layers = useRef<Layers | null>(null), lifted = useRef(false), rolling = useRef<{ current: Element; end: number } | null>(null);
  const flight = useRef<Element | null>(null), view = useRef(s);      // the item sliding to its new place, the scene on screen

  /** Returns what is left to refine: the photos shown at a nearby size, or on the film being left, while waiting for the right one. */
  const draw = useCallback((x: Scene = s) => {
    const c = cv.current, todo: (() => void)[] = []; if (!c) return todo; const d = dpr(W, H), g = c.getContext('2d')!, a = look(x, backSide);
    if (shown.current && (shown.current !== a || seenFilm.current !== x.film.id) && c.width === W * d && c.height === H * d && !reducedMotion()) crossfade(c, veil.current!);
    shown.current = a;
    if (c.width !== W * d || c.height !== H * d) { c.width = W * d; c.height = H * d; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    if (backSide !== null && x.strips[backSide]) {
      const f = SHAPES[x.format], e = Math.min((c.height * 0.96) / f.h, (c.width * 0.96) / f.w), v = drawBack(x.strips[backSide], x.format, stamp, e);
      g.save(); g.shadowColor = 'rgba(38,40,29,.45)'; g.shadowBlur = 9 * d; g.shadowOffsetY = 4 * d; g.drawImage(v, (c.width - v.width) / 2, (c.height - v.height) / 2); g.restore();
    } else { drawScene(g, x, { ...r, todo }, c.width / tw); lastView.scene = x; lastView.canvas = c; }
    if (lifted.current) { lifted.current = false; stack.current!.replaceChildren(); }      // the finished image is there: the gesture's layers fade out
    if (!todo.length) seenFilm.current = x.film.id; c.style.opacity = '1'; return todo;
  }, [s, r, W, H, tw, backSide, stamp]);

  const chosen = backSide === null ? order(s).find((i) => i.id === selection) : undefined;
  const setFrame = useCallback((i: Element, running = false) => {
    const b = frame.current; if (!b) return; const ratio = ratioItem(i), lw = i.scale * W, lh = lw * ratio, m = placeHandle(i, ratio, W, H, running ? corner.current : undefined); corner.current = m.corner;
    if (button.current) button.current.style.translate = `calc(-50% + ${m.x}px) calc(-50% + ${m.y}px)`;
    Object.assign(b.style, { width: `${lw + 10}px`, height: `${lh + 10}px`, transform: `translate(${i.x * W - lw / 2 - 5}px, ${i.y * H - lh / 2 - 5}px) rotate(${i.rotation}rad)` });
  }, [W, H]);

  // ---------- layers of a gesture ----------
  /** Prepares the layers of an item. As long as the rest of the scene does not change, they serve from one gesture to the next. */
  const prepare = useCallback((item: Element): Layers => {
    const base = item.kind === 'strip' ? { ...s, front: Number(item.id.slice(6)) } : s, d = dpr(W, H), size = `${W}x${H}@${d}`, l = layers.current;      // a grabbed strip goes in front of the other from the start
    const decor = l && l.item.id === item.id && l.size === size && l.r === r && sameDecor(l.base, base, item.id) ? l : null; if (decor && decor.item === item) return decor;
    const layerOf = (what: 'before' | 'after') => {
      if (decor) return decor[what]; const c = l?.[what] ?? document.createElement('canvas'), g = c.getContext('2d')!; c.width = W * d; c.height = H * d;      // the two large canvases are reused: a phone does not accept many
      drawScene(g, base, r, c.width / tw, { [what]: item.id }); return c;
    };
    return (layers.current = { base, r, size, item, before: layerOf('before'), piece: detach(base, item, r, (W * d) / tw), after: layerOf('after') });
  }, [s, r, W, H, tw]);
  /** Places the detached item: one transform, no drawing. */
  const position = useCallback((q: Element) => {
    const l = layers.current!, d = dpr(W, H), k = q.scale / l.item.scale, { image: im, shadow: o, shift } = l.piece, tr = (c: HTMLCanvasElement, x: number, y: number) => { c.style.transform = `translate(${q.x * W + x / d - c.width / d / 2}px, ${q.y * H + y / d - c.height / d / 2}px) rotate(${q.rotation}rad) scale(${k})`; };
    tr(im, 0, 0); if (o) tr(o, shift[0], shift[1]);
  }, [W, H]);
  const lift = useCallback((l: Layers) => {
    const c = cv.current!, g = c.getContext('2d')!, d = dpr(W, H), { image: im, shadow: o } = l.piece;
    for (const x of [im, o, l.after]) if (x) Object.assign(x.style, { position: 'absolute', left: '0', top: '0', width: `${x.width / d}px`, height: `${x.height / d}px`, willChange: x === l.after ? '' : 'transform' });
    position(l.item); stack.current!.replaceChildren(...(o ? [o] : []), im, l.after); lifted.current = true;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(l.before, 0, 0);
  }, [position, W, H]);
  // back from the final screen: the composition is already there during the transition
  useLayoutEffect(() => {
    const c = cv.current!, { scene: x, canvas: v } = lastView; if (x !== s || !v || v === c) return;
    c.width = v.width; c.height = v.height; c.getContext('2d')!.drawImage(v, 0, 0); c.style.opacity = '1';
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  useEffect(() => {
    let alive = true, undo = () => {}, timer = 0;
    const later = (f: () => void) => { undo = afterTakeoff(() => { if (!alive) return; if (grab.current || rolling.current) timer = window.setTimeout(() => later(f), 200); else f(); }); };
    // first the whole image, then one photo per browser frame, then the sharp image
    const show = () => { const l = draw(), next = () => { l.shift()?.(); if (l.length) later(next); else draw(); }; if (l.length) later(next); };
    // a velvet to compute: the previous image stays, and the page responds, while it is being woven
    const all = () => { if (!backgroundReady(s)) { void runSteps(backgroundInSteps(s), () => alive).then(() => { if (alive) later(all); }); return; } const waiting = missing(s); show(); if (waiting.length) void Promise.all(waiting).then(() => { layers.current = null; if (alive) later(show); }); };
    // a strip changed place without being held (button, keyboard, undo): it slides there, then the image is redrawn
    const before = view.current, id = useDeco.getState().selection; view.current = s;
    if (before !== s && id?.startsWith('strip-') && s.canvas !== 'alone' && (flight.current || !lifted.current) && !reducedMotion() && sameDecor(before, s, id)) {
      const from = flight.current ?? order(before).find((i) => i.id === id)!, a = order(s).find((i) => i.id === id)!, fullTurn = 2 * Math.PI, dr = a.rotation - from.rotation, angle = dr - Math.round(dr / fullTurn) * fullTurn;
      const step = (t0: number) => { const t = Math.min(1, (performance.now() - t0) / FLIGHT), k = slowDown(t), q = { ...a, x: from.x + (a.x - from.x) * k, y: from.y + (a.y - from.y) * k, scale: from.scale + (a.scale - from.scale) * k, rotation: a.rotation - angle * (1 - k) }; flight.current = t < 1 ? q : null; position(q); setFrame(q, t < 1); if (t < 1) image.current = requestAnimationFrame(() => step(t0)); else later(all); };
      lift(prepare(a)); step(performance.now());
    } else { flight.current = null; later(all); }
    return () => { alive = false; undo(); clearTimeout(timer); cancelAnimationFrame(image.current); };
  }, [draw, s, prepare, lift, position, setFrame]);
  // nothing moves: the other directions are prepared bit by bit, the button will respond at once
  useEffect(() => {
    if (!warm || backSide !== null) return; let timer = 0, l: (() => void)[] | null = null;
    const next = () => {
      l ??= possibleDirections(s.format).filter((x) => x !== directionOf(s.format)).flatMap((x) => { const y: Scene = { ...s, format: turn(s.format, x), front: undefined, strips: s.strips.map((b) => ({ ...b, pose: undefined })) }, a = fit(y, w, h); return stripSteps(y, r, (a.W * dpr(a.W, a.H)) / a.tw); });
      if (!grab.current) l.shift()?.(); if (l.length) timer = window.setTimeout(next, 40);
    };
    timer = window.setTimeout(next, 700); return () => clearTimeout(timer);
  }, [warm, backSide, s, r, w, h]);

  useEffect(() => { if (chosen && !flight.current) setFrame(chosen); }, [chosen, setFrame]);
  // an item is chosen: its layers are prepared while nothing moves
  useEffect(() => { if (!chosen) return; let id = 0; const f = () => { if (grab.current || rolling.current || lifted.current) id = window.setTimeout(f, 160); else prepare(chosen); }; id = window.setTimeout(f, 160); return () => clearTimeout(id); }, [chosen, prepare]);

  // ---------- gestures ----------
  const point = (e: { clientX: number; clientY: number }, b = grab.current?.frame ?? cv.current!.getBoundingClientRect()): Point => [e.clientX - b.left, e.clientY - b.top];
  function startGrab(item: Element, e: React.PointerEvent, byHandle: boolean) {
    const frame = cv.current!.getBoundingClientRect(), p = point(e, frame); cancelAnimationFrame(image.current); flight.current = null; prepare(item);
    grab.current = { item, current: item, fingers: new Map([[e.pointerId, p]]), initial: { item, pointers: [p] }, frame, handle: byHandle ? p : null, moved: false };
  }
  function onDown(e: React.PointerEvent<HTMLElement>, byHandle = false) {
    if (backSide !== null) return; finishWheel(); const p = point(e), g = grab.current; e.currentTarget.setPointerCapture(e.pointerId);
    if (g) { g.fingers.set(e.pointerId, p); g.initial = { item: g.current, pointers: [...g.fingers.values()].slice(0, 2) }; return; }        // one more finger: a fresh start, otherwise the item jumps
    if (byHandle && chosen) { startGrab(chosen, e, true); return; }
    const l = order(s), n = touch(l, l.map(ratioItem), p[0], p[1], W, H); useDeco.setState({ selection: n < 0 ? null : l[n].id }); if (n >= 0) startGrab(l[n], e, false);
  }
  function move(e: React.PointerEvent) {
    const g = grab.current; if (!g || !g.fingers.has(e.pointerId)) return; const p = point(e); g.fingers.set(e.pointerId, p);
    if (!g.moved) { if (Math.hypot(p[0] - g.initial.pointers[0][0], p[1] - g.initial.pointers[0][1]) < 3 && g.fingers.size < 2) return; g.moved = true; lift(prepare(g.item)); }
    if (g.handle) g.current = handle(g.item, g.handle, p, W, H);
    else { const previous = g.current, a = snap(gesture(g.initial, [...g.fingers.values()].slice(0, 2), W, H), W, H); g.current = a.item; if ((a.x && previous.x !== 0.5) || (a.y && previous.y !== 0.5)) navigator.vibrate?.(6); }
    cancelAnimationFrame(image.current); image.current = requestAnimationFrame(() => { position(g.current); setFrame(g.current, true); });
  }
  function top(e: React.PointerEvent) {
    const g = grab.current; if (!g || !g.fingers.delete(e.pointerId)) return;
    if (g.fingers.size) { g.initial = { item: g.current, pointers: [...g.fingers.values()] }; return; }
    cancelAnimationFrame(image.current); grab.current = null; if (g.moved) { position(g.current); changePose(g.item.id, () => g.current); }            // one gesture, one undo step
  }
  /** The wheel enlarges like a gesture: the image is redrawn, and the step counted, only once the hand is off. */
  const finishWheel = useCallback(() => { const g = rolling.current; if (!g) return; clearTimeout(g.end); rolling.current = null; changePose(g.current.id, () => g.current); }, []);
  // the wheel must block scrolling: a non-passive listener
  useEffect(() => {
    const c = cv.current!; if (!chosen) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); if (grab.current) return; if (!rolling.current) { cancelAnimationFrame(image.current); flight.current = null; lift(prepare(chosen)); rolling.current = { current: chosen, end: 0 }; }
      const g = rolling.current; g.current = { ...g.current, scale: Math.min(1.4, Math.max(0.04, g.current.scale * Math.exp(-e.deltaY * 0.0015))) }; clearTimeout(g.end); g.end = window.setTimeout(finishWheel, 160); position(g.current); setFrame(g.current, true);
    };
    c.addEventListener('wheel', wheel, { passive: false }); return () => { c.removeEventListener('wheel', wheel); finishWheel(); };
  }, [chosen, prepare, lift, position, setFrame, finishWheel]);
  function keyboard(e: React.KeyboardEvent) {
    if (e.key === 'Tab' || backSide !== null) return;
    const l = order(s);
    if (e.key === 'Enter' && l.length) { e.preventDefault(); const n = l.findIndex((i) => i.id === selection); useDeco.setState({ selection: l[(n + 1) % l.length].id }); return; }
    if (!chosen) return; const step = e.shiftKey ? 0.04 : 0.01, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d) { e.preventDefault(); changePose(chosen.id, (i) => ({ ...i, x: Math.min(1.1, Math.max(-0.1, i.x + d[0])), y: Math.min(1.1, Math.max(-0.1, i.y + d[1])) }), `arrow-${chosen.id}`); }
    else if (e.key === '[' || e.key === ']') changePose(chosen.id, (i) => ({ ...i, rotation: i.rotation + (e.key === ']' ? 0.0873 : -0.0873) }), `turn-${chosen.id}`);
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (chosen.kind !== 'strip') remove(chosen.id); }
    else if (e.key === 'Escape') useDeco.setState({ selection: null });
  }
  return (
    <div className="pointer-events-auto relative" style={{ width: W, height: H }} onKeyDown={keyboard}>
      <canvas ref={cv} tabIndex={0} role="img" aria-label={t('composition')} data-composition data-focus className={`block touch-none opacity-0 transition-opacity duration-200 ${s.canvas === 'alone' || backSide !== null ? '' : 'shadow-[0_2px_4px_rgb(38_40_29/.35),-8px_18px_38px_rgb(38_40_29/.4)]'}`} style={{ width: W, height: H }} onPointerDown={(e) => onDown(e)} onPointerMove={move} onPointerUp={top} onPointerCancel={top} />
      <canvas ref={veil} aria-hidden className="pointer-events-none absolute inset-0 opacity-0" style={{ width: W, height: H }} />
      <div ref={stack} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" />
      {chosen && (
        <div ref={frame} className="pointer-events-none absolute left-0 top-0 border border-paper outline outline-1 outline-seine">
          <button ref={button} type="button" aria-label={t('handle')} className="pointer-events-auto absolute left-1/2 top-1/2 grid size-11 touch-none place-items-center" onPointerDown={(e) => onDown(e, true)} onPointerMove={move} onPointerUp={top} onPointerCancel={top}><i className="block size-4 rounded-full border-2 border-paper bg-seine shadow" /></button>
        </div>
      )}
    </div>
  );
}
