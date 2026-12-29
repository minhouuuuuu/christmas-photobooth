// Pattern backgrounds: a plain colour, then a regular sprinkle. Everything is traced in canvas units, so identical on screen and in the export.
import { inSeason, SEASON, type Season } from '@/config';
import { reduced } from '@/lib/image';
import { cementTile } from '@/lib/skins/skins';
import type { SilhouetteId } from './silhouettes';

type C = CanvasRenderingContext2D;
type Name = [vi: string, fr: string, en: string];
type Images = Map<string, HTMLImageElement | HTMLCanvasElement>;
/** `ink`: colour given to the stickers laid on this pattern. */
export type Pattern = { season?: Season; name: Name; background: string; ink: string; scattering?: { ref: SilhouetteId; color: string; size: number; step: number; angle?: number }[]; trace?: (c: C, W: number, H: number) => void };

const cream = '#F6F2E6', red = '#9A2F22', fir = '#2F4634', blue = '#3A5C9B', pink = '#EDB9BE', night = '#1E2B4A', sky = '#B8CBDD', gold = '#D8B25A', beige = '#E9DCC3';

/** Gingham: two series of translucent bands, darker where they cross. */
const gingham = (color: string, n = 14) => (c: C, W: number, H: number) => {
  const p = W / n; c.fillStyle = color; c.globalAlpha = 0.48;
  for (let x = 0; x < n; x += 2) c.fillRect(x * p, 0, p, H);
  for (let y = 0; y * p < H; y += 2) c.fillRect(0, y * p, W, p);
  c.globalAlpha = 1;
};
const stripes = (color: string, n: number, part = 0.5) => (c: C, W: number, H: number) => { const p = W / n; c.fillStyle = color; for (let i = 0; i < n; i++) c.fillRect(i * p + (p * (1 - part)) / 2, 0, p * part, H); };
const peppermint = (color: string, n: number) => (c: C, W: number, H: number) => { const p = W / n; c.save(); c.rotate(-Math.PI / 4); c.fillStyle = color; for (let x = -H; x < W + H; x += p) c.fillRect(x, 0, p / 2, W + H); c.restore(); };
const dots = (color: string, n: number, r: number) => (c: C, W: number, H: number) => { const p = W / n; c.fillStyle = color; c.beginPath(); for (let j = 0; j * p * 0.5 < H + p; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 1 : 0.5)) * p, y = j * p * 0.5; c.moveTo(x + p * r, y); c.arc(x, y, p * r, 0, 7); } c.fill(); };
const checkerboard = (color: string, n: number) => (c: C, W: number, H: number) => { const p = W / n; c.fillStyle = color; for (let y = 0; y * p < H; y++) for (let x = y % 2; x < n; x += 2) c.fillRect(x * p, y * p, p, p); };
let floorTile: HTMLCanvasElement | null = null;

// ---------- Tết: printed flat, as if stamped ----------
const son = '#A3281E', diep = '#F4EBD6', dao = '#E9A0AC', daoHeart = '#C64A63', mai = '#E9B23C', maiHeart = '#A85F1B', la = '#7C8F55', cham = '#2C4460', wood = '#5A3527';
const place = (c: C, x: number, y: number, a: number, e: number, f: () => void) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(e, e); f(); c.restore(); };
const P = (d: string) => () => (P.seen[d] ??= new Path2D(d)); P.seen = {} as Record<string, Path2D>;      // Path2D does not exist in server rendering
/** Repeats a cell `nx` times per width; `dy`: height over width. Overflows by one cell, so that nothing is cut off sharply. */
const stitches = (c: C, W: number, H: number, nx: number, dy: number, f: (i: number, j: number) => void) => { const p = W / nx, n = H / (p * dy); for (let j = -1; j < n + 1; j++) for (let i = -1; i <= nx; i++) { c.save(); c.translate(i * p, j * p * dy); c.scale(p / 100, p / 100); f(i, j); c.restore(); } };

