// The Tết flowers: pink peach from the North, yellow apricot from the South. Used by the booth, the frames and the ornaments.
import { alpha, mix, rng, type Ctx } from './skins';

export type Species = 'dao' | 'mai';
type Tints = { background: string; body: string; edge: string; shadow: string; rule: string; anther: string; heart: string; calyx: string; wood: string; lightWood: string; leaf: string; young: string };
const TINTS: Record<Species, Tints> = {
  dao: { background: '#C64A63', body: '#E58A9B', edge: '#FBE3E6', shadow: '#8E2C44', rule: '#F9DDDF', anther: '#E3AE3F', heart: '#8A2A40', calyx: '#7E2B35', wood: '#4A2A22', lightWood: '#96685A', leaf: '#6F8A45', young: '#B4C27A' },
  mai: { background: '#DE8D1C', body: '#F3BC33', edge: '#FCE691', shadow: '#9A5A12', rule: '#E08E1E', anther: '#8E4A17', heart: '#B9701B', calyx: '#8A8B3C', wood: '#4F3527', lightWood: '#A07F62', leaf: '#7A8C3E', young: '#C08A4A' },
};

/** A petal, from the heart (0,0) upwards, 1 tall. Round and barely notched for mai, a full drop for đào. */
function outline(c: Ctx, species: Species, l: number, d: number) {
  c.beginPath(); c.moveTo(0, 0);
  if (species === 'mai') { c.bezierCurveTo(-l * 0.62, -0.2, -l * 1.28, -0.58, -l * 0.86, -0.86); c.bezierCurveTo(-l * 0.6, -1.02, -0.13, -1.02 - d, 0.015, -0.955); c.bezierCurveTo(0.15, -1.02 + d, l * 0.62, -1.02, l * 0.88, -0.84); c.bezierCurveTo(l * 1.26, -0.56, l * 0.6, -0.2, 0, 0); }
  else { c.bezierCurveTo(-l * 0.75, -0.14, -l * 1.32, -0.51, -l * 0.95, -0.8); c.bezierCurveTo(-l * 0.76, -0.95, -0.13, -0.995, d, -1.015); c.bezierCurveTo(0.14, -0.985, l * 0.77, -0.93, l * 0.96, -0.78); c.bezierCurveTo(l * 1.32, -0.5, l * 0.72, -0.14, 0, 0); }
}
/** The painted petal: gradient from the heart to the edge, volume across, three barely visible veins. */
function paintHalf(c: Ctx, species: Species, l: number, d: number, lightness: number) {
  const T = TINTS[species], g = c.createRadialGradient(0, 0, 0.05, 0, -0.1, 0.95);
  g.addColorStop(0, T.background); g.addColorStop(0.3, mix(T.background, T.body, 0.72)); g.addColorStop(0.62, mix(T.body, T.edge, 0.2 + lightness)); g.addColorStop(1, mix(T.body, T.edge, 0.72 + lightness)); outline(c, species, l, d); c.fillStyle = g; c.fill();
  const v = c.createLinearGradient(-l, 0, l, -0.12); v.addColorStop(0, alpha('#FFFFFF', 0.26)); v.addColorStop(0.42, alpha('#FFFFFF', 0)); v.addColorStop(1, alpha(T.shadow, 0.2)); c.fillStyle = v; c.fill();
  c.strokeStyle = alpha(T.shadow, 0.3); c.lineWidth = 0.016; c.stroke();
  c.strokeStyle = alpha(T.background, 0.3); c.lineWidth = 0.013; c.beginPath(); for (const x of [-0.5, 0, 0.5]) { c.moveTo(x * 0.12, -0.24); c.quadraticCurveTo(x * l * 0.9, -0.5, x * l * 1.05, x ? -0.72 : -0.8); } c.stroke();
}

/** A single fallen petal. Same axes as `flower`: centred, about `R` long. */
export function petal(c: Ctx, species: Species, R: number, { seed = 1 }: { seed?: number } = {}) { const r = rng(seed * 31 + 5); c.save(); c.scale(R * (0.62 + r() * 0.38), R); c.translate(0, 0.5); paintHalf(c, species, 0.42, (r() - 0.5) * 0.08, r() * 0.2); c.restore(); }

