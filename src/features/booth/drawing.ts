// Ported from .claude/skills/retro-skins/references/home.html
import { density } from '@/lib/image';
import * as S from '@/lib/skins/skins';
import type { Ctx } from '@/lib/skins/skins';
import { branch } from '@/lib/skins/flowers';
import { lantern, maiPanel, TINTS as D } from '@/lib/skins/tet';
import { APP_NAME, SEASON } from '@/config';
import type { PaintingId } from '@/lib/paintings';
import type { Geometry } from './geometry';

export type Views = Partial<Record<PaintingId, HTMLImageElement>>;
export type Texts = { sign?: string };

const P = S.PALETTE;
const at = (c: Ctx, x: number, y: number, f: () => void) => { c.save(); c.translate(x, y); f(); c.restore(); };

/** Sets the canvas to the wanted size and returns a context at CSS scale. `max`: the highest density, less for what stays dark or blurred. */
export function prepare(cv: HTMLCanvasElement, w: number, h: number, max = 3): Ctx {
  const d = density(w, h, max);
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  cv.style.width = `${w}px`; cv.style.height = `${h}px`;
  const c = cv.getContext('2d')!; c.setTransform(d, 0, 0, d, 0, 0); return c;
}

/** Behind the curtain: shadow on the floor, box, interior, tiles. */
export function drawBackground(c: Ctx, g: Geometry) {
  const { X, Y, L, T, k, mob, door: p, interior: i } = g;
  // Soft shadow without ctx.filter: the shape is out of frame, only its shadow falls in the image.
  // shadowOffset ignores the context's scale, hence the correction by the dpr.
  const d = c.getTransform().a, far = 4000;
  c.save(); c.shadowColor = 'rgba(30,32,22,.72)'; c.shadowBlur = 18 * d; c.shadowOffsetX = -far * d; c.fillStyle = P.ink; c.beginPath();
  [[8, T - 2], [L, T - 2], [L - 30 * k, T + 18 * k], [-(mob ? 40 : 150) * k, T + 24 * k]].forEach(([a, b], n) => (n ? c.lineTo(X + a + far, Y + b) : c.moveTo(X + a + far, Y + b)));
  c.fill(); c.restore();
  at(c, X, Y, () => S.lacquer(c, L, T, { sheen: D.sheen, base: D.box, seed: 4 }));
  const [wood, bc] = S.createCanvas(i.w, i.h, d); S.lacquer(bc, i.w, i.h, { sheen: D.sheen, base: D.inside, seed: 12 }); c.drawImage(wood, i.x, i.y, i.w, i.h);
  const o = c.createLinearGradient(0, i.y, 0, i.y + i.h);
  o.addColorStop(0, 'rgba(10,8,5,.75)'); o.addColorStop(.4, 'rgba(10,8,5,.35)'); o.addColorStop(1, 'rgba(10,8,5,.6)');
  c.fillStyle = o; c.fillRect(i.x, i.y, i.w, i.h);
  const floorTop = i.y + i.h, solH = Y + 30 * k + T - 44 * k - floorTop;
  S.floor(c, p.x, floorTop, p.w, solH, S.cementTile(96, D.floorTiles), { across: 4.4 });
  c.fillStyle = 'rgb(14,10,7)'; c.fillRect(p.x + p.w - 1.5, p.y, 2, floorTop + solH - p.y);      // depending on the width, a sliver of tiling showed between the curtain and the door frame
}