const MAI_PETAL = P('M0 -1C-10 -7 -17 -17 -15 -29C-13 -39 -5 -42 0 -40C5 -42 13 -39 15 -29C17 -17 10 -7 0 -1Z'), DAO_PETAL = P('M0 -1C-9 -8 -17 -18 -15 -29C-13 -37 -5 -40 0 -42C5 -40 13 -37 15 -29C17 -18 9 -8 0 -1Z'), LEAF = P('M0 0C-6 -9 -6 -22 0 -33C6 -22 6 -9 0 0Z'), DROP = P('M0 6C-7 4 -9 -5 0 -13C9 -5 7 4 0 6Z');
/** Five-petal flower, radius 42. A thin line separates the petals; the heart is made of fine stamens. */
function printedFlower(c: C, petal: () => Path2D, color: string, heart: string, rule: string) {
  c.lineJoin = c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { c.save(); c.rotate((i * 2 * Math.PI) / 5); c.fillStyle = color; c.fill(petal()); c.strokeStyle = rule; c.lineWidth = 1.5; c.stroke(petal()); c.restore(); }
  c.strokeStyle = c.fillStyle = heart; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i < 15; i++) { const a = (i * 2 * Math.PI) / 15 + 0.2, l = i % 2 ? 13 : 18; c.moveTo(0, 0); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); } c.stroke();
  c.beginPath(); for (let i = 0; i < 15; i++) { const a = (i * 2 * Math.PI) / 15 + 0.2, l = i % 2 ? 13 : 18; c.moveTo(Math.cos(a) * l, Math.sin(a) * l); c.arc(Math.cos(a) * l, Math.sin(a) * l, 1.9, 0, 7); } c.arc(0, 0, 4, 0, 7); c.fill();
}
const maiFlower = (c: C, rule = son) => printedFlower(c, MAI_PETAL, mai, maiHeart, rule);
const daoFlower = (c: C) => printedFlower(c, DAO_PETAL, dao, daoHeart, '#F9E9E2');
const printedLeaf = (c: C, x: number, y: number, a: number, e: number, color = la) => place(c, x, y, a, e, () => { c.fillStyle = color; c.fill(LEAF()); });
const bud = (c: C, x: number, y: number, a: number, e: number, color: string, calyx: string) => place(c, x, y, a, e, () => { c.fillStyle = color; c.fill(DROP()); c.fillStyle = calyx; c.beginPath(); c.arc(0, 5, 3.6, 0, Math.PI); c.fill(); });

function maiRoi(c: C, W: number, H: number) {
  stitches(c, W, H, 3, 1.04, (_, j) => {
    const d = j & 1 ? 50 : 0;
    place(c, 27 + d, 30, 0.2, 0.52, () => { printedLeaf(c, 26, 24, 2.2, 0.8); printedLeaf(c, 34, 12, 1.7, 0.62); maiFlower(c); });
    place(c, 71 + d, 76, -0.5, 0.34, () => maiFlower(c));
    bud(c, 74 + d, 32, 0.6, 0.62, mai, la); bud(c, 28 + d, 84, -0.7, 0.5, mai, la);
    c.fillStyle = mai; for (const [x, y, r] of [[52, 60, 1.3], [92, 55, 1.1], [50, 100, 1.2]]) { c.beginPath(); c.arc(x + d, y, r, 0, 7); c.fill(); }
  });
}
const BRANCH = P('M-58 34C-44 30 -36 20 -25 17C-15 15 -8 19 3 12C14 5 18 -9 31 -14C40 -18 48 -17 58 -27'), SPRIG = P('M-24 17C-18 6 -21 -6 -11 -17M8 8C18 14 28 12 38 19');
const twig = (c: C) => {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = wood; c.lineWidth = 3.4; c.stroke(BRANCH()); c.lineWidth = 2; c.stroke(SPRIG());
  printedLeaf(c, 44, -19, 0.1, 0.5); printedLeaf(c, 50, -22, 1.5, 0.45); printedLeaf(c, -38, 25, -0.5, 0.45); printedLeaf(c, 30, 14, 2.3, 0.42);
  bud(c, 60, -31, 0.7, 0.72, dao, wood); bud(c, 41, 21, 1.9, 0.66, daoHeart, wood); bud(c, -44, 21, -0.6, 0.55, daoHeart, wood);
  place(c, -10, -21, 0.3, 0.4, () => daoFlower(c)); place(c, 25, -13, -0.2, 0.5, () => daoFlower(c)); place(c, -14, 20, 0.7, 0.44, () => daoFlower(c));
};
const daoRoi = (c: C, W: number, H: number) => stitches(c, W, H, 2, 0.7, (_, j) => { const d = j & 1 ? 50 : 0; place(c, 30 + d, 38, -0.12, 0.6, () => twig(c)); c.fillStyle = dao; for (const [x, y, a] of [[78, 30, 0.6], [84, 52, 2.1], [70, 66, 4]]) place(c, x + d, y, a, 0.1, () => c.fill(DAO_PETAL())); });