/** An open flower, centred on 0,0, of radius `R`. */
export function flower(c: Ctx, species: Species, R: number, { seed = 1 }: { seed?: number } = {}) {
  const T = TINTS[species], r = rng(seed * 97 + 13), leaning = r() * 6.28, squash = 0.78 + r() * 0.22, double = species === 'dao' && r() < 0.45, lightness = r() * 0.16;
  c.save(); c.lineCap = c.lineJoin = 'round';
  c.rotate(leaning); c.scale(R, R * squash); c.rotate(r() * 6.28);      // seen slightly from the side, never the same twice
  const wreath = (n: number, k: number, l: number, round: number, light: number) => {
    const P = Array.from({ length: n }, () => ({ a: (r() - 0.5) * 0.16, k: k * (0.93 + r() * 0.09), d: (r() - 0.5) * 0.07, l: l * (0.95 + r() * 0.12) }));
    for (const past of [0, 1]) for (let i = 0; i < n; i++) {
      const p = P[i]; c.save(); c.rotate(round + (i * 2 * Math.PI) / n + p.a); c.scale(p.k, p.k);
      if (past) paintHalf(c, species, p.l, p.d, light); else { c.translate(0.03, 0.07); outline(c, species, p.l, p.d); c.fillStyle = alpha(T.shadow, 0.2); c.fill(); }      // drawn shadow, not a blurred one: the same at every size
      c.restore();
    }
  };
  const l = species === 'mai' ? 0.44 : 0.45; wreath(5, 1, l, 0, lightness); if (double) wreath(5, 0.68, l * 1.02, 0.63, lightness + 0.08);
  const n = species === 'mai' ? 19 : 15, h = c.createRadialGradient(0, 0, 0, 0, 0, 0.34); h.addColorStop(0, alpha(T.heart, 0.75)); h.addColorStop(0.45, alpha(T.heart, 0.34)); h.addColorStop(1, alpha(T.heart, 0)); c.fillStyle = h; c.beginPath(); c.arc(0, 0, 0.34, 0, 7); c.fill();
  for (let i = 0; i < n; i++) {
    const a = ((i + r() * 0.7) * 6.283) / n, d = (i % 3 ? 0.4 : 0.27) + r() * 0.1, x = Math.cos(a) * d, y = Math.sin(a) * d; c.strokeStyle = T.rule; c.lineWidth = 0.021; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(x * 0.6 - y * 0.12, y * 0.6 + x * 0.12, x, y); c.stroke();
    c.fillStyle = T.anther; c.beginPath(); c.arc(x, y, 0.036, 0, 7); c.fill(); c.fillStyle = alpha('#FFF3C4', 0.6); c.beginPath(); c.arc(x - 0.01, y - 0.013, 0.014, 0, 7); c.fill();
  }
  c.fillStyle = mix(T.heart, T.young, 0.35); c.beginPath(); c.arc(0, 0, 0.055, 0, 7); c.fill(); c.restore();
}

/** A bud placed at 0,0, pointing upwards. `open`: 0 closed, 1 ready to open. `R`: the size of an open flower. */
export function bud(c: Ctx, species: Species, R: number, { seed = 1, open = 0 }: { seed?: number; open?: number } = {}) {
  const T = TINTS[species], r = rng(seed * 53 + 3), k = R * (0.42 + open * 0.24 + r() * 0.07), l = 0.36 + open * 0.13;
  c.save(); c.lineCap = 'round'; c.strokeStyle = T.calyx; c.lineWidth = R * 0.06; c.beginPath(); c.moveTo(0, R * 0.12); c.lineTo(0, 0); c.stroke(); c.scale(k, k);
  for (const [a, e] of open > 0.3 ? [[-0.52, 0.86], [0.52, 0.86], [-0.2, 0.98], [0.24, 0.96]] : [[-0.2, 0.94], [0.2, 0.94], [0, 1]]) { c.save(); c.rotate(a); c.scale(e, e); paintHalf(c, species, l, 0, species === 'dao' ? -0.16 : -0.1); c.restore(); }
  c.fillStyle = T.calyx; for (const a of [-0.62, 0.62, 0]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(-0.13, 0.05); c.quadraticCurveTo(-0.15, -0.22, 0, -0.42); c.quadraticCurveTo(0.15, -0.22, 0.13, 0.05); c.fill(); c.restore(); }
  c.fillStyle = mix(T.calyx, T.wood, 0.3); c.beginPath(); c.ellipse(0, 0.03, 0.17, 0.11, 0, 0, 7); c.fill(); c.restore();
}

