// Hit-test, gestures and automatic placement. Ported from .claude/skills/sticker-decoration. Pure functions.
export type Pose = { x: number; y: number; scale: number; rotation: number };
export type Point = [number, number];

/** `ratios[i]`: height / width of item i. From back to front; returns the topmost one touched, or -1. */
export function touch(items: Pose[], ratios: number[], px: number, py: number, W: number, H: number, minimum = 44) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i], dx = px - it.x * W, dy = py - it.y * H, a = -it.rotation;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(lx) <= Math.max(minimum, it.scale * W) / 2 && Math.abs(ly) <= Math.max(minimum, it.scale * W * ratios[i]) / 2) return i;
  }
  return -1;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** One finger moves; two fingers move, rotate and enlarge around their middle. */
export function gesture<T extends Pose>(initial: { item: T; pointers: Point[] }, pointers: Point[], W: number, H: number, { min = 0.04, max = 1.4 } = {}): T {
  const { item, pointers: P0 } = initial;
  if (pointers.length < 2 || P0.length < 2) return { ...item, x: clamp(item.x + (pointers[0][0] - P0[0][0]) / W, -0.1, 1.1), y: clamp(item.y + (pointers[0][1] - P0[0][1]) / H, -0.1, 1.1) };
  const v = (P: Point[]) => [P[1][0] - P[0][0], P[1][1] - P[0][1]], mid = (P: Point[]) => [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2];
  const a = v(P0), b = v(pointers), rot = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
  const scale = clamp((item.scale * Math.hypot(b[0], b[1])) / Math.max(1, Math.hypot(a[0], a[1])), min, max), k = scale / item.scale;
  const m0 = mid(P0), m1 = mid(pointers), dx = (item.x * W - m0[0]) * k, dy = (item.y * H - m0[1]) * k;
  return { ...item, scale, rotation: item.rotation + rot, x: clamp((m1[0] + dx * Math.cos(rot) - dy * Math.sin(rot)) / W, -0.1, 1.1), y: clamp((m1[1] + dx * Math.sin(rot) + dy * Math.cos(rot)) / H, -0.1, 1.1) };
}
/** Single handle: it rotates and enlarges around the centre of the item. */
export function handle<T extends Pose>(item: T, since: Point, to: Point, W: number, H: number, { min = 0.04, max = 1.4 } = {}): T {
  const c = [item.x * W, item.y * H], a = [since[0] - c[0], since[1] - c[1]], b = [to[0] - c[0], to[1] - c[1]];
  return { ...item, scale: clamp((item.scale * Math.hypot(b[0], b[1])) / Math.max(1, Math.hypot(a[0], a[1])), min, max), rotation: item.rotation + Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]) };
}
/** Where to put the handle, from the centre of the item and in its own axes: the first visible corner, starting from the bottom right. If none is, it stays at the edge of the image. `corner` imposes the corner during a gesture. */
export function placeHandle(i: Pose, ratio: number, W: number, H: number, corner?: number, margin = 22): { corner: number; x: number; y: number } {
  const w = (i.scale * W) / 2 + 5, h = (i.scale * W * ratio) / 2 + 5, c = Math.cos(i.rotation), n = Math.sin(i.rotation), corners: Point[] = [[w, h], [-w, h], [w, -h], [-w, -h]];
  if (corner !== undefined) return { corner, x: corners[corner][0], y: corners[corner][1] };
  const real = corners.map(([x, y]): Point => [i.x * W + x * c - y * n, i.y * H + x * n + y * c]), k = real.findIndex(([x, y]) => x >= margin && x <= W - margin && y >= margin && y <= H - margin);
  if (k >= 0) return { corner: k, x: corners[k][0], y: corners[k][1] };
  const x = clamp(real[0][0], margin, W - margin) - i.x * W, y = clamp(real[0][1], margin, H - margin) - i.y * H; return { corner: 0, x: x * c + y * n, y: y * c - x * n };
}
/** Slight magnetism at the centre of the canvas. Also returns the axes touched, to show them. */
export function snap<T extends Pose>(item: T, W: number, H: number, threshold = 7): { item: T; x: boolean; y: boolean } {
  const x = Math.abs(item.x - 0.5) * W < threshold, y = Math.abs(item.y - 0.5) * H < threshold;
  return { item: { ...item, x: x ? 0.5 : item.x, y: y ? 0.5 : item.y }, x, y };
}

export type Rect = { x: number; y: number; w: number; h: number };
/** The upright rectangle containing a tilted item, from 0 to 1. */
export function box(p: Pose, ratio: number, aspect: number): Rect {
  const c = Math.abs(Math.cos(p.rotation)), n = Math.abs(Math.sin(p.rotation)), w = p.scale * (c + ratio * n), h = p.scale * (n + ratio * c) * aspect; return { x: p.x - w / 2, y: p.y - h / 2, w, h };
}
/** The gap between two rectangles, negative if they overlap. */
export const gapBetween = (a: Rect, b: Rect) => Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h);
/** Is the point inside this tilted rectangle, trimmed by `margin` (enlarged if negative)? In pixels. */
export function inBox(g: { x: number; y: number; w: number; h: number; a: number }, x: number, y: number, margin = 0) {
  const dx = x - g.x, dy = y - g.y, c = Math.cos(g.a), n = Math.sin(g.a); return Math.abs(dx * c + dy * n) < g.w / 2 - margin && Math.abs(dy * c - dx * n) < g.h / 2 - margin;
}
/** Two opposite corners fuller, three sizes, ±18°. Never on a protected zone. `aspect`: width / height of the canvas. */
export function scatter(ids: string[], ratios: Record<string, number>, { seed = 1, count = 9, protectedZones = [] as Rect[], aspect = 1, taken = [] as Pose[], sizes = [0.24, 0.16, 0.1], bleed = 0.5 } = {}) {
  let s = Math.abs(seed) % 233280; s = (s * 9301 + 49297) % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const out: (Pose & { id: string; flip: boolean })[] = [], diag = r() > 0.5; let attempts = 0;
  while (out.length < count && attempts++ < 1500) {
    const w = sizes[Math.min(2, Math.floor(out.length / (count / 3)))], id = ids[Math.floor(r() * ids.length)], h = w * (ratios[id] ?? 1) * aspect;
    const corner = r() < 0.72, u = r() ** 1.6 * 0.42, v = r() ** 1.6 * 0.42, low = r() > 0.5, mx = w * (0.5 - bleed), my = h * (0.5 - bleed);
    const x = clamp(corner ? ((diag ? low : !low) ? 1 - u : u) : r(), mx, 1 - mx), y = clamp(corner ? (low ? 1 - v : v) : r(), my, 1 - my);
    const touches = protectedZones.some((q) => x + w / 2 > q.x && x - w / 2 < q.x + q.w && y + h / 2 > q.y && y - h / 2 < q.y + q.h);
    const tooClose = [...out, ...taken].some((o) => Math.hypot(o.x - x, (o.y - y) / aspect) < (o.scale + w) * 0.53), double = out.filter((o) => o.id === id).length >= 2 || out.some((o) => o.id === id && Math.hypot(o.x - x, (o.y - y) / aspect) < 0.55);      // twice the same, but never side by side
    if (!touches && !tooClose && !double) out.push({ id, x, y, scale: w, rotation: (r() - 0.5) * 0.628, flip: r() > 0.7 });
  }
  return out;
}