/** Bánh chưng seen from above: folded lá dong leaf, four lạt ties crossing two by two. */
function banhChung(c: C, W: number, H: number) {
  stitches(c, W, H, 6, 1, (i, j) => {
    if ((i + j) & 1) return;
    c.save(); c.beginPath(); c.roundRect(4, 4, 92, 92, 9); c.fillStyle = '#768B5C'; c.fill(); c.clip();
    c.fillStyle = '#829766'; c.beginPath(); c.moveTo(0, 0); c.lineTo(100, 0); c.lineTo(0, 100); c.fill();
    c.strokeStyle = '#667B4E'; c.lineWidth = 1.2; c.beginPath(); for (let k = -5; k < 12; k++) { c.moveTo(k * 11, 0); c.lineTo(k * 11 + 34, 100); } c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(100, 0); c.lineTo(0, 100); c.stroke(); c.restore();
    const lat = (x: number, vertical: boolean, from = 2, l = 96) => { const r = (a: number, b: number, w: number, h: number) => (vertical ? c.fillRect(a, b, w, h) : c.fillRect(b, a, h, w)); c.fillStyle = 'rgba(48,62,34,.35)'; r(x - 4, from, 9.4, l); c.fillStyle = '#EBD9A6'; r(x - 4, from, 7.6, l); c.fillStyle = '#C9AE6E'; r(x - 0.7, from, 1, l); };
    for (const y of [33, 67]) lat(y, false); for (const x of [33, 67]) lat(x, true); lat(33, false, 58, 18); lat(67, false, 24, 18);      // over, under: the tie is woven
  });
}

const PEONY = P('M0 -4C-13 -10 -19 -24 -12 -34C-9 -39 -4 -38 0 -34C4 -38 9 -39 12 -34C19 -24 13 -10 0 -4Z');
/** Chiếu cói: stencilled flowers on the sedge, then the weave on top, which eats the ink a little. */
function chieu(c: C, W: number, H: number) {
  const red = '#B5402E', green = '#6F8450';
  stitches(c, W, H, 2, 0.8, (i, j) => {
    // nothing touches the selvedges: a mat has its flowers whole
    const d = j & 1 ? 50 : 0, inside = (x: number) => i * 100 + x > 20 && i * 100 + x < 180;
    if (inside(50 + d)) place(c, 50 + d, 40, 0, 0.62, () => {
      for (let i = 0; i < 4; i++) { c.save(); c.rotate(Math.PI / 4 + (i * Math.PI) / 2); printedLeaf(c, -5, -27, -0.45, 0.8, green); printedLeaf(c, 5, -27, 0.45, 0.8, green); c.restore(); }
      c.fillStyle = red; for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * Math.PI) / 4); c.fill(PEONY()); c.restore(); }
      c.fillStyle = '#E8D7A8'; for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * Math.PI) / 4); c.beginPath(); c.ellipse(0, -23, 2, 6.5, 0, 0, 7); c.fill(); c.restore(); }
      c.beginPath(); c.arc(0, 0, 9.5, 0, 7); c.fill(); c.fillStyle = red; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill();
    });
    if (inside(100 + d)) place(c, 100 + d, 40, 0, 0.22, () => { c.fillStyle = red; for (let i = 0; i < 4; i++) { c.save(); c.rotate((i * Math.PI) / 2); c.fill(PEONY()); c.restore(); } });
  });
  const u = W / 100; for (const [x, l, k] of [[1.2, 1.5, red], [3.5, 0.6, green], [4.9, 0.6, red]] as [number, number, string][]) { c.fillStyle = k; c.fillRect(x * u, 0, l * u, H); c.fillRect((100 - x - l) * u, 0, l * u, H); }
  const p = W / 170; c.fillStyle = 'rgba(110,78,28,.17)'; for (let y = 0; y * p < H; y++) c.fillRect(0, y * p, W, p * 0.34); c.fillStyle = 'rgba(255,248,220,.2)'; for (let y = 0; y * p < H; y++) c.fillRect(0, (y + 0.45) * p, W, p * 0.3);
  c.fillStyle = 'rgba(110,78,28,.14)'; const q = W / 44; for (let x = 0; x < 44; x++) for (let y = x & 1; y * p < H; y += 2) c.fillRect((x + 0.5) * q, y * p, p * 0.7, p);
}