/** A small tender leaf, from the foot (0,0) upwards. */
export function leaf(c: Ctx, species: Species, length: number, { seed = 1 }: { seed?: number } = {}) {
  const T = TINTS[species], r = rng(seed * 41 + 7), l = 0.13 + r() * 0.05, q = (r() - 0.5) * 0.3; c.save(); c.scale(length, length); c.lineCap = 'round';
  const g = c.createLinearGradient(-l, 0, l, -1); g.addColorStop(0, T.leaf); g.addColorStop(1, T.young);
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-l * 1.5, -0.28, -l + q * 0.5, -0.72, q, -1); c.bezierCurveTo(l + q * 0.6, -0.68, l * 1.5, -0.26, 0, 0); c.fill();
  c.fillStyle = alpha(T.leaf, 0.4); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(q * 0.15, -0.55, q, -1); c.bezierCurveTo(l + q * 0.6, -0.68, l * 1.5, -0.26, 0, 0); c.fill();      // the half in the shade
  c.strokeStyle = alpha('#F4F1CE', 0.6); c.lineWidth = 0.018; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(q * 0.15, -0.55, q * 0.9, -0.92); c.stroke(); c.restore();
}

type Knot = { x: number; y: number; w: number; a: number };
type Stem = { n: Knot[]; order: number };
/** The wood: a stem that changes heading at each knot, and whose twigs carry on along the old heading. That is what makes the peach tree gnarled. */
function grow(r: () => number, length: number, thick: number, spread: number): Stem[] {
  const stems: Stem[] = [], stem = (x: number, y: number, cap: number, L: number, w: number, order: number, s: number, step: number) => {
    const n: Knot[] = [{ x, y, w, a: cap }]; stems.push({ n, order }); let a = cap;
    for (let i = 1; i <= step; i++) {
      s = r() < 0.86 ? -s : s; const l = (L / step) * (0.72 + r() * 0.56), t = i / step; a = cap * (1 - t * (order ? 0.35 : 1)) + s * (0.2 + r() * 0.34) * (order ? 0.85 : 1); x += Math.cos(a) * l; y += Math.sin(a) * l; n.push({ x, y, w: w * (1 - t * (order ? 0.72 : 0.8)), a });
    }
    return n;
  };
  const trunk = stem(0, 0, 0, length, thick, 0, r() < 0.5 ? -1 : 1, 7), end = trunk[7], k = length / Math.hypot(end.x, end.y), t0 = -Math.atan2(end.y, end.x);      // straightened: the tip falls exactly at the end of the axis
  for (const p of trunk) { const x = p.x * k, y = p.y * k; p.x = x * Math.cos(t0) - y * Math.sin(t0); p.y = (x * Math.sin(t0) + y * Math.cos(t0)) * Math.min(1, spread * 1.2); }
  for (let i = 1; i < 7; i++) trunk[i].a = Math.atan2(trunk[i].y - trunk[i - 1].y, trunk[i].x - trunk[i - 1].x);
  for (let i = 1; i < 7; i++) {
    const p = trunk[i], q = trunk[i + 1], after = Math.atan2(q.y - p.y, q.x - p.x), s = Math.sign(p.a - after) || 1, L = length * (0.17 + r() * 0.19) * (1 - i * 0.055) * (0.45 + 0.55 * spread), n = stem(p.x, p.y, p.a + s * (0.42 + r() * 0.42) * (0.4 + 0.6 * spread), L, p.w * 0.56, 1, s, 3);
    if (r() < 0.75) stem(n[1].x, n[1].y, n[1].a - s * (0.5 + r() * 0.35), L * (0.36 + r() * 0.2), n[1].w * 0.66, 2, -s, 2);
    if (r() < 0.4) stem(p.x, p.y, after - s * (0.6 + r() * 0.3), L * 0.4, p.w * 0.36, 2, s, 2);
  }
  return stems;
}
/** Points between the knots, slightly deflected, slightly pinched: without them the wood looks like a pipe. */
function gnarled(t: Stem, r: () => number): Knot[] {
  const step = t.order ? 2 : 4; return t.n.flatMap((p, i) => {
    const q = t.n[i + 1], swollen = { ...p, w: p.w * (i && q ? 1.24 + r() * 0.2 : 1) }; if (!q) return [swollen];
    const a = Math.atan2(q.y - p.y, q.x - p.x); return [swollen, ...Array.from({ length: step - 1 }, (_, k) => { const f = (k + 0.75 + r() * 0.5) / step, w = p.w + (q.w - p.w) * f, d = (r() - 0.5) * w * 0.5; return { x: p.x + (q.x - p.x) * f - Math.sin(a) * d, y: p.y + (q.y - p.y) * f + Math.cos(a) * d, w: w * (0.8 + r() * 0.24), a }; })];
  });
}
function wood(c: Ctx, t: Stem, T: Tints, r: () => number) {
  const P = gnarled(t, r), end = P.length - 1, side = (s: number, k: number) => P.map((p, i) => { const q = P[Math.min(end, i + 1)], o = P[Math.max(0, i - 1)], a = Math.atan2(q.y - o.y, q.x - o.x) + (s * Math.PI) / 2, w = p.w * 0.5 * k * (0.9 + (((i * 7 + (s > 0 ? 3 : 0)) % 5) / 5) * 0.24); return [p.x + Math.cos(a) * w, p.y + Math.sin(a) * w]; });
  const follow = (l: number[][], start: boolean, from = 0, a = l.length) => { if (start) c.moveTo(l[from][0], l[from][1]); else c.lineTo(l[from][0], l[from][1]); for (let i = from + 1; i < a; i++) { const [x, y] = l[i], [u, v] = l[i - 1], f = 0.32; c.lineTo(u + (x - u) * (1 - f), v + (y - v) * (1 - f)); if (i < a - 1) { const [m, n] = l[i + 1]; c.quadraticCurveTo(x, y, x + (m - x) * f, y + (n - y) * f); } else c.lineTo(x, y); } };
  c.fillStyle = T.wood; c.beginPath(); follow(side(-1, 1), true); follow(side(1, 1).reverse(), false); c.closePath(); c.fill();
  // light on the top edge, shadow below: in pieces, bark is not varnish
  c.lineJoin = 'round'; c.lineCap = 'butt'; const top = side(-1, 0.5), lower = side(1, 0.6);
  for (let i = 0; i < end; i++) { const w = P[i].w; c.strokeStyle = alpha(T.lightWood, 0.4 + r() * 0.42); c.lineWidth = w * (0.1 + r() * 0.14); c.beginPath(); follow(top, true, i, Math.min(end + 1, i + 2 + (r() < 0.4 ? 1 : 0))); c.stroke(); c.strokeStyle = alpha('#1E0F0B', 0.42); c.lineWidth = w * 0.18; c.beginPath(); follow(lower, true, i, i + 2); c.stroke(); }
  c.lineCap = 'round';
  if (t.order < 2) for (let i = 1; i <= end; i++) for (let k = 0; k < (t.order ? 1 : 3); k++) {      // small strokes across and slits lengthwise
    const f = 0.1 + r() * 0.8, o = P[i - 1], p = P[i], x = o.x + (p.x - o.x) * f, y = o.y + (p.y - o.y) * f, long = r() < 0.35, w = p.w * (long ? 0.4 : 0.1 + r() * 0.2), a = Math.atan2(p.y - o.y, p.x - o.x) + (long ? 0 : 1.25 + r() * 0.5); c.strokeStyle = r() < 0.45 ? alpha(T.lightWood, 0.6) : alpha('#1E0F0B', 0.5); c.lineWidth = p.w * 0.06; c.beginPath(); c.moveTo(x - Math.cos(a) * w, y - Math.sin(a) * w); c.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w); c.stroke();
  }
  if (!t.order) {      // the secateur cut at the foot, and two knots in the wood
    const p = P[0], a = Math.atan2(P[1].y - p.y, P[1].x - p.x); c.save(); c.translate(p.x, p.y); c.rotate(a + 0.12); c.fillStyle = T.wood; c.beginPath(); c.ellipse(0, 0, p.w * 0.24, p.w * 0.53, 0, 0, 7); c.fill(); c.fillStyle = mix(T.lightWood, '#F0D9B4', 0.5); c.beginPath(); c.ellipse(-p.w * 0.03, 0, p.w * 0.17, p.w * 0.41, 0, 0, 7); c.fill(); c.strokeStyle = alpha(T.wood, 0.45); c.lineWidth = p.w * 0.035; c.beginPath(); c.ellipse(-p.w * 0.03, 0, p.w * 0.08, p.w * 0.2, 0, 0, 7); c.stroke(); c.restore();
    for (const i of [2, 9]) { const n = P[Math.min(i, end)], q = n.w * 0.24; c.save(); c.translate(n.x, n.y); c.rotate(n.a); c.fillStyle = '#26130E'; c.beginPath(); c.ellipse(0, 0, q * 1.25, q * 0.72, 0, 0, 7); c.fill(); c.strokeStyle = alpha(T.lightWood, 0.8); c.lineWidth = q * 0.28; c.beginPath(); c.ellipse(0, 0, q * 1.55, q, 0, 3, 5.9); c.stroke(); c.restore(); }
  }
}

