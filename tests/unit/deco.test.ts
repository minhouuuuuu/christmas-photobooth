import { describe, expect, it } from 'vitest';
import { stackOrder, captions, places, canvasSize, faces } from '@/lib/scene/layout';
import { spots, formatOf, FORMATS, SHAPE_IDS, SHAPES, count, directionOf, possibleDirections, turn, type FormatId, type ShapeId } from '@/lib/scene/formats';
import { box, inBox, gesture, placeHandle, handle, scatter, touch } from '@/lib/scene/gestures';
import { undo, begin, push, redoLast } from '@/lib/scene/history';
import { Scene } from '@/lib/scene/schema';
import { adorn, layOut } from '@/lib/scene/create';
import { changePose, undoLast, openScene, quarterTurn, putBack, scene as currentScene } from '@/lib/deco';
import { isSilhouette } from '@/lib/scene/silhouettes';
import { ratioSticker } from '@/lib/scene/stickers';
import { setting } from '@/lib/film/presets';

const scene = (shape: ShapeId, p: Partial<Scene> = {}): Scene => { const format = formatOf(shape); return ({
  v: 1, format: shape, canvas: '4:5', layout: FORMATS[format].strips === 2 ? 'sideBySide' : 'tilted', film: setting(), background: { kind: 'texture', id: 'velvet' },
  strips: Array.from({ length: FORMATS[format].strips }, (_, i) => ({ photoIds: Array.from({ length: FORMATS[format].perStrip }, (_, j) => `p${i}${j}`), frame: 'trang' as const, caption: '', back: { message: '' } })), items: [], signature: true, seed: 1, ...p,
}); };
const formats: FormatId[] = ['pair4', 'strip4', 'strip3', 'sheet6'], canvases = ['alone', '4:5', '9:16', '1:1'] as const;

