export type Rect = { x: number; y: number; w: number; h: number };
export type Geometry = {
  W: number; H: number; mob: boolean; k: number;
  X: number; Y: number; L: number; T: number; pan: number;   // box and side panels
  door: Rect; interior: Rect;
  viewfinder: Rect;                                              // frame seen at the back of the booth
  target: Rect & { e: number };                               // the same frame, once inside. e: thickness
  button: { x: number; y: number };
};

/** The full-frame viewfinder, photo in 4:3. `bottom`: height kept for the pose, the segments and the shutter. */
export function viewfinderTarget(W: number, H: number): Geometry['target'] {
  const top = W < 600 ? 64 : 60, bottom = H < 740 ? 210 : 236, margin = W < 600 ? 12 : 40;
  let w = Math.min(W - 2 * margin, 980), e = 0, h = 0;
  for (let i = 0; i < 2; i++) {
    e = Math.min(34, Math.max(16, w * 0.045)); h = ((w - 2 * e) * 3) / 4 + 2 * e;
    if (h > H - top - bottom) w = ((H - top - bottom - 2 * e) * 4) / 3 + 2 * e;
  }
  e = Math.min(34, Math.max(16, w * 0.045)); h = ((w - 2 * e) * 3) / 4 + 2 * e;
  // on a phone there is room left: the viewfinder comes down a little, without sticking to the top
  return { x: (W - w) / 2, y: top + Math.max(0, (H - top - bottom - h) * 0.4), w, h, e };
}

/** The height of the three entry buttons: they stay on the velvet, the last one has no background and would be unreadable on the tiles. */
export const BUTTONS = 176;

export function geometry(W: number, H: number): Geometry {
  const mob = W < 600, tablet = !mob && H > W;
  const k = mob ? Math.min(W / 390, H / 844) : Math.min(H / 900, W / (tablet ? 900 : 1200));
  const L = (mob ? 318 : 500) * k, T = (mob ? 560 : 590) * k, pan = (mob ? 26 : 122) * k;
  const X = mob ? (W - L) / 2 : Math.min(W - L - 40, W * 0.56);
  const Y = mob ? Math.max(176 * k, Math.min(H - T - 84 * k, 196 * k)) : H - T - Math.max(64 * k, tablet ? 84 : 0);   // on a tablet, the base stays above the label
  const x = X + pan, w = L - 2 * pan, y = Y + 30 * k, h = T - 44 * k, floor = (mob ? 86 : 96) * k;
  const door = { x, y, w, h: h - (mob ? 34 : 40) * k }, interior = { x, y, w, h: h - floor };
  const target = viewfinderTarget(W, H), vw = w * 0.7, vh = (vw * target.h) / target.w;
  return {
    W, H, mob, k, X, Y, L, T, pan, door, interior, target,
    viewfinder: { x: x + (w - vw) / 2, y: y + (mob ? 104 : 92) * k, w: vw, h: vh },
    button: { x: x + w / 2, y: Math.min(y + h * (mob ? 0.6 : 0.52), door.y + door.h - BUTTONS) },
  };
}

/**
 * Entering the booth. z: 0 in front of the door, 1 with your nose in the viewfinder.
 * The world grows around a fixed point, like a real zoom, and the viewfinder follows exactly.
 */
export function zoom(g: Geometry, z: number) {
  const s0 = g.viewfinder.w / g.target.w, max = 1 / s0, world = max ** z;
  const c0 = [g.viewfinder.x + g.viewfinder.w / 2, g.viewfinder.y + g.viewfinder.h / 2], c1 = [g.target.x + g.target.w / 2, g.target.y + g.target.h / 2];
  const rest = max === 1 ? 0 : (max - world) / (max - 1);
  const cx = c1[0] + (c0[0] - c1[0]) * rest, cy = c1[1] + (c0[1] - c1[1]) * rest;
  return {
    world: { x: cx - world * c0[0], y: cy - world * c0[1], s: world },
    viewfinder: { x: cx - c1[0], y: cy - c1[1], s: world * s0 },     // origin: centre of the viewfinder
  };
}
