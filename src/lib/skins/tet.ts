// The booth's Tết dressing: shades of lacquer, Hội An lanterns, painted panel.
import { SEASON } from '@/config';
import { branch } from './flowers';
import { alpha, brass, mix, paper, rng, type Ctx } from './skins';

/** The shades of the booth and the printing machine. At Christmas, exactly the former ones. */
export const TINTS = {
  tet: {
    box: '#50241A', plinth: '#3A1A12', inside: '#4A281B', tray: '#7A4427', sign: '#3A1811', lettering: '#6E1A12', sheen: '#FFB27A', rule: '#C9A15A' as string | null,
    curtain: { color: '#B3321F', shadow: [44, 9, 5], lit: [255, 160, 118] }, floorTiles: { a: '#EADFC4', b: '#C98A2E', c: '#A3281E', d: '#4A241A' },
  },
  christmas: {
    box: '#3F4A34', plinth: '#2C3425', inside: '#4A3A2A', tray: '#6B4A32', sign: undefined, lettering: undefined, sheen: '#FFFFFF', rule: null as string | null,
    curtain: {}, floorTiles: {},
  },
}[SEASON];

/** A silk lantern, attached at 0,0 and hanging down. `R`: half-width of the bulb. `lit`: 0 off, 1 on. Total height: 3.3 R. */
export function lantern(c: Ctx, R: number, { color = '#B3321F', lit = 1 }: { color?: string; lit?: number } = {}) {
  const dark = mix(color, '#2A0D08', .62), light = mix(color, '#FFC978', .3 + .35 * lit), wood = '#3B1D13', gold = '#D9A94F';
  // one side of the bulb, squeezed from -1 to 1: the bamboo ribs are the same profile seen in three-quarter view
  const side = (f: number, back = false) => {
    if (back) { c.lineTo(.24 * R * f, 2.2 * R); c.bezierCurveTo(.44 * R * f, 2.04 * R, 1.02 * R * f, 1.78 * R, R * f, 1.2 * R); c.bezierCurveTo(.98 * R * f, .66 * R, .36 * R * f, .68 * R, .26 * R * f, .42 * R); }
    else { c.lineTo(.26 * R * f, .42 * R); c.bezierCurveTo(.36 * R * f, .68 * R, .98 * R * f, .66 * R, R * f, 1.2 * R); c.bezierCurveTo(1.02 * R * f, 1.78 * R, .44 * R * f, 2.04 * R, .24 * R * f, 2.2 * R); }
  };
  c.save(); c.lineCap = c.lineJoin = 'round';
  if (lit > 0) { const h = c.createRadialGradient(0, 1.25 * R, .5 * R, 0, 1.25 * R, 2 * R); h.addColorStop(0, `rgba(255,190,104,${.42 * lit})`); h.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = h; c.fillRect(-2 * R, -.75 * R, 4 * R, 4 * R); }
  c.strokeStyle = wood; c.lineWidth = Math.max(.8, R * .05); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, .34 * R); c.stroke();
  // tassels, behind the base
  const r = rng(5); for (let i = 0; i < 13; i++) { const u = i / 6 - 1, l = (.62 - .1 * u * u + r() * .05) * R; c.strokeStyle = mix(color, i % 3 ? '#3A0F08' : gold, i % 3 ? .3 : .55); c.lineWidth = R * .045; c.beginPath(); c.moveTo(u * .17 * R, 2.3 * R); c.quadraticCurveTo(u * .2 * R, 2.3 * R + l * .5, u * .25 * R, 2.3 * R + l); c.stroke(); }
  // the silk, one gore at a time: the candle is in the centre, the gores at the edge recede into shadow
  const edges = [-1, -.9, -.64, -.23, .23, .64, .9, 1];
  for (let i = 0; i < 7; i++) {
    const a = edges[i], b = edges[i + 1], m = Math.abs(a + b) / 2, g = c.createLinearGradient(0, .42 * R, 0, 2.2 * R), t = m * (a + b > 0 ? .55 : .8), tone = (p: number) => mix(mix(light, color, p), dark, t * .8);
    g.addColorStop(0, mix(tone(1), dark, .55)); g.addColorStop(.28, tone(.75)); g.addColorStop(.52, tone(.15)); g.addColorStop(.75, tone(.7)); g.addColorStop(1, mix(tone(1), dark, .6));
    c.fillStyle = g; c.beginPath(); c.moveTo(.26 * R * a, .42 * R); side(a); side(b, true); c.closePath(); c.fill(); c.strokeStyle = g; c.lineWidth = .4; c.stroke();
  }
  c.strokeStyle = alpha(mix(color, '#1E0804', .7), .62); c.lineWidth = Math.max(.5, R * .028); for (const f of edges) { c.beginPath(); c.moveTo(.26 * R * f, .42 * R); side(f); c.stroke(); }
  // cap and base of turned wood, lined with gold
  for (const [y, l, h] of [[.32, .33, .13], [2.17, .3, .13]]) {
    const g = c.createLinearGradient(-l * R, 0, l * R, 0); g.addColorStop(0, '#2A130C'); g.addColorStop(.68, '#7A4527'); g.addColorStop(1, wood);
    c.fillStyle = g; c.beginPath(); c.roundRect(-l * R, y * R, 2 * l * R, h * R, R * .04); c.fill(); c.fillStyle = gold; c.fillRect(-l * R, (y + h * .4) * R, 2 * l * R, R * .03);
  }
  c.restore();
}

/** The right-hand panel: a sprig of mai from the South on điều paper, facing the branch of đào from the North. */
export function maiPanel(c: Ctx, w: number, h: number) {
  brass(c, -5, -5, w + 10, h + 10, { radius: 2 });
  paper(c, w, h, { tint: '#9C2A1C', seed: 6, age: .1 });
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  const o = c.createLinearGradient(w, 0, 0, h); o.addColorStop(0, 'rgba(255,170,110,.16)'); o.addColorStop(1, 'rgba(50,8,4,.34)'); c.fillStyle = o; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(226,180,96,.6)'; c.lineWidth = Math.max(.6, w * .012); c.strokeRect(w * .07, w * .07, w * .86, h - w * .14);
  c.translate(w * .4, h * 1.01); c.rotate(-Math.PI / 2 + .06); branch(c, 'mai', h * .84, { seed: 9, flowers: 5, spread: .5, size: .85 });
  c.restore();
}