/** In front of the curtain: door frame, display case, slot, sign, Christmas. */
export function drawFront(d: Ctx, g: Geometry, views: Views, texts: Texts) {
  const { W, H, X, Y, L, T, k, mob, door: p } = g, h = T - 44 * k;
  if (SEASON === 'tet' && !mob) peachTree(d, g);
  at(d, X - 12 * k, Y - 16 * k, () => { S.lacquer(d, L + 24 * k, 30 * k, { sheen: D.sheen, base: D.box, seed: 8 }); S.molding(d, 0, 0, L + 24 * k, 30 * k, { sheen: D.sheen, e: 5 * k }); });
  d.fillStyle = 'rgba(12,13,8,.45)'; d.fillRect(X, Y + 14 * k, L, 9 * k);
  S.molding(d, p.x - 7 * k, p.y - 7 * k, p.w + 14 * k, h + 7 * k, { sheen: D.sheen, e: 7 * k });
  at(d, X - 8 * k, Y + T - 16 * k, () => { S.lacquer(d, L + 16 * k, 18 * k, { sheen: D.sheen, base: D.plinth, seed: 21 }); S.molding(d, 0, 0, L + 16 * k, 18 * k, { sheen: D.sheen, e: 3 * k }); });
  if (!mob) panels(d, g, views);
  const sw = (mob ? 288 : 400) * k, sh = (mob ? 60 : 74) * k;
  for (const q of [.28, .72]) S.brass(d, X + L * q - 4, Y - 46 * k, 8 * k, 34 * k, { radius: 1 });
  S.sign(d, X + (L - sw) / 2, Y - 46 * k - sh, sw, sh, texts.sign ?? APP_NAME, { frame: D.sign, ink: D.lettering });
  if (SEASON === 'christmas') {
    if (H > 700 && !mob) S.garland(d, [[-20, 6], [W * .33, 12], [W * .66, 12], [W + 20, 6]], { bulbs: 7, arrow: 24 });
    S.garland(d, [[X - 12 * k, Y + 12 * k], [X + L / 2, Y + 14 * k], [X + L + 12 * k, Y + 12 * k]], { bulbs: mob ? 4 : 6, arrow: 9 * k, seed: 6 });
  } else tet(d, g);
}

/** The peach tree, tucked behind the cornice that hides its foot: it grows to the left, into the sky. */
function peachTree(d: Ctx, { X, Y, k }: Geometry) {
  at(d, X + 60 * k, Y + 4 * k, () => { d.rotate(Math.PI + .34); d.scale(1, -1); branch(d, 'dao', Math.min(400 * k, X), { seed: 3, flowers: 11 }); });
}

/** Brass rules and lanterns. On a phone there is no sky on the left: the peach tree hangs in front of the velvet, with a single lantern. */
function tet(d: Ctx, { X, Y, L, k, mob, door: p }: Geometry) {
  d.strokeStyle = D.rule!; d.lineWidth = Math.max(1, 1.6 * k); d.strokeRect(p.x - 9 * k, p.y - 9 * k, p.w + 18 * k, p.h + 50 * k);
  if (mob) {
    // painted apart, so that the whole branch casts a single shadow on the velvet
    const e = d.getTransform().a, w = L, h = 230 * k, [cv, c] = S.createCanvas(w, h, e); c.translate(L - 14 * k, -4 * k); c.rotate(Math.PI - .3); c.scale(1, -1); branch(c, 'dao', 214 * k, { seed: 3, flowers: 8 });
    d.save(); d.beginPath(); d.rect(X, Y + 14 * k, L + 40, h); d.clip(); d.shadowColor = 'rgba(30,6,3,.5)'; d.shadowBlur = 7 * k * e; d.shadowOffsetX = -5 * k * e; d.shadowOffsetY = 7 * k * e; d.drawImage(cv, X, Y + 14 * k, w, h); d.restore();
  }
  const ends = [[X - 5 * k, 20, '#D9A033'], [X + L + 10 * k, 44, '#B3321F']] as const;
  for (const [x, l, color] of mob ? ends.slice(0, 1) : ends) at(d, x, Y + 10 * k, () => { d.strokeStyle = '#3B1D13'; d.lineWidth = 1.2; d.beginPath(); d.moveTo(0, 0); d.lineTo(0, l * k); d.stroke(); d.translate(0, l * k); lantern(d, (mob ? 18 : 30) * k, { color }); });
}