/**
 * A branch starting at 0,0 towards the right (x axis), `length` long. `flowers`: how many open ones.
 * `spread`: 1 for free twigs (a quarter of the length on each side), less to run along an edge. `size`: size of the flowers. `thick`: thickness of the wood.
 */
export function branch(c: Ctx, species: Species, length: number, { seed = 1, flowers = 7, spread = 1, size = 1, thick = 1 }: { seed?: number; flowers?: number; spread?: number; size?: number; thick?: number } = {}) {
  const T = TINTS[species], r = rng(seed * 131 + 17), stems = grow(r, length, length * 0.04 * thick, spread), R = length * 0.088 * size * (6 / Math.max(3, flowers)) ** 0.35;
  // where a flower can grow: on the knots and at the end of the twigs, never at the foot of the branch
  const sites = stems.flatMap((t, k) => t.n.flatMap((p, i) => (i === 0 || (t.order === 0 && i < 2) ? [] : [{ ...p, tip: i === t.n.length - 1, order: t.order, k, s: r() < 0.5 ? -1 : 1, v: r() + (t.order === 0 ? 0.25 : 0) }])));
  const sequence = [...sites].sort((a, b) => a.v - b.v), opened: { x: number; y: number; R: number; g: number }[] = [];
  for (const tight of [1.75, 1.2, 0.8]) for (const p of sequence) {
    if (opened.length >= flowers) break;
    const q = R * (0.72 + r() * 0.42), a = p.a + p.s * (p.tip ? 0.3 : 1.45), e = q * (p.tip ? 0.3 : 0.42), x = p.x + Math.cos(a) * e, y = p.y + Math.sin(a) * e;
    if (opened.every((o) => Math.hypot(o.x - x, o.y - y) > (o.R + q) * 0.5 * tight)) opened.push({ x, y, R: q, g: Math.floor(r() * 900) });
  }
  const free = (x: number, y: number, d: number) => opened.every((o) => Math.hypot(o.x - x, o.y - y) > o.R * d);
  c.save();
  for (const p of sites) if (p.order && r() < (p.tip ? 0.7 : 0.3)) for (const s of r() < 0.5 ? [-1, 1] : [p.s]) { c.save(); c.translate(p.x, p.y); c.rotate(p.a + Math.PI / 2 + s * (0.35 + r() * 0.5)); leaf(c, species, R * (0.62 + r() * 0.42), { seed: Math.floor(r() * 900) }); c.restore(); }
  for (const t of [...stems].sort((a, b) => b.order - a.order)) wood(c, t, T, r);
  for (const p of sites) for (const s of p.tip ? [0] : [p.s, -p.s]) {
    const a = p.a + s * (0.75 + r() * 0.4), x = p.x + Math.cos(a) * p.w * 0.5, y = p.y + Math.sin(a) * p.w * 0.5, toss = r(); if (toss > (p.tip ? 1 : 0.42) || !free(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3, 0.85)) continue;
    c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.translate(0, -R * 0.08); bud(c, species, R * (0.8 + r() * 0.25), { seed: Math.floor(r() * 900), open: r() < 0.35 ? 0.9 : 0 }); c.restore();
  }
  for (const o of opened) { c.save(); c.translate(o.x, o.y); flower(c, species, o.R, { seed: o.g }); c.restore(); }
  c.restore();
}