describe('scene', () => {
  it('survives a JSON round trip', () => { const s = scene('pair4', { items: [{ id: 'a', kind: 'text', text: 'Thương', color: '#26281D', outline: true, x: 0.5, y: 0.5, scale: 0.3, rotation: 0.1, flip: false, behindStrip: false }] }); expect(Scene.parse(JSON.parse(JSON.stringify(s)))).toEqual(s); });
  it('opens an older composition, which carried a font', () => { const i = { id: 'a', kind: 'text', text: 'Thương', color: '#26281D', outline: true, x: 0.5, y: 0.5, scale: 0.3, rotation: 0.1, flip: false, behindStrip: false }; for (const font of ['pinyon', 'windsong', 'dancing', 'patrick', 'yeseva', 'standard', 'xanh']) expect(Scene.parse({ ...scene('pair4'), items: [{ ...i, police: font }] }).items).toEqual([i]); });
  it('refuses a damaged scene', () => { expect(Scene.safeParse({ ...scene('pair4'), layout: 'x' }).success).toBe(false); });
  it.each(SHAPE_IDS)('%s: export under 16 Mpx and strips inside the canvas', (f) => {
    for (const canvas of canvases) for (const layout of ['straight', 'tilted', 'sideBySide', 'crossed', 'fan'] as const) {
      const s = scene(f, { canvas, layout: canvas === 'alone' || f.includes('-') ? layout : scene(f).layout }), [W, H] = canvasSize(s); expect(W * H).toBeLessThanOrEqual(16_777_216); expect(count(formatOf(f))).toBe(s.strips.flatMap((b) => b.photoIds).length);
      for (const p of places(s)) { const c = Math.abs(Math.cos(p.a)), n = Math.abs(Math.sin(p.a)), l = (p.w * c + p.h * n) / 2, h = (p.w * n + p.h * c) / 2; expect(p.x - l).toBeGreaterThanOrEqual(0); expect(p.x + l).toBeLessThanOrEqual(W); expect(p.y - h).toBeGreaterThanOrEqual(0); expect(p.y + h).toBeLessThanOrEqual(H); }
    }
  });
});
describe.each(['tet', 'christmas'] as const)('adornments %s', (season) => {
  it('hides neither a face, nor the caption, nor the signature', () => {
    for (const f of SHAPE_IDS) for (const canvas of ['4:5', '9:16', '1:1'] as const) for (let seed = 1; seed < 24; seed++) {
      const s = adorn(scene(f, { canvas }), seed, season), [W, H] = canvasSize(s), signature = { x: 0.36, y: 0.955, w: 0.28, h: 0.045 };
      for (const p of s.items) if (p.kind === 'sticker' && p.ref !== 'day-den') {
        // behind a strip, an item can hide neither face nor caption; at Christmas it avoids them all the same
        const h = p.scale * ratioSticker(p.ref) * (W / H), z = p.behindStrip && season === 'tet' ? [signature] : [...faces(s), ...captions(s), signature]; expect(z.some((q) => p.x + p.scale / 2 > q.x && p.x - p.scale / 2 < q.x + q.w && p.y + h / 2 > q.y && p.y - h / 2 < q.y + q.h)).toBe(false);
      }
    }
  });
});
it('at Tết, only the ornament goes behind the strips; silhouettes stay whole and touch no strip', () => {
  for (const f of SHAPE_IDS) for (const canvas of ['4:5', '9:16', '1:1'] as const) for (let seed = 0; seed < 24; seed++) {
    const s = adorn(scene(f, { canvas }), seed, 'tet'), [W, H] = canvasSize(s);
    for (const p of s.items) if (p.kind === 'sticker') {
      expect(p.behindStrip).toBe(!isSilhouette(p.ref)); if (p.behindStrip) continue; const b = box(p, ratioSticker(p.ref), W / H); expect(Math.min(b.x, b.y, 1 - b.x - b.w, 1 - b.y - b.h)).toBeGreaterThan(0);
      for (let u = 0; u <= 1; u += 0.125) for (let v = 0; v <= 1; v += 0.125) for (const g of places(s)) expect(inBox(g, (b.x + b.w * u) * W, (b.y + b.h * v) * H)).toBe(false);
    }
  }
});
describe('gestures', () => {
  const it0 = { x: 0.5, y: 0.5, scale: 0.4, rotation: Math.PI / 2 };
  it('hits a rotated element by its true shape', () => { expect(touch([it0], [0.25], 500, 650, 1000, 1000)).toBe(0); expect(touch([it0], [0.25], 650, 500, 1000, 1000)).toBe(-1); });
  it('a tiny element keeps 44 px, the topmost wins', () => { const p = { x: 0.5, y: 0.5, scale: 0.01, rotation: 0 }; expect(touch([p, p], [1, 1], 520, 500, 1000, 1000)).toBe(1); expect(touch([p], [1], 525, 500, 1000, 1000)).toBe(-1); });
  it('pinching doubles the size and rotates without moving the middle', () => { const r = gesture({ item: { x: 0.5, y: 0.5, scale: 0.2, rotation: 0 }, pointers: [[450, 500], [550, 500]] }, [[500, 400], [500, 600]], 1000, 1000); expect(r.scale).toBeCloseTo(0.4); expect(r.rotation).toBeCloseTo(Math.PI / 2); expect(r.x).toBeCloseTo(0.5); expect(r.y).toBeCloseTo(0.5); });
  it('the handle sits on a visible corner, or else at the edge of the image', () => {
    const real = (i: typeof it0, ratio: number) => { const m = placeHandle(i, ratio, 1000, 1000), c = Math.cos(i.rotation), n = Math.sin(i.rotation); return [m.corner, i.x * 1000 + m.x * c - m.y * n, i.y * 1000 + m.x * n + m.y * c]; };
    expect(real({ x: 0.5, y: 0.5, scale: 0.2, rotation: 0 }, 1)).toEqual([0, 605, 605]);
    for (const x of [0, 0.02, 0.5, 0.98, 1]) for (const y of [0, 0.5, 1]) for (const scale of [0.05, 0.3, 1.4]) for (const rotation of [0, 0.7, 2, 4]) for (const v of real({ x, y, scale, rotation }, 3).slice(1)) { expect(v).toBeGreaterThanOrEqual(22 - 1e-6); expect(v).toBeLessThanOrEqual(978 + 1e-6); }
    expect(placeHandle({ x: 0.98, y: 0.98, scale: 0.1, rotation: 0 }, 1, 1000, 1000).corner).toBe(3); expect(placeHandle({ x: 0.98, y: 0.98, scale: 0.1, rotation: 0 }, 1, 1000, 1000, 0)).toEqual({ corner: 0, x: 55, y: 55 });      // a small sticker in the corner keeps its centre free
  });
  it('the handle stays under the finger', () => { const r = handle({ x: 0.5, y: 0.5, scale: 0.2, rotation: 0 }, [600, 600], [700, 700], 1000, 1000); expect(r.scale).toBeCloseTo(0.4); expect(r.rotation).toBeCloseTo(0); });
});
it('scattered stickers avoid faces', () => {
  for (const f of formats) for (let seed = 1; seed < 40; seed++) {
    const s = scene(f), z = faces(s), [W, H] = canvasSize(s), l = scatter(['a', 'b', 'c', 'd'], { a: 1, b: 1, c: 1, d: 1 }, { seed, count: 8, sizes: [0.18, 0.13, 0.09], bleed: 0.16, protectedZones: z, aspect: W / H });
    for (const p of l) { const h = p.scale * (W / H); expect(z.some((q) => p.x + p.scale / 2 > q.x && p.x - p.scale / 2 < q.x + q.w && p.y + h / 2 > q.y && p.y - h / 2 < q.y + q.h)).toBe(false); }
  }
});
it.each(['tet', 'christmas'] as const)('%s: stickers do not overlap, and enough of them remain', (season) => {
  let total = 0, compositions = 0;
  for (const f of formats) for (let seed = 0; seed < 40; seed++) {
    const s = adorn(scene(f), seed, season), [W, H] = canvasSize(s), l = s.items.filter((p) => p.kind === 'sticker' && isSilhouette(p.ref)); total += l.length; compositions++;
    for (const [i, p] of l.entries()) for (const q of l.slice(i + 1)) expect(Math.hypot(p.x - q.x, ((p.y - q.y) * H) / W)).toBeGreaterThan((p.scale + q.scale) / 2);
  }
  expect(total / compositions).toBeGreaterThan(season === 'christmas' ? 5 : 0.8);
});
describe('strip direction and position', () => {
  it('the direction changes the shape, never the photos or their proportions', () => {
    for (const f of SHAPE_IDS) {
      const F = SHAPES[f], e = spots(f); expect(e).toHaveLength(FORMATS[formatOf(f)].perStrip); expect(F.photo).toEqual(FORMATS[formatOf(f)].photo); expect(turn(f, directionOf(f))).toBe(f); if (directionOf(f) === 'wide') expect(F.w).toBeGreaterThan(F.h);
      for (const [i, a] of e.entries()) { expect(a.x + a.w).toBeLessThanOrEqual(F.w - F.margin + 1); expect(a.y + a.h).toBeLessThanOrEqual(F.h - F.bottom + 1); for (const b of e.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true); }
    }
    expect(possibleDirections('pair4-wide')).toEqual(['tall', 'wide', 'square']); expect(possibleDirections('strip3')).toEqual(['tall', 'wide']);
  });
  it('changing direction puts the strips back in place and keeps photos, frame and back note', () => {
    const s = scene('pair4'); s.strips[1].back.message = 'see you soon'; s.strips[0].pose = { x: 0.2, y: 0.2, scale: 0.3, rotation: 1 }; const l = layOut(s, { format: turn(s.format, 'wide') });
    expect(l.format).toBe('pair4-wide'); expect(l.strips[0].pose).toBeUndefined(); expect(l.strips.map((b) => b.photoIds)).toEqual(s.strips.map((b) => b.photoIds)); expect(l.strips[1].back.message).toBe('see you soon'); expect(Scene.parse(JSON.parse(JSON.stringify(l))).format).toBe('pair4-wide');
  });
  it('a strip moves, makes a quarter turn without leaving the image, then comes back', () => {
    openScene(scene('strip4')); const initial = places(currentScene()!)[0]; changePose('strip-0', (p) => ({ ...p, x: 0.3 })); expect(places(currentScene()!)[0].x).toBeCloseTo(0.3 * 2160); expect(places(currentScene()!)[0].w).toBeCloseTo(initial.w);
    undoLast(); expect(places(currentScene()!)[0]).toEqual(initial); quarterTurn('strip-0', 1); const t = places(currentScene()!)[0]; expect(t.a).toBeCloseTo(initial.a + Math.PI / 2); expect(t.h).toBeLessThan(2160); expect(t.h / t.w).toBeCloseTo(3);
    putBack('strip-0'); expect(places(currentScene()!)[0]).toEqual(initial); expect(Scene.safeParse(currentScene()).success).toBe(true);
  });
});
it('the last strip touched goes in front, and stays there until it is reset', () => {
  openScene(scene('pair4')); const l = () => stackOrder(currentScene()!); expect(l()).toEqual([0, 1]); changePose('strip-0', (p) => ({ ...p, x: 0.6 })); expect(l()).toEqual([1, 0]); expect(Scene.parse(JSON.parse(JSON.stringify(currentScene()))).front).toBe(0);
  quarterTurn('strip-1', 1); expect(l()).toEqual([0, 1]); undoLast(); expect(l()).toEqual([1, 0]); putBack('strip-1'); expect(l()).toEqual([1, 0]); putBack('strip-0'); expect(l()).toEqual([0, 1]);
  changePose('strip-0', (p) => p); expect(stackOrder(layOut(currentScene()!, { layout: 'crossed' }))).toEqual([0, 1]);
});
it('history: undo, redo, then a new action erases the future', () => {
  let h = begin(1); h = push(h, 2); h = push(h, 3); h = undo(h); expect(h.present).toBe(2); expect(redoLast(h).present).toBe(3); h = push(h, 9); expect(h.future).toHaveLength(0); expect(undo(undo(undo(h))).present).toBe(1);
});