function panels(d: Ctx, { X, Y, L, T, k, pan }: Geometry, views: Views) {
  for (const px of [X, X + L - pan]) S.molding(d, px + 14 * k, Y + 36 * k, pan - 30 * k, T - 66 * k, { sheen: D.sheen, e: 7 * k });
  // display case and sample strip
  const ex = X + 27 * k, ey = Y + 64 * k, ew = pan - 56 * k, eh = 236 * k; S.brass(d, ex - 5, ey - 5, ew + 10, eh + 10, { radius: 2 });
  const l = d.createLinearGradient(0, ey, 0, ey + eh); l.addColorStop(0, '#FFF6DF'); l.addColorStop(1, '#EBCB8C'); d.fillStyle = l; d.fillRect(ex, ey, ew, eh);
  at(d, ex + 15 * k, ey + 26 * k, () => {
    d.rotate(-.05); const sw = ew - 28 * k, sh = 180 * k; S.paper(d, sw, sh, { outline: S.deckleEdge(sw, sh, { step: 6, hollow: 1.2 }) });
    const excerpts: [PaintingId, number, number][] = [['bg-4', 700, 420], ['bg-1', 1000, 300], ['bg-2', 700, 500], ['bg-3', 1300, 1150]];
    excerpts.forEach(([id, ox, oy], n) => {
      const im = views[id], y = (5 + n * 40) * k; d.save();
      if (im) {
        const r = im.naturalWidth / 2576;                       // coordinates given in the original
        d.drawImage(im, ox * r, oy * r, 1100 * r, 800 * r, 4 * k, y, sw - 8 * k, 36 * k);
        d.globalCompositeOperation = 'saturation';
      }
      d.fillStyle = '#808080'; d.fillRect(4 * k, y, sw - 8 * k, 36 * k); d.restore();
    });
  });
  S.slot(d, X + 34 * k, Y + 356 * k, pan - 70 * k, 8 * k);
  at(d, X + 22 * k, Y + 440 * k, () => { S.lacquer(d, pan - 44 * k, 56 * k, { sheen: D.sheen, base: D.tray, seed: 9 }); d.fillStyle = 'rgba(10,8,5,.6)'; d.fillRect(6 * k, 5 * k, pan - 56 * k, 20 * k); S.molding(d, 0, 0, pan - 44 * k, 56 * k, { sheen: D.sheen, e: 4 * k }); });
  if (SEASON === 'tet') at(d, X + L - pan + 27 * k, Y + 64 * k, () => maiPanel(d, ew, eh));
  if (SEASON === 'christmas') at(d, X + L - pan / 2, Y + 118 * k, () => { d.shadowColor = 'rgba(0,0,0,.4)'; d.shadowBlur = 6; d.shadowOffsetY = 3; S.wreath(d, 43 * k); });
}

/** The interior, once inside: dark wood, glow of the viewfinder, curtain bunched at the sides. */
export function drawInterior(c: Ctx, g: Geometry) {
  const { W, H, target: v, mob } = g;
  S.lacquer(c, W, H, { sheen: D.sheen, base: D.inside, seed: 12 });
  const n = mob ? 3 : 6;                                        // panelling
  for (let i = 1; i < n; i++) { const x = (W * i) / n; c.fillStyle = 'rgba(12,9,5,.5)'; c.fillRect(x - 1, 0, 2, H); c.fillStyle = 'rgba(255,240,210,.06)'; c.fillRect(x + 1, 0, 1, H); }
  const cx = v.x + v.w / 2, cy = v.y + v.h / 2, o = c.createRadialGradient(cx, cy, v.h * .3, cx, cy, Math.hypot(W, H) * .56);
  o.addColorStop(0, 'rgba(18,13,8,.28)'); o.addColorStop(.55, 'rgba(18,13,8,.62)'); o.addColorStop(1, 'rgba(14,11,7,.86)');
  c.fillStyle = o; c.fillRect(0, 0, W, H);
  if (!mob) {
    const edge = Math.min(v.x - 20, W * .13);
    if (edge > 30) { c.save(); S.curtain(c, W, H, { ...D.curtain, open: (1 - (2 * edge) / W) / .78, res: .5 }); c.restore(); }
  }
}