/** A curl: it first follows the edge of the cloud, then winds in. */
const scroll = (r: number, turns: number, a0: number, direction: number) => { let d = ''; for (let i = 0; i <= 96; i++) { const t = i / 96, a = a0 + direction * t * turns * 6.283, q = r * (1 - 0.86 * Math.max(0, (t * turns - 0.6) / (turns - 0.6))); d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(2)} ${(Math.sin(a) * q).toFixed(2)}`; } return P(d); };
const SCROLLS = [scroll(1, 1.55, Math.PI * 0.5, 1), scroll(1, 1.55, Math.PI * 0.5, -1)], TRAIL = P('M-44 21C-26 27 8 25 30 20C48 16 62 24 84 17M-22 29C2 33 26 30 42 26C52 24 60 27 68 25');
/** Scrolled cloud, as on the carved wood of a đình: three curls and a trail. */
const dinhCloud = (c: C, background: string, light: string, line: string) => {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = 2.1; c.stroke(TRAIL());
  for (const [x, y, r, s] of [[4, -12, 21, 0], [-26, 5, 17, 1], [30, 5, 15, 0], [3, 11, 13, 1]]) { c.fillStyle = light; c.strokeStyle = background; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.fill(); c.save(); c.translate(x, y); c.scale(r, r); c.strokeStyle = line; c.lineWidth = 2.1 / r; c.stroke(SCROLLS[s]()); c.restore(); }
};
const clouds = (c: C, W: number, H: number) => stitches(c, W, H, 2.5, 0.56, (_, j) => place(c, 30 + (j & 1 ? 50 : 0), 30, 0, 0.56, () => { if (j & 1) c.scale(-1, 1); dinhCloud(c, cham, '#36506E', '#B9C3C0'); }));

const envelope = (c: C) => {
  c.fillStyle = 'rgba(126,29,20,.16)'; c.beginPath(); c.roundRect(-18, -29, 40, 62, 3); c.fill(); c.fillStyle = '#B3392A'; c.beginPath(); c.roundRect(-20, -31, 40, 62, 3); c.fill();
  c.fillStyle = '#9A2A1E'; c.beginPath(); c.moveTo(-20, -28); c.quadraticCurveTo(-20, -31, -17, -31); c.lineTo(17, -31); c.quadraticCurveTo(20, -31, 20, -28); c.lineTo(20, -21); c.quadraticCurveTo(0, -7, -20, -21); c.fill();
  c.strokeStyle = mai; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-20, -21); c.quadraticCurveTo(0, -7, 20, -21); c.stroke(); c.beginPath(); c.moveTo(-15, 24); c.lineTo(15, 24); c.stroke();
  place(c, 0, 6, 0.1, 0.27, () => maiFlower(c, '#B3392A'));
};
const phongBao = (c: C, W: number, H: number) => stitches(c, W, H, 3, 0.94, (_, j) => { const d = j & 1 ? 50 : 0; place(c, 28 + d, 52, j & 1 ? 0.22 : -0.2, 0.86, () => envelope(c)); c.fillStyle = dao; for (const [x, y, a] of [[76, 32, 0.5], [82, 72, 2.4]]) place(c, x + d, y, a, 0.2, () => c.fill(DAO_PETAL())); });

const M = {
  'mai-do': { season: 'tet', name: ['Hoa mai', 'Fleurs d’abricotier', 'Apricot blossoms'], background: son, ink: diep, trace: maiRoi },
  'dao-diep': { season: 'tet', name: ['Cành đào', 'Branches de pêcher', 'Peach branches'], background: diep, ink: son, trace: daoRoi },
  'phong-bao': { season: 'tet', name: ['Bao lì xì', 'Enveloppes de vœux', 'Lucky envelopes'], background: '#F6DDD6', ink: cham, trace: phongBao },
  'banh-chung': { season: 'tet', name: ['Bánh chưng', 'Gâteaux de riz', 'Rice cakes'], background: diep, ink: son, trace: banhChung },
  'chieu-coi': { season: 'tet', name: ['Chiếu cói', 'Natte fleurie', 'Woven mat'], background: '#E8D7A8', ink: cham, trace: chieu },
  'may-cham': { season: 'tet', name: ['Mây cuộn', 'Nuages', 'Clouds'], background: cham, ink: diep, trace: clouds },
  'caro-do': { name: ['Caro đỏ', 'Vichy rouge', 'Red gingham'], background: cream, ink: fir, trace: gingham(red) },
  'caro-hong': { name: ['Caro hồng', 'Vichy rose', 'Pink gingham'], background: '#FBF3EE', ink: red, trace: gingham('#DE8E98') },
  'caro-xanh': { name: ['Caro xanh lá', 'Vichy vert', 'Green gingham'], background: cream, ink: red, trace: gingham('#5E7C56') },
  'caro-lam': { name: ['Caro xanh lam', 'Vichy bleu', 'Blue gingham'], background: '#F4F5F1', ink: red, trace: gingham('#5E83B8') },
  'no-do': { name: ['Nơ đỏ', 'Nœuds rouges', 'Red bows'], background: pink, ink: blue, scattering: [{ ref: 'no', color: red, size: 0.085, step: 0.2, angle: -0.12 }] },
  'no-xanh': { name: ['Nơ xanh', 'Nœuds bleus', 'Blue bows'], background: '#EEF1EF', ink: red, scattering: [{ ref: 'no-manh', color: blue, size: 0.09, step: 0.2, angle: 0.1 }] },
  'tim-do': { name: ['Tim đỏ', 'Cœurs rouges', 'Red hearts'], background: cream, ink: blue, scattering: [{ ref: 'tim', color: red, size: 0.05, step: 0.142 }] },
  'tim-hong': { name: ['Tim ren', 'Cœurs de dentelle', 'Lace hearts'], background: red, ink: cream, scattering: [{ ref: 'tim-ren', color: pink, size: 0.115, step: 0.22, angle: 0.12 }] },
  'cuc-lam': { name: ['Cúc họa mi', 'Marguerites', 'Daisies'], background: sky, ink: blue, scattering: [{ ref: 'cuc-hoa-mi', color: '#FFFFFF', size: 0.095, step: 0.2 }] },
  'hoa-dao': { name: ['Hoa đào', 'Fleurs de pêcher', 'Peach blossoms'], background: '#F7DFDD', ink: blue, scattering: [{ ref: 'hoa-dao', color: '#D9727F', size: 0.088, step: 0.2, angle: 0.3 }] },
  cherry: { name: ['Cherry', 'Cerises', 'Cherries'], background: '#FBF3EE', ink: fir, scattering: [{ ref: 'cherry', color: red, size: 0.075, step: 0.182, angle: -0.1 }] },
  'cham-bi': { name: ['Chấm bi', 'Pois', 'Polka dots'], background: red, ink: cream, trace: dots(cream, 11, 0.13) },
  'keo-soc': { season: 'christmas', name: ['Sọc kẹo', 'Sucre d’orge', 'Candy stripes'], background: cream, ink: fir, trace: peppermint('#B8372B', 9) },
  'soc-lam': { name: ['Sọc xanh', 'Rayures bleues', 'Blue stripes'], background: '#F4F5F1', ink: red, trace: stripes(blue, 17, 0.42) },
  'ban-co': { name: ['Bàn cờ', 'Damier', 'Checkerboard'], background: cream, ink: red, trace: checkerboard('#3B2A22', 10) },
  'ban-co-hong': { name: ['Bàn cờ hồng', 'Damier rose', 'Pink checkerboard'], background: '#FBEFEA', ink: blue, trace: checkerboard('#E3A0A8', 10) },
  'sao-dem': { name: ['Trời sao', 'Nuit étoilée', 'Starry night'], background: night, ink: cream, scattering: [{ ref: 'lap-lanh', color: gold, size: 0.052, step: 0.182 }] },
  tuyet: { season: 'christmas', name: ['Bông tuyết', 'Flocons', 'Snowflakes'], background: '#7E9CC0', ink: night, scattering: [{ ref: 'bong-tuyet', color: '#FFFFFF', size: 0.085, step: 0.182, angle: 0.2 }] },
  'cay-thong': { season: 'christmas', name: ['Rừng thông', 'Sapins', 'Fir trees'], background: '#E7ECDF', ink: red, scattering: [{ ref: 'cay-thong', color: fir, size: 0.08, step: 0.167 }] },
  'nhua-ruoi': { season: 'christmas', name: ['Lá ô rô', 'Houx', 'Holly'], background: fir, ink: cream, scattering: [{ ref: 'nhua-ruoi', color: beige, size: 0.09, step: 0.2, angle: 0.15 }] },
  'gau-bong': { name: ['Gấu bông', 'Oursons', 'Teddies'], background: beige, ink: blue, scattering: [{ ref: 'gau', color: '#8A5A3C', size: 0.075, step: 0.182 }] },
  'gach-bong': { name: ['Gạch bông', 'Carreaux de ciment', 'Cement tiles'], background: '#D6D2BE', ink: cream, trace: (c, W, H) => { floorTile ??= cementTile(220); const p = W / 6; for (let y = 0; y * p < H; y++) for (let x = 0; x < 6; x++) c.drawImage(floorTile, x * p - 0.4, y * p - 0.4, p + 0.8, p + 0.8); } },
} satisfies Record<string, Pattern>;

export type PatternId = keyof typeof M;
export const PATTERNS: Record<PatternId, Pattern> = M;
export const PATTERN_IDS = Object.keys(M) as PatternId[];
/** The season's choice, in order. Without a list, everything that does not belong to another season. A pattern missing from here stays valid in a composition. */
const PICKS: Partial<Record<Season, PatternId[]>> = { tet: ['mai-do', 'dao-diep', 'phong-bao', 'banh-chung', 'chieu-coi', 'may-cham', 'gach-bong', 'caro-do', 'caro-hong', 'cham-bi', 'tim-do', 'no-do'] };
export const SHOWN_PATTERNS = PICKS[SEASON] ?? PATTERN_IDS.filter((id) => inSeason(PATTERNS[id]));

/** Plain colour and staggered sprinkle. The silhouettes come from `images`, loaded by `prepare`. */
export function drawPattern(c: C, id: PatternId, images: Images, W: number, H: number) {
  const m = PATTERNS[id]; c.save(); c.fillStyle = m.background; c.fillRect(0, 0, W, H); m.trace?.(c, W, H);
  for (const s of m.scattering ?? []) {
    const p = s.step * W, w = s.size * W, big = images.get(silhouetteKey(s.ref, s.color)); if (!big) continue; const im = reduced(big, w), h = (w * im.height) / im.width;
    for (let j = 0; j * p * 0.5 < H + p; j++) for (let i = -1; i * p < W + p; i++) { c.save(); c.translate((i + (j % 2 ? 1 : 0.5)) * p, j * p * 0.5); c.rotate((s.angle ?? 0) * (j % 2 ? -1 : 1)); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
  }
  c.restore();
}
export const silhouetteKey = (ref: string, color: string) => `s:${ref}:${color.toLowerCase()}`;
