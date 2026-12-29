// Stickers: silhouettes in a single colour, drawn for the project. Details are carved out, never added in a second shade.
// Each drawing fits in a 100 × 100 box (or w × h); fillStyle and strokeStyle already carry the colour.
import { SEASON, type Season } from '@/config';
import { setFont } from '@/lib/font';

type C = CanvasRenderingContext2D;
export type Group = 'hoa' | 'tim' | 'no' | 'xinh' | 'kep' | 'christmas' | 'tet' | 'viet';
export type Silhouette = { group: Group; name: [vi: string, fr: string, en: string]; w?: number; h?: number; draw: (c: C) => void };

// ---------- tools ----------
const full = (c: C, d: string) => c.fill(new Path2D(d));
const stroke = (c: C, d: string, l: number) => { c.lineWidth = l; c.stroke(new Path2D(d)); };
/** Solid shape with corners softened by `r`. */
const soft = (c: C, d: string, r: number) => { const p = new Path2D(d); c.fill(p); c.lineWidth = 2 * r; c.stroke(p); };
const circle = (c: C, x: number, y: number, r: number, ry = r, a = 0) => { c.beginPath(); c.ellipse(x, y, r, ry, a, 0, 7); c.fill(); };
const at = (c: C, x: number, y: number, a: number, e: number, f: () => void, ey = e) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(e, ey); f(); c.restore(); };
const around = (c: C, n: number, x: number, y: number, f: (i: number) => void, a0 = 0) => { for (let i = 0; i < n; i++) at(c, x, y, a0 + (i * 2 * Math.PI) / n, 1, () => f(i)); };
const carve = (c: C, f: () => void) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.restore(); };
/** Lays one shape over another, separated by a carved line. */
const pose = (c: C, d: string, rule: number) => { carve(c, () => { const p = new Path2D(d); c.fill(p); c.lineWidth = 2 * rule; c.stroke(p); }); full(c, d); };
const mirror = (c: C, f: () => void, axis = 50) => { f(); c.save(); c.translate(2 * axis, 0); c.scale(-1, 1); f(); c.restore(); };

// ---------- shared shapes ----------
const HEART = 'M50 89C22 68 5 51 5 32C5 18 15 9 28 9C38 9 46 15 50 24C54 15 62 9 72 9C85 9 95 18 95 32C95 51 78 68 50 89Z';
const LEAFLET = 'M0 0C-10 -9 -21 -17 -21 -29C-21 -37 -15 -42 -9 -42C-4 -42 -1 -39 0 -35C1 -39 4 -42 9 -42C15 -42 21 -37 21 -29C21 -17 10 -9 0 0Z';
const LEAF = 'M0 0C-9 -8 -9 -20 0 -30C9 -20 9 -8 0 0Z';
const SPARKLE = 'M50 3C53 34 66 47 97 50C66 53 53 66 50 97C47 66 34 53 3 50C34 47 47 34 50 3Z';
const star = (R: number, r: number, n = 5, x = 50, y = 50) => { let d = ''; for (let i = 0; i < 2 * n; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(2)} ${(y + Math.sin(a) * q).toFixed(2)}`; } return `${d}Z`; };
const spiral = (x: number, y: number, r0: number, r1: number, turns: number, a0: number, direction = 1) => { let d = ''; const n = Math.ceil(turns * 40); for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + direction * t * turns * 2 * Math.PI, r = r0 + (r1 - r0) * t; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(2)} ${(y + Math.sin(a) * r).toFixed(2)}`; } return d; };
function daisy(c: C, x: number, y: number, R: number, n = 13) {
  around(c, n, x, y, () => full(c, `M0 ${-R * 0.3}C${-R * 0.13} ${-R * 0.45} ${-R * 0.2} ${-R * 0.8} ${-R * 0.12} ${-R * 0.96}Q${-R * 0.05} ${-R * 1.03} 0 ${-R * 0.95}Q${R * 0.05} ${-R * 1.03} ${R * 0.12} ${-R * 0.96}C${R * 0.2} ${-R * 0.8} ${R * 0.13} ${-R * 0.45} 0 ${-R * 0.3}Z`));
  circle(c, x, y, R * 0.25);
}
function floret(c: C, x: number, y: number, R: number, a = 0) { around(c, 5, x, y, () => circle(c, 0, -R * 0.56, R * 0.4, R * 0.46), a); circle(c, x, y, R * 0.4); carve(c, () => circle(c, x, y, R * 0.17)); }
function peachTree(c: C, x: number, y: number, R: number, a = 0) {
  at(c, x, y, a, R / 46, () => {
    around(c, 5, 0, 0, () => full(c, 'M0 -3C-14 -11 -23 -25 -17 -36C-13 -43 -5 -45 0 -48C5 -45 13 -43 17 -36C23 -25 14 -11 0 -3Z')); circle(c, 0, 0, 7);
    carve(c, () => { around(c, 10, 0, 0, (i) => { const L = i % 2 ? 15 : 21; stroke(c, `M0 -4V${-L}`, 1.3); circle(c, 0, -L, 2.1); }, Math.PI / 10); circle(c, 0, 0, 2.6); });
  });
}
/** A five-petal flower, carved out of a flat colour. */
const maiCreux = (c: C, x: number, y: number, R: number, a = 0) => { carve(c, () => around(c, 5, x, y, () => circle(c, 0, -R * 0.6, R * 0.36, R * 0.4), a)); circle(c, x, y, R * 0.2); };
const leaf = (c: C, x: number, y: number, a: number, e: number, vein = true) => at(c, x, y, a, e, () => { full(c, LEAF); if (vein) carve(c, () => stroke(c, 'M0 -3V-23', 1.3)); });
const closedEyes = (c: C, y: number, gap: number, r: number) => { for (const s of [-1, 1]) stroke(c, `M${50 + s * gap - r} ${y}Q${50 + s * gap} ${y + r * 1.1} ${50 + s * gap + r} ${y}`, 2.6); };
const loop = 'M48 41C36 24 17 15 9 21C3 27 4 53 11 59C20 62 37 55 48 48Z';

const S = {
  // ---------- hoa lá ----------
  'co-ba-la': { group: 'hoa', name: ['Cỏ ba lá', 'Trèfle', 'Clover'], draw: (c) => { stroke(c, 'M50 46C51 64 55 80 63 95', 4); around(c, 3, 50, 47, () => { c.translate(0, -2); full(c, LEAFLET); carve(c, () => stroke(c, 'M0 -7V-27', 1.6)); }); } },
  'co-bon-la': { group: 'hoa', name: ['Cỏ bốn lá', 'Trèfle à quatre feuilles', 'Four-leaf clover'], draw: (c) => { stroke(c, 'M50 46C52 66 48 82 38 94', 4); around(c, 4, 50, 45, () => { c.translate(0, -2.4); c.scale(1.02, 1.02); full(c, LEAFLET); carve(c, () => { stroke(c, 'M0 -7V-28', 1.6); }); }, Math.PI / 4); } },
  'hoa-dao': { group: 'hoa', name: ['Hoa đào', 'Fleur de pêcher', 'Peach blossom'], draw: (c) => peachTree(c, 50, 52, 48) },
  'hoa-mai': { group: 'hoa', name: ['Hoa mai', 'Fleur d’abricotier', 'Apricot blossom'], draw: (c) => {
    around(c, 5, 50, 52, () => { carve(c, () => circle(c, 0, -27, 19.6, 21.6)); circle(c, 0, -27, 18, 20); }); circle(c, 50, 52, 13);
    carve(c, () => { around(c, 12, 50, 52, () => circle(c, 0, -13.5, 1.9)); around(c, 5, 50, 52, () => stroke(c, 'M0 -22V-31', 1.4)); });
  } },
  'thuoc-duoc': { group: 'hoa', name: ['Thược dược', 'Dahlia', 'Dahlia'], draw: (c) => { for (const [n, L, l, a] of [[16, 47, 10, 0], [14, 35, 9, 0.2], [11, 24, 8, 0], [7, 14, 6, 0.3]]) around(c, n, 50, 50, () => pose(c, `M0 0C${-l} ${-L * 0.42} ${-l} ${-L * 0.8} 0 ${-L}C${l} ${-L * 0.8} ${l} ${-L * 0.42} 0 0Z`, 0.75), a); carve(c, () => circle(c, 50, 50, 5)); circle(c, 50, 50, 3.6); } },
  'cuc-hoa-mi': { group: 'hoa', name: ['Cúc họa mi', 'Marguerite', 'Daisy'], draw: (c) => { around(c, 15, 50, 50, () => full(c, 'M0 -14C-6 -22 -8.4 -38 -5.4 -46Q-2.6 -49.5 0 -45.5Q2.6 -49.5 5.4 -46C8.4 -38 6 -22 0 -14Z')); circle(c, 50, 50, 11.5); carve(c, () => { for (const [n, r] of [[9, 7.4], [4, 3]]) around(c, n, 50, 50, () => circle(c, 0, -r, 0.95)); }); } },
  'bo-cuc': { group: 'hoa', name: ['Bó cúc họa mi', 'Bouquet de marguerites', 'Bunch of daisies'], draw: (c) => {
    for (const d of ['M50 74C46 56 36 44 26 34', 'M50 74C50 56 51 40 52 22', 'M50 74C54 60 64 48 75 38', 'M50 74C44 62 34 58 20 58', 'M50 74C56 64 66 62 82 62']) stroke(c, d, 2);
    for (const [x, y, r] of [[26, 33, 16], [53, 19, 17], [76, 37, 15.5], [18, 60, 11], [83, 62, 11]]) { carve(c, () => circle(c, x, y, r + 1)); daisy(c, x, y, r); }
    leaf(c, 45, 62, -0.7, 0.55); leaf(c, 56, 62, 0.6, 0.6); stroke(c, 'M50 72L38 96M50 72L46 97M50 72L55 97M50 72L63 95', 2.2);
    carve(c, () => stroke(c, 'M42 74H59', 11)); soft(c, 'M46 72H54V77H46Z', 1.5); stroke(c, 'M47 74C38 66 32 70 34 75C36 80 42 78 47 75M53 74C62 66 68 70 66 75C64 80 58 78 53 75', 2.4);
  } },
  sen: { group: 'hoa', name: ['Hoa sen', 'Lotus', 'Lotus'], draw: (c) => {
    for (const [a, L, l] of [[1.28, 44, 9], [-1.28, 44, 9], [0.92, 53, 13], [-0.92, 53, 13], [0.48, 59, 15], [-0.48, 59, 15], [0, 63, 17]]) at(c, 50, 78, a, 1, () => pose(c, `M0 0C${-l * 1.3} ${-L * 0.24} ${-l * 1.1} ${-L * 0.68} 0 ${-L}C${l * 1.1} ${-L * 0.68} ${l * 1.3} ${-L * 0.24} 0 0Z`, 1.1));
    carve(c, () => stroke(c, 'M50 27V48M44 33C42 42 42 48 44 56M56 33C58 42 58 48 56 56', 1.3)); stroke(c, 'M20 87C32 92 42 84 50 88C58 92 68 84 80 88', 3);
  } },
  tulip: { group: 'hoa', name: ['Tulip', 'Tulipe', 'Tulip'], draw: (c) => { full(c, 'M50 46C35 47 30 34 33 9C38 12 42 16 44 20C46 14 48 9 50 5C52 9 54 14 56 20C58 16 62 12 67 9C70 34 65 47 50 46Z'); carve(c, () => stroke(c, 'M44 20C42 28 43 36 47 42M56 20C58 28 57 36 53 42', 1.4)); stroke(c, 'M50 44V96', 3.2); full(c, 'M50 95C32 88 24 70 27 50C40 60 49 76 50 95Z'); full(c, 'M50 95C51 80 58 66 74 57C74 74 66 88 50 95Z'); } },
  'linh-lan': { group: 'hoa', name: ['Linh lan', 'Muguet', 'Lily of the valley'], draw: (c) => {
    full(c, 'M43 96C17 80 9 46 24 12C42 34 51 66 43 96Z'); carve(c, () => stroke(c, 'M41 88C32 66 26 46 25 24', 1.4)); stroke(c, 'M46 96C46 62 54 26 88 16', 2.6);
    for (const [x, y, e] of [[53, 53, 1.25], [57, 41, 1.2], [63, 31, 1.1], [71, 24, 1], [79, 19.5, 0.86], [87, 17, 0.7]]) { stroke(c, `M${x} ${y}Q${x + 5} ${y - 1} ${x + 6} ${y + 5}`, 1.4); at(c, x + 6, y + 12 * e, -0.12, e, () => { full(c, 'M-5.4 2C-6.4 -8.5 6.4 -8.5 5.4 2L7.6 5L3.6 4.2L0 6.8L-3.6 4.2L-7.6 5Z'); }); }
  } },
  'oai-huong': { group: 'hoa', name: ['Oải hương', 'Lavande', 'Lavender'], draw: (c) => { for (const [d, x0, y0, x1, y1] of [['M49 97C46 78 36 60 27 40', 33, 52, 19, 14], ['M50 97C50 74 50 60 50 40', 50, 48, 50, 5], ['M51 97C54 78 64 60 73 40', 67, 52, 81, 14]] as [string, number, number, number, number][]) { stroke(c, d, 1.9); const a = Math.atan2(x1 - x0, y0 - y1); for (let i = 0; i < 7; i++) { const t = i / 6, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, e = 1 - t * 0.5; at(c, x, y, a, e, () => { circle(c, -4.2, 0, 2.7, 4.4, -0.55); circle(c, 4.2, 0, 2.7, 4.4, 0.55); circle(c, 0, -1.6, 2.6, 4.4); }); } } } },
  'hoa-baby': { group: 'hoa', name: ['Hoa baby', 'Gypsophile', 'Baby’s breath'], draw: (c) => { const tip: [number, number, number][] = []; const br = (x: number, y: number, a: number, L: number, n: number) => { const X = x + Math.sin(a) * L, Y = y - Math.cos(a) * L; stroke(c, `M${x} ${y}L${X} ${Y}`, 0.9 + n * 0.45); if (!n) { tip.push([X, Y, a]); return; } br(X, Y, a - 0.42 - n * 0.03, L * 0.74, n - 1); br(X, Y, a + 0.36 + n * 0.05, L * 0.78, n - 1); if (n === 3) br(X, Y, a, L * 0.86, n - 2); }; stroke(c, 'M50 97V70', 2.6); br(50, 72, 0, 22, 4); for (const [x, y, a] of tip) floret(c, x, y, 4.8, a); } },
  'duong-xi': { group: 'hoa', name: ['Dương xỉ', 'Fougère', 'Fern'], draw: (c) => { stroke(c, 'M46 97C46 66 50 36 60 5', 2.2); for (let i = 0; i < 17; i++) { const t = i / 16, y = 84 - t * 76, x = 46 + 14 * Math.pow(t, 1.7), L = 27 * (1 - t) * Math.min(1, 0.55 + t * 3) + 4, k = 0.24 * t; for (const s of [-1, 1]) at(c, x, y, s * (1.15 - t * 0.5) + k, 1, () => full(c, `M0 0C${-3.1} ${-L * 0.3} ${-2.4} ${-L * 0.75} 0 ${-L}C${2.4} ${-L * 0.75} ${3.1} ${-L * 0.3} 0 0Z`)); } } },
  'canh-la': { group: 'hoa', name: ['Cành lá', 'Rameau d’eucalyptus', 'Leafy branch'], draw: (c) => { stroke(c, 'M42 97C42 70 46 40 59 14', 2.4); for (const [x, y, a, e] of [[42, 80, -1.25, 0.98], [42, 76, 1.2, 0.98], [44, 60, -1.1, 0.94], [45, 55, 1.2, 0.92], [48, 41, -1, 0.82], [50, 36, 1.2, 0.78], [54, 23, -0.8, 0.66], [57, 18, 1.25, 0.58], [59.4, 14, 0.25, 0.4]]) at(c, x, y, a, e, () => { full(c, 'M0 0C-15 -8 -15 -26 0 -32C15 -26 15 -8 0 0Z'); carve(c, () => stroke(c, 'M0 -4V-22', 1.6)); }); } },
  'hoa-hong': { group: 'hoa', name: ['Hoa hồng', 'Rose', 'Rose'], draw: (c) => {
    stroke(c, 'M50 52C50 68 47 82 42 97', 3.2); leaf(c, 49, 74, 1.05, 1.02); leaf(c, 47, 84, -1.05, 0.98);
    full(c, 'M50 57C35 57 23 48 23 34C23 26 26 21 31 18C32 11 41 5 50 6C59 4 69 10 70 18C75 21 78 27 77 35C76 48 65 57 50 57Z');
    carve(c, () => { stroke(c, 'M31 18C31 34 40 45 54 44C66 43 71 33 70 19', 1.7); stroke(c, 'M38 18C37 30 44 37 52 36C61 35 64 27 62 18', 1.7); stroke(c, 'M44 19C44 26 48 29 52 28C56 27 57 22 54 19C51 17 48 19 49 22', 1.7); stroke(c, 'M26 38C32 48 40 52 50 52M75 38C72 45 67 50 60 52', 1.5); });
  } },
  'canh-dao': { group: 'hoa', name: ['Cành đào', 'Branche de pêcher', 'Peach branch'], draw: (c) => { stroke(c, 'M7 95C22 84 30 72 42 62C54 52 66 46 92 10', 3.6); stroke(c, 'M42 62C40 48 34 38 24 28M62 46C72 48 82 46 93 40', 2.4); for (const [x, y, r, a] of [[38, 63, 18, 0.2], [66, 42, 16, 0.9], [23, 27, 13, 0.5]]) { carve(c, () => circle(c, x, y, r * 0.92)); peachTree(c, x, y, r, a); } for (const [x, y] of [[93, 9], [82, 23], [94, 40], [12, 90], [52, 27]]) circle(c, x, y, 3.8); stroke(c, 'M52 27C54 36 57 42 60 47', 1.8); } },

  // ---------- tim và sao ----------
  tim: { group: 'tim', name: ['Trái tim', 'Cœur', 'Heart'], draw: (c) => full(c, HEART) },
  'tim-doi': { group: 'tim', name: ['Hai trái tim', 'Deux cœurs', 'Two hearts'], draw: (c) => { at(c, 2, 6, -0.12, 0.66, () => full(c, HEART)); at(c, 42, 30, 0.18, 0.6, () => pose(c, HEART, 4)); } },
  'tim-ren': { group: 'tim', name: ['Tim ren', 'Cœur de dentelle', 'Lace heart'], draw: (c) => {
    const p: [number, number][] = [], q: [number, number][] = []; for (let i = 0; i < 720; i++) { const a = (i / 720) * 2 * Math.PI; q.push([16 * Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); }
    let L = 0; const cumulative = q.map((u, i) => (i ? (L += Math.hypot(u[0] - q[i - 1][0], u[1] - q[i - 1][1])) : 0)); for (let i = 0, k = 0; i < 26; i++) { while (cumulative[k] < (i / 26) * L) k++; p.push(q[k]); }
    const E = 2.42, d = (e: number) => q.filter((_, i) => i % 6 === 0).map(([x, y], i) => `${i ? 'L' : 'M'}${50 + x * e} ${47 + (y + 1) * e - 1 * e}`).join('') + 'Z';
    for (const [x, y] of p) circle(c, 50 + x * E, 47 + y * E, 5.4); full(c, d(E)); carve(c, () => { for (const [x, y] of p) circle(c, 50 + x * E, 47 + y * E, 1.9); stroke(c, d(1.98), 1.5); stroke(c, d(1.72), 0.9); });
  } },
  'tim-nho': { group: 'tim', name: ['Chùm tim', 'Pluie de cœurs', 'Little hearts'], draw: (c) => { for (const [x, y, e, a] of [[4, 34, 0.44, -0.3], [44, 4, 0.36, 0.15], [50, 48, 0.42, 0.28], [22, 78, 0.2, -0.1], [82, 38, 0.17, 0.4]]) at(c, x, y, a, e, () => full(c, HEART)); } },
  sao: { group: 'tim', name: ['Ngôi sao', 'Étoile', 'Star'], draw: (c) => full(c, star(49, 19.6, 5, 50, 53)) },
  'sao-tron': { group: 'tim', name: ['Sao mũm mĩm', 'Étoile ronde', 'Puffy star'], draw: (c) => soft(c, star(36, 22, 5, 50, 53), 9.5) },
  'lap-lanh': { group: 'tim', name: ['Lấp lánh', 'Éclat', 'Sparkle'], draw: (c) => full(c, SPARKLE) },
  'chum-lap-lanh': { group: 'tim', name: ['Chùm lấp lánh', 'Éclats', 'Sparkles'], draw: (c) => { at(c, 18, 24, 0, 0.74, () => full(c, SPARKLE)); at(c, 2, 4, 0, 0.34, () => full(c, SPARKLE)); at(c, 68, 2, 0, 0.26, () => full(c, SPARKLE)); } },
  trang: { group: 'tim', name: ['Trăng', 'Lune', 'Moon'], draw: (c) => { full(c, 'M62 6C38 6 14 25 14 52C14 78 36 95 60 94C70 94 79 90 85 84C58 84 42 68 42 46C42 28 50 14 62 6Z'); at(c, 60, 22, 0, 0.32, () => full(c, SPARKLE)); circle(c, 62, 64, 2.6); } },
  may: { group: 'tim', name: ['Mây', 'Nuage', 'Cloud'], h: 66, draw: (c) => { full(c, 'M20 60C9 60 3 52 3 44C3 35 10 28 19 28C21 14 33 5 46 6C57 6 66 13 69 23C71 22 73 22 75 22C88 22 97 31 97 42C97 53 88 60 78 60Z'); carve(c, () => stroke(c, 'M31 34C31 26 37 20 45 20M66 37C69 33 74 32 79 34', 2.6)); } },

  // ---------- nơ và ren ----------
  no: { group: 'no', name: ['Nơ', 'Nœud', 'Bow'], draw: (c) => { mirror(c, () => { full(c, 'M47 48C42 64 32 78 17 88L31 87L35 97C46 84 52 66 53 50Z'); carve(c, () => stroke(c, 'M46 57C42 68 36 77 28 85', 1.5)); }); mirror(c, () => { pose(c, loop, 1.2); carve(c, () => stroke(c, 'M46 43C36 34 26 30 17 31M46 47C36 48 26 51 19 50', 1.7)); }); carve(c, () => soft(c, 'M45 39H55V50H45Z', 5)); soft(c, 'M45 39H55V50H45Z', 3.4); } },
  'no-dai': { group: 'no', name: ['Nơ dây dài', 'Nœud à longs rubans', 'Long ribbon bow'], draw: (c) => {
    full(c, 'M46 30C36 44 40 56 33 68C29 76 24 84 22 95L30 90L36 98C38 84 46 74 47 60C48 48 50 40 52 30Z'); full(c, 'M54 30C64 42 58 52 65 64C70 72 76 78 79 90L70 87L65 95C62 82 54 74 53 60C52 48 50 40 48 30Z');
    carve(c, () => stroke(c, 'M50 33V70', 1.6)); at(c, 14, -4, 0, 0.72, () => mirror(c, () => { pose(c, loop, 1.6); carve(c, () => stroke(c, 'M46 43C36 34 26 30 17 31M46 47C36 48 26 51 19 50', 2.2)); })); carve(c, () => soft(c, 'M47 24H53V32H47Z', 4.4)); soft(c, 'M47 24H53V32H47Z', 2.8);
  } },
  'no-manh': { group: 'no', name: ['Nơ mảnh', 'Nœud au trait', 'Thin bow'], draw: (c) => { mirror(c, () => { stroke(c, 'M49 38C34 10 8 8 7 26C7 42 32 44 49 39', 3.4); stroke(c, 'M48 41C44 58 36 66 30 74C25 81 24 88 28 94', 3.4); }); carve(c, () => at(c, 38, 29, 0, 0.24, () => { c.lineWidth = 20; c.stroke(new Path2D(HEART)); })); at(c, 38, 29, 0, 0.24, () => full(c, HEART)); } },
  'no-buom': { group: 'no', name: ['Nơ bướm', 'Nœud papillon', 'Bow tie'], h: 60, draw: (c) => { mirror(c, () => { soft(c, 'M46 26C34 12 20 8 8 9C6 22 6 38 8 51C20 52 34 48 46 34Z', 2); carve(c, () => { stroke(c, 'M44 28C34 24 26 22 19 23M44 32C34 36 26 38 19 37', 1.8); }); }); carve(c, () => soft(c, 'M46 23H54V37H46Z', 5)); soft(c, 'M46 23H54V37H46Z', 3.4); } },
  'khan-ren': { group: 'no', name: ['Khăn ren', 'Napperon', 'Doily'], draw: (c) => {
    around(c, 20, 50, 50, () => circle(c, 0, -42.5, 6.6)); circle(c, 50, 50, 42);
    carve(c, () => { around(c, 20, 50, 50, () => circle(c, 0, -43, 2.5)); around(c, 20, 50, 50, () => circle(c, 0, -34.5, 2.7, 3.6), Math.PI / 20); c.lineWidth = 1.5; for (const r of [29, 12.5]) { c.beginPath(); c.arc(50, 50, r, 0, 7); c.stroke(); } around(c, 10, 50, 50, () => full(c, 'M0 -14.5C-4.4 -19 -4 -25 0 -27C4 -25 4.4 -19 0 -14.5Z')); around(c, 10, 50, 50, () => circle(c, 0, -25, 1.3), Math.PI / 10); around(c, 6, 50, 50, () => circle(c, 0, -7, 1.7, 2.8)); circle(c, 50, 50, 1.6); });
  } },
  'vien-ren': { group: 'no', name: ['Dải ren', 'Bande de dentelle', 'Lace trim'], w: 220, h: 44, draw: (c) => { c.fillRect(0, 4, 220, 17); for (let i = 0; i < 10; i++) circle(c, 11 + i * 22, 23, 11, 15); carve(c, () => { c.fillRect(0, 8.4, 220, 1.4); for (let i = 0; i < 20; i++) circle(c, 5.5 + i * 11, 14.4, 1.9); for (let i = 0; i < 10; i++) { const x = 11 + i * 22; around(c, 5, x, 25, () => circle(c, 0, -3.7, 1.5, 2.2), Math.PI); for (const a of [-1, -0.5, 0, 0.5, 1]) circle(c, x + Math.sin(a) * 8.3, 23 + Math.cos(a) * 11.8, 0.95); } for (let i = 1; i < 10; i++) circle(c, i * 22, 20.5, 1.5); }); } },
  xoan: { group: 'no', name: ['Vòng xoắn', 'Spirale', 'Spiral'], draw: (c) => stroke(c, spiral(50, 50, 2, 45, 3.1, 0.6), 4.6) },
  'xoan-doi': { group: 'no', name: ['Nét uốn', 'Volute', 'Scroll'], draw: (c) => { stroke(c, `${spiral(66, 25, 2, 18, 1.55, 2.6)}C82 48 15.8 48 15.8 75`, 3.6); stroke(c, spiral(34, 75, 2, 18.2, 1.55, -0.314), 3.6); at(c, 62, 52, 1.9, 0.5, () => full(c, LEAF)); at(c, 40, 50, -1.2, 0.5, () => full(c, LEAF)); } },

  // ---------- dễ thương ----------
  tho: { group: 'xinh', name: ['Thỏ con', 'Lapin', 'Bunny'], draw: (c) => { mirror(c, () => { full(c, 'M46 48C30 46 25 26 28 11C30 2 40 2 43 11C47 22 49 34 49 46Z'); carve(c, () => full(c, 'M41 38C35 32 33 21 34 14C35 10 38 10 39 14C41 21 42 30 41 38Z')); }); full(c, 'M50 38C74 38 86 52 86 68C86 86 71 96 50 96C29 96 14 86 14 68C14 52 26 38 50 38Z'); carve(c, () => { closedEyes(c, 66, 17, 5); full(c, 'M46.5 73H53.5L50 77.5Z'); stroke(c, 'M50 77V80M50 80Q46 85 42.5 81.5M50 80Q54 85 57.5 81.5', 2); circle(c, 25, 76, 4, 2.6); circle(c, 75, 76, 4, 2.6); }); } },
  meo: { group: 'xinh', name: ['Mèo con', 'Chat', 'Kitty'], draw: (c) => { soft(c, 'M16 14C24 18 32 25 37 31C45 29 55 29 63 31C68 25 76 18 84 14C88 28 90 40 89 56C88 78 72 88 50 88C28 88 12 78 11 56C10 40 12 28 16 14Z', 3.4); carve(c, () => { circle(c, 32, 55, 4.2, 5.4); circle(c, 68, 55, 4.2, 5.4); full(c, 'M46 62H54L50 67Z'); stroke(c, 'M50 66V69M50 69Q45 75 40.5 70.5M50 69Q55 75 59.5 70.5', 2.2); stroke(c, 'M11 61L23 63M11 71L23 69M89 61L77 63M89 71L77 69', 1.8); }); } },
  gau: { group: 'xinh', name: ['Gấu bông', 'Ourson', 'Teddy'], draw: (c) => { mirror(c, () => { circle(c, 22, 25, 16); carve(c, () => circle(c, 22, 25, 7.6)); }); carve(c, () => circle(c, 50, 55, 43.6, 39.6)); circle(c, 50, 55, 42, 38); carve(c, () => { circle(c, 33, 50, 3.6); circle(c, 67, 50, 3.6); c.lineWidth = 2; c.beginPath(); c.ellipse(50, 67, 15, 12, 0, 0, 7); c.stroke(); circle(c, 50, 62, 4.6, 3.2); stroke(c, 'M50 65V69M50 69Q46 74 42.5 70.5M50 69Q54 74 57.5 70.5', 2); }); } },
  canh: { group: 'xinh', name: ['Đôi cánh', 'Ailes', 'Wings'], h: 66, draw: (c) => mirror(c, () => { full(c, 'M47 30C42 14 26 3 4 5C3 12 6 17 10 20C6 24 9 31 16 33C13 39 19 45 26 44C26 51 33 56 40 52C46 49 49 40 47 30Z'); carve(c, () => stroke(c, 'M10 20C20 22 29 24 37 30M16 33C24 33 32 34 38 38M26 44C31 42 36 42 40 43', 1.8)); }) },
  so: { group: 'xinh', name: ['Vỏ sò', 'Coquillage', 'Seashell'], draw: (c) => { const n = 9, a = (i: number) => -1.62 + (i / n) * 3.24, R = (t: number) => 53 - 15 * Math.pow(Math.abs(t) / 1.62, 1.6), P = (t: number, r: number) => `${(50 + Math.sin(t) * r).toFixed(1)} ${(68 - Math.cos(t) * r).toFixed(1)}`; let d = `M42 86C30 84 18 78 ${P(a(0), R(a(0)))}`; for (let i = 0; i < n; i++) { const m = (a(i) + a(i + 1)) / 2; d += `Q${P(m, R(m) + 14)} ${P(a(i + 1), R(a(i + 1)))}`; } soft(c, `${d}C82 78 70 84 58 86Z`, 1.6); soft(c, 'M33 84C42 88 58 88 67 84L64 94H36Z', 2); carve(c, () => { for (let i = 1; i < n; i++) { const t = a(i); stroke(c, `M${50 + Math.sin(t) * 7} ${80 - Math.cos(t) * 6}Q${P(t * 0.86, R(t) * 0.55)} ${P(t, R(t) - 5)}`, 1.9); } stroke(c, 'M34 84.6C43 88 57 88 66 84.6', 1.7); }); } },
  buom: { group: 'xinh', name: ['Bươm bướm', 'Papillon', 'Butterfly'], draw: (c) => { mirror(c, () => { full(c, 'M48 48C42 26 26 10 9 12C1 14 4 38 14 47C20 53 34 54 48 51Z'); full(c, 'M48 53C34 54 20 58 17 69C14 82 24 92 33 88C42 84 47 68 48 53Z'); carve(c, () => { full(c, 'M39 42C33 30 24 22 15 21C13 28 17 38 23 42C28 45 34 45 39 42Z'); circle(c, 30, 71, 6.4, 8.6, 0.5); }); circle(c, 23, 32, 3.4, 4.6, -0.5); circle(c, 30, 71, 2.6, 4, 0.5); stroke(c, 'M49.6 38C47 28 43 20 38 16', 1.8); circle(c, 38, 15.6, 2.2); }); carve(c, () => stroke(c, 'M50 36V78', 8)); stroke(c, 'M50 39V77', 5); } },
  cherry: { group: 'xinh', name: ['Cherry', 'Cerises', 'Cherries'], draw: (c) => { stroke(c, 'M62 9C44 24 32 40 29 62M62 9C66 30 70 44 71 64', 3); full(c, 'M62 10C74 0 88 4 96 14C86 26 70 24 62 10Z'); carve(c, () => stroke(c, 'M67 11C75 11 82 13 88 15', 1.5)); for (const [x, y] of [[27, 75], [71, 78]]) { full(c, `M${x} ${y - 14}C${x + 12} ${y - 24} ${x + 23} ${y - 12} ${x + 20} ${y + 3}C${x + 17} ${y + 21} ${x - 17} ${y + 21} ${x - 20} ${y + 3}C${x - 23} ${y - 12} ${x - 12} ${y - 24} ${x} ${y - 14}Z`); carve(c, () => stroke(c, `M${x - 12} ${y + 2}C${x - 13} ${y - 5} ${x - 10} ${y - 9} ${x - 7} ${y - 10}`, 2.8)); } } },
  'hoa-cuoi': { group: 'xinh', name: ['Hoa cười', 'Fleur souriante', 'Smiling flower'], draw: (c) => { around(c, 7, 50, 50, () => circle(c, 0, -29, 17.6)); circle(c, 50, 50, 29); carve(c, () => { circle(c, 41, 45, 3.2, 4.6); circle(c, 59, 45, 3.2, 4.6); stroke(c, 'M37 55Q50 70 63 55', 3); }); } },
  'tra-sua': { group: 'xinh', name: ['Trà sữa', 'Thé aux perles', 'Bubble tea'], draw: (c) => { stroke(c, 'M54 30L62 4', 5.4); soft(c, 'M27 33C28 17 39 13 50 13C61 13 72 17 73 33Z', 1); carve(c, () => stroke(c, 'M20 35.5H80', 2)); soft(c, 'M24 38H76V41H24Z', 2); carve(c, () => stroke(c, 'M20 44.8H80', 1.8)); soft(c, 'M29 48H71L66 93H34Z', 2.6); carve(c, () => { stroke(c, 'M33 58C39 54 45 62 51 58C57 54 62 61 68 58', 2.2); for (const [x, y] of [[39, 88], [47, 89], [55, 88], [62, 86], [42, 80], [51, 81], [59, 79], [37, 74], [49, 72], [61, 71]]) circle(c, x, y, 3.1); }); } },

  // ---------- kẹp và ghim ----------
  'kim-bang': { group: 'kep', name: ['Kim băng', 'Épingle à nourrice', 'Safety pin'], draw: (c) => at(c, 50, 46, -0.62, 1, () => { stroke(c, 'M-37 8H31M-37 -8C-20 -14 10 -11 31 -7', 3); c.lineWidth = 3; c.beginPath(); c.arc(-39, 0, 8, 0.6, 5.7); c.stroke(); soft(c, 'M30 -10C41 -11 46 -6 46 0C46 6 41 11 30 10Z', 1.6); carve(c, () => stroke(c, 'M33 6H38', 2.4)); at(c, -4, 9, 0.62, 1, () => { c.lineWidth = 2; c.beginPath(); c.arc(0, 3, 4, 0, 7); c.stroke(); floret(c, 0, 19, 14); }); }) },
  'kep-toc': { group: 'kep', name: ['Kẹp tóc', 'Barrette clic-clac', 'Snap clip'], draw: (c) => at(c, 50, 50, 0.7, 1, () => { soft(c, 'M0 -46C9 -46 13 -38 13 -28C13 -4 8 24 0 46C-8 24 -13 -4 -13 -28C-13 -38 -9 -46 0 -46Z', 2); carve(c, () => { stroke(c, 'M-7 -22C-7 0 -4 18 0 30C4 18 7 0 7 -22', 2.4); circle(c, 0, -34, 3.6); circle(c, 0, 37, 1.6); }); for (const y of [-19, -7]) at(c, 0, y, 0, 0.09, () => { c.translate(-50, -50); full(c, HEART); }); }) },
  'kep-cang-cua': { group: 'kep', name: ['Kẹp càng cua', 'Pince crabe', 'Claw clip'], h: 84, draw: (c) => { mirror(c, () => { soft(c, 'M46 25C40 12 28 5 17 8C24 13 29 20 31 28C16 32 7 44 7 58C8 66 10 72 14 77C17 72 19 67 20 61C22 68 25 74 29 79C32 73 33 68 33 62C36 69 39 74 43 78C46 72 47 66 47 58V34Z', 1.2); carve(c, () => { stroke(c, 'M15 52C18 43 26 38 39 37', 2.2); circle(c, 26, 50, 3.4, 5.4, 0.25); circle(c, 38, 48, 3.4, 5.4, 0.1); }); }); carve(c, () => { stroke(c, 'M50 30V84', 2.6); circle(c, 50, 30, 9.6); }); c.lineWidth = 3.4; c.beginPath(); c.arc(50, 30, 6, 0, 7); c.stroke(); } },
  'kep-buom': { group: 'kep', name: ['Kẹp giấy', 'Pince à dessin', 'Bulldog clip'], draw: (c) => { circle(c, 50, 24, 19); carve(c, () => circle(c, 50, 23, 9)); full(c, 'M39 36H61L64 56H36Z'); soft(c, 'M12 57H88C89 66 90 74 91 84H9C10 74 11 66 12 57Z', 2.4); carve(c, () => { stroke(c, 'M10 74H90', 1.8); stroke(c, 'M36 50H64', 1.8); circle(c, 22, 65, 2.2); circle(c, 78, 65, 2.2); }); } },
  'kep-go': { group: 'kep', name: ['Kẹp gỗ', 'Pince à linge', 'Clothes peg'], draw: (c) => at(c, 50, 50, 0.32, 1, () => { soft(c, 'M-12 -46H-3V10L-5 46H-10C-14 20 -14 -10 -12 -46Z', 1.6); soft(c, 'M12 -46H3V10L5 46H10C14 20 14 -10 12 -46Z', 1.6); carve(c, () => stroke(c, 'M-18 -8H18', 11)); soft(c, 'M-15 -11H15V-5H-15Z', 2); carve(c, () => stroke(c, 'M-6 -13V-3M0 -13V-3M6 -13V-3', 1.4)); }) },
  'bang-dinh': { group: 'kep', name: ['Băng dính', 'Ruban adhésif', 'Washi tape'], w: 160, h: 44, draw: (c) => { let d = 'M4 4'; for (let i = 0; i < 6; i++) d += `L${i % 2 ? 4 : 8} ${4 + (i + 0.5) * 6}`; d += 'L4 40H156'; for (let i = 0; i < 6; i++) d += `L${i % 2 ? 152 : 156} ${40 - (i + 0.5) * 6}`; full(c, `${d}L156 4Z`); carve(c, () => { for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) at(c, 17 + i * 16 + (j ? 8 : 0) - 4, 10 + j * 16, 0, 0.09, () => full(c, HEART)); }); } },
  chuong: { group: 'kep', name: ['Lục lạc', 'Grelot', 'Jingle bell'], draw: (c) => { c.lineWidth = 4; c.beginPath(); c.arc(50, 14, 9, 0, 7); c.stroke(); circle(c, 50, 60, 36); carve(c, () => { stroke(c, 'M10 54H90M10 61H90', 2); circle(c, 34, 74, 3.8); circle(c, 66, 74, 3.8); stroke(c, 'M50 72V100', 5); circle(c, 50, 74, 5); stroke(c, 'M26 48C28 40 33 35 39 32', 3); }); } },

  // ---------- giáng sinh ----------
  'cay-thong': { group: 'christmas', name: ['Cây thông', 'Sapin', 'Christmas tree'], draw: (c) => { full(c, 'M44 80H56V96H44Z'); soft(c, 'M50 52C44 64 32 75 17 82C27 86 38 80 44 84C48 87 52 87 56 84C62 80 73 86 83 82C68 75 56 64 50 52Z', 1.4); carve(c, () => stroke(c, 'M20 68.5C30 71 40 65 45 68C49 70.5 51 70.5 55 68C60 65 70 71 80 68.5', 2)); soft(c, 'M50 32C44 44 35 53 24 59C32 63 40 57 45 61C49 63 51 63 55 61C60 57 68 63 76 59C65 53 56 44 50 32Z', 1.4); soft(c, 'M50 14C45 26 38 34 30 39C36 42 42 38 46 40C49 42 51 42 54 40C58 38 64 42 70 39C62 34 55 26 50 14Z', 1.4); carve(c, () => { full(c, star(12.6, 5.4, 5, 50, 13)); for (const [x, y] of [[48, 33], [40, 53], [57, 51], [33, 77], [50, 74], [66, 76]]) circle(c, x, y, 2.5); }); full(c, star(11, 4.6, 5, 50, 12)); } },
  'bong-tuyet': { group: 'christmas', name: ['Bông tuyết', 'Flocon', 'Snowflake'], draw: (c) => { around(c, 6, 50, 50, () => { stroke(c, 'M0 0V-45M0 -28L-10 -38M0 -28L10 -38M0 -15L-8.4 -23M0 -15L8.4 -23', 3.5); circle(c, 0, -45, 3); }); carve(c, () => full(c, star(7, 4.2, 6))); } },
  'keo-gay': { group: 'christmas', name: ['Kẹo gậy', 'Sucre d’orge', 'Candy cane'], draw: (c) => { const d = 'M37 92V31C37 4 76 4 76 31V38'; stroke(c, d, 15); carve(c, () => { stroke(c, 'M27 84L47 74M27 68L47 58M27 52L47 42M27 35L48 28M38 9L51 23M66 4L62 22M86 20L68 31', 4.4); }); } },
  'nguoi-tuyet': { group: 'christmas', name: ['Người tuyết', 'Bonhomme de neige', 'Snowman'], draw: (c) => { stroke(c, 'M27 60L8 46M12 49L8 56M12 49L6 47M73 60L92 46M88 49L92 56M88 49L94 47', 2.6); circle(c, 50, 72, 26, 25); carve(c, () => circle(c, 50, 36, 19.4)); circle(c, 50, 36, 18); carve(c, () => { circle(c, 43.5, 34, 2.4); circle(c, 56.5, 34, 2.4); full(c, 'M49 38L62 41.5L49 43Z'); circle(c, 50, 68, 2.4); circle(c, 50, 78, 2.4); circle(c, 50, 88, 2.4); stroke(c, 'M33 23.5H67', 2.2); }); soft(c, 'M31 19H69V20.6H31Z', 1.8); soft(c, 'M39 3H61V18H39Z', 1.8); carve(c, () => stroke(c, 'M36 14H64', 2.4)); pose(c, 'M33 50C42 57 58 57 67 50L69 56C64 59 61 60 58 61L63 76L54 77L51 62C44 62 36 60 31 56Z', 1.3); } },
  tat: { group: 'christmas', name: ['Tất Noel', 'Chaussette de Noël', 'Stocking'], draw: (c) => { c.lineWidth = 3; c.beginPath(); c.arc(69, 8, 5, 0, 7); c.stroke(); soft(c, 'M33 12H72V24H33Z', 3); carve(c, () => stroke(c, 'M28 29.4H78', 2.2)); soft(c, 'M37 32H69V60C69 76 58 82 46 90C36 97 20 95 16 86C12 77 20 70 29 67C35 65 37 62 37 56Z', 2); carve(c, () => { stroke(c, 'M19 75C27 75 34 82 35 94', 2); stroke(c, 'M72 54C63 54 56 60 55 70C55 76 57 81 61 83', 2); full(c, star(8, 3.4, 5, 52, 45)); }); } },
  'banh-gung': { group: 'christmas', name: ['Bánh gừng', 'Bonhomme d’épices', 'Gingerbread man'], draw: (c) => { circle(c, 50, 23, 19); stroke(c, 'M22 47H78', 17); stroke(c, 'M44 62L33 86M56 62L67 86', 18); soft(c, 'M38 42H62V66H38Z', 4); carve(c, () => { circle(c, 43.5, 21, 2.3); circle(c, 56.5, 21, 2.3); stroke(c, 'M43 28.5Q50 35 57 28.5', 2.2); circle(c, 50, 51, 2.5); circle(c, 50, 61, 2.5); stroke(c, 'M19.5 40.5Q23 44 19.5 47.5Q16 51 19.5 54.5M80.5 40.5Q77 44 80.5 47.5Q84 51 80.5 54.5M24.5 80.5Q30 79 32 83Q35 87 40 86M75.5 80.5Q70 79 68 83Q65 87 60 86', 2); }); } },
  'nhua-ruoi': { group: 'christmas', name: ['Lá ô rô', 'Houx', 'Holly'], draw: (c) => { const f = 'M0 0C-8 -4 -13 -2 -16 -4C-13 -9 -13 -13 -11 -16C-15 -18 -17 -20 -18 -24C-13 -24 -11 -27 -9 -30C-11 -34 -12 -37 -11 -41C-7 -39 -4 -41 0 -50C4 -41 7 -39 11 -41C12 -37 11 -34 9 -30C11 -27 13 -24 18 -24C17 -20 15 -18 11 -16C13 -13 13 -9 16 -4C13 -2 8 -4 0 0Z'; for (const s of [-1, 1]) at(c, 50 + s * 3, 58, s * 1.02, 1.02, () => { full(c, f); carve(c, () => stroke(c, 'M0 -8V-40M0 -17L-7 -21M0 -17L7 -21M0 -28L-6 -32M0 -28L6 -32', 1.5)); }); at(c, 50, 54, Math.PI, 0.72, () => { carve(c, () => { c.lineWidth = 5; c.stroke(new Path2D(f)); c.fill(new Path2D(f)); }); full(c, f); carve(c, () => stroke(c, 'M0 -16V-40', 1.9)); }); for (const [x, y] of [[40, 58], [60, 58], [50, 45]]) { carve(c, () => circle(c, x, y, 10.6)); circle(c, x, y, 9.2); carve(c, () => stroke(c, `M${x - 5} ${y - 1}Q${x - 4} ${y - 5} ${x} ${y - 5.4}`, 1.8)); } } },
  qua: { group: 'christmas', name: ['Hộp quà', 'Cadeau', 'Gift'], draw: (c) => { stroke(c, 'M50 33C40 6 18 8 22 21C25 31 41 33 50 33M50 33C60 6 82 8 78 21C75 31 59 33 50 33', 5); soft(c, 'M11 36H89V48H11Z', 2.4); carve(c, () => stroke(c, 'M5 53H95', 2)); soft(c, 'M17 56H83V93H17Z', 2.4); carve(c, () => stroke(c, 'M43.5 35V97M56.5 35V97', 2)); } },
  'mu-noel': { group: 'christmas', name: ['Mũ Noel', 'Bonnet de Noël', 'Santa hat'], draw: (c) => { full(c, 'M16 68C18 40 34 14 60 12C76 11 86 24 88 48L80 50C76 40 72 36 67 34C74 46 78 56 80 68Z'); carve(c, () => { stroke(c, 'M67 34C60 29 54 27 47 28', 2); circle(c, 85, 55, 11.6); stroke(c, 'M8 68.6H92', 2.4); }); circle(c, 85, 55, 9.8); soft(c, 'M15 74H83C88 74 88 88 83 88H15C10 88 10 74 15 74Z', 3); } },
  'tuan-loc': { group: 'christmas', name: ['Tuần lộc', 'Renne', 'Reindeer'], draw: (c) => { mirror(c, () => { stroke(c, 'M42 42C34 34 26 28 23 8M29 27C22 26 14 22 10 14M34 34C32 26 33 20 37 13', 4.2); full(c, 'M36 50C26 42 16 42 9 47C14 57 26 61 36 58Z'); }); full(c, 'M50 38C64 38 70 47 69 58C68 68 65 74 65 82C65 91 58 96 50 96C42 96 35 91 35 82C35 74 32 68 31 58C30 47 36 38 50 38Z'); carve(c, () => { closedEyes(c, 60, 9.5, 3.6); circle(c, 50, 82, 7, 5.6); stroke(c, 'M50 87V91', 1.8); }); } },

  // ---------- việt nam ----------
  'non-la': { group: 'viet', name: ['Nón lá', 'Chapeau conique', 'Conical hat'], h: 74, draw: (c) => { stroke(c, 'M22 44C24 66 38 72 50 71C62 72 76 66 78 44', 2.4); soft(c, 'M50 6C60 20 78 36 95 46C82 54 66 56 50 56C34 56 18 54 5 46C22 36 40 20 50 6Z', 1.8); carve(c, () => { stroke(c, 'M42 18Q50 21 58 18M32 28.5Q50 34.5 68 28.5M20 38.5Q50 48.5 80 38.5', 1.7); stroke(c, 'M50 10V54M48 12C42 28 34 42 26 53M52 12C58 28 66 42 74 53', 1); }); } },
  'den-long': { group: 'viet', name: ['Đèn lồng', 'Lampion', 'Lantern'], w: 84, draw: (c) => { stroke(c, 'M42 3V12', 2.4); soft(c, 'M32 12H52V16H32Z', 1.6); full(c, 'M31 19.5H53C72 24 80 34 78 45C76 56 60 63 54 72H30C24 63 8 56 6 45C4 34 12 24 31 19.5Z'); carve(c, () => stroke(c, 'M42 18V73M37 18C26 30 25 48 37 73M47 18C58 30 59 48 47 73M31 19C12 30 14 48 32 73M53 19C72 30 70 48 52 73', 1.6)); soft(c, 'M32 75.4H52V78H32Z', 1.5); stroke(c, 'M34 81V90M39.3 81V94M44.7 81V94M50 81V90', 2); } },
  'chuon-chuon': { group: 'viet', name: ['Chuồn chuồn', 'Libellule', 'Dragonfly'], draw: (c) => at(c, 49, 47, 0.42, 0.9, () => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); full(c, 'M3 -20C16 -36 38 -40 47 -32C48 -24 26 -14 3 -14Z'); full(c, 'M3 -11C20 -10 40 -4 43 5C39 12 16 2 3 -6Z'); carve(c, () => stroke(c, 'M8 -19C20 -28 32 -31 41 -30M8 -9C20 -6 30 -2 37 4', 1.5)); c.restore(); } carve(c, () => stroke(c, 'M0 -30V44', 8)); circle(c, 0, -29, 6.4, 5.4); circle(c, 0, -15, 4.2, 9.6); stroke(c, 'M0 -6V44', 3.6); carve(c, () => { for (let y = 3; y < 42; y += 8) stroke(c, `M-4 ${y}H4`, 1.2); }); }) },
  'to-pho': { group: 'viet', name: ['Tô phở', 'Bol de phở', 'Bowl of phở'], draw: (c) => { stroke(c, 'M44 30C37 23 49 17 43 8M58 30C51 23 63 17 57 8', 3.2); stroke(c, 'M68 46L90 16M74 48L96 21', 3); carve(c, () => stroke(c, 'M6 49H94', 6)); soft(c, 'M8 46C22 38 78 38 92 46Z', 1); carve(c, () => stroke(c, 'M4 49.4H96', 2)); soft(c, 'M8 53H92C91 70 81 82 67 87H33C19 82 9 70 8 53Z', 1.6); soft(c, 'M36 91H64V94H36Z', 1.8); carve(c, () => { stroke(c, 'M14 62C24 68 32 58 42 64C52 70 58 58 68 64C76 68 82 60 88 62', 2.2); }); } },
  'xe-dap': { group: 'viet', name: ['Xe đạp chở hoa', 'Vélo fleuri', 'Flower bicycle'], h: 74, draw: (c) => at(c, 6, 5, 0, 0.93, () => { for (const x of [21, 78]) { c.lineWidth = 3; c.beginPath(); c.arc(x, 53, 17, 0, 7); c.stroke(); around(c, 8, x, 53, () => stroke(c, 'M0 -2V-16', 0.8)); circle(c, x, 53, 3); } stroke(c, 'M21 53L36 30H68L49 54H21M36 30L49 54M66 22L78 53M60 20H70', 3); stroke(c, 'M34 24L37 32', 3); soft(c, 'M27 22H41V24H30Z', 1.6); circle(c, 49, 54, 4.4); soft(c, 'M4 27H24L21 36H7Z', 1.4); for (const [x, y, r] of [[5, 18, 6], [15, 12, 7], [24, 19, 6]]) { carve(c, () => circle(c, x, y, r + 0.6)); floret(c, x, y, r + 1.4, x); } }) },
  // ---------- tết ----------
  'li-xi': { group: 'tet', name: ['Bao lì xì', 'Enveloppe de vœux', 'Lucky envelope'], w: 74, draw: (c) => at(c, 37, 53, 0.09, 1, () => {
    for (const [a, x, y] of [[0.13, 6, -46], [-0.1, -5, -43]]) at(c, x, y, a, 1, () => { pose(c, 'M-19 0H19V34H-19Z', 1.3); carve(c, () => { stroke(c, 'M-15 26V4H15V26', 1.2); circle(c, 0, 12, 5); }); });
    carve(c, () => soft(c, 'M-28 -25H28V40H-28Z', 4.6)); soft(c, 'M-28 -25H28V40H-28Z', 3); carve(c, () => { stroke(c, 'M-31 -25C-20 -9 -9 -3 0 -3C9 -3 20 -9 31 -25', 1.8); circle(c, 0, -4, 8.4); }); circle(c, 0, -4, 6.8);
    maiCreux(c, 0, 21, 14); carve(c, () => { circle(c, 0, -4, 2.2); for (const s of [-1, 1]) for (const [x, y] of [[21, 9], [21, 33]]) circle(c, s * x, y, 1.7); });
  }) },
  'banh-chung': { group: 'tet', name: ['Bánh chưng', 'Gâteau de riz', 'Rice cake'], h: 94, draw: (c) => {
    // the tied cake, and in front of it the cut piece: the slice says at once that it can be eaten
    at(c, 44, 40, -0.08, 1, () => {
      soft(c, 'M-31 -31H31V31H-31Z', 5); carve(c, () => { stroke(c, 'M-36 -20L-12 -36M36 18L10 36', 1.5); stroke(c, 'M-36 -28L-24 -36M36 27L24 36', 1); });
      for (const k of [-12, 12]) { carve(c, () => stroke(c, `M${k} -40V40M-40 ${k}H40`, 7)); stroke(c, `M${k} -36V36M-36 ${k}H36`, 3.6); } stroke(c, 'M12 12L21 24M12 12L25 19', 2.6);
    });
    carve(c, () => soft(c, 'M58 90L78 49L97 90Z', 7)); soft(c, 'M58 89L78 51L96 89Z', 3); carve(c, () => { stroke(c, 'M66 74Q72 71 78 74T90 74', 2); stroke(c, 'M61 82Q67 79 73 82T85 82T97 82', 2); });      // rice, bean, rice
  } },
  de: { group: 'tet', name: ['Dê con', 'Chevreau', 'Baby goat'], draw: (c) => {
    full(c, 'M80 56C80 45 87 39 95 42C95 50 91 57 84 61Z'); for (const x of [51, 71]) soft(c, `M${x} 68H${x + 6}L${x + 5} 93H${x + 1}Z`, 1.6);
    pose(c, 'M38 56C50 49 72 47 82 54C89 60 88 70 85 77L84 95H75L73 79C65 82 56 82 50 80L48 95H39L37 74Z', 1.2); carve(c, () => { stroke(c, 'M38 90H50M74 90H86', 1.5); });
    maiCreux(c, 69, 64, 8);
    pose(c, 'M29 57C28 66 31 73 34 77C37 73 40 66 39 57Z', 1.4);
    mirror(c, () => { pose(c, 'M22 29C12 26 3 34 2 47C11 50 21 43 25 35Z', 1.4); carve(c, () => stroke(c, 'M18 34C13 35 9 39 7 43', 1.7)); pose(c, 'M25 22C20 16 19 9 23 3C29 7 32 13 32 20Z', 1.2); carve(c, () => stroke(c, 'M21 13L28 10M23 18L31 15', 1.2)); }, 34);
    pose(c, 'M34 16C46 16 52 24 51 34C50 43 44 46 43 53C42 60 39 63 34 63C29 63 26 60 25 53C24 46 18 43 17 34C16 24 22 16 34 16Z', 1.5);
    carve(c, () => { for (const s of [-1, 1]) { circle(c, 34 + s * 9, 36, 3.6, 4.2); circle(c, 34 + s * 2.6, 52, 1.1, 1.5, s * 0.5); } stroke(c, 'M34 54.5V56.5M34 56.5Q31.5 59.5 29.5 57.5M34 56.5Q36.5 59.5 38.5 57.5M30 18Q31 25 34 26Q37 25 38 18', 1.5); });
    for (const s of [-1, 1]) circle(c, 34 + s * 8.4, 36.6, 2.2, 2.8);
  } },
  'dua-hau': { group: 'tet', name: ['Dưa hấu', 'Pastèque', 'Watermelon'], draw: (c) => {
    stroke(c, 'M38 13C37 7 41 3 46 4', 3.2); circle(c, 40, 47, 38, 36);
    carve(c, () => { for (const k of [-0.86, -0.46, 0, 0.46, 0.86]) { let d = ''; for (let i = 0; i <= 90; i++) { const t = i / 90, y = 12 + t * 70, x = 40 + k * 37 * Math.sin(Math.PI * Math.min(0.97, 0.05 + t * 0.93)) + Math.sin(t * 40) * 1.7; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; } stroke(c, d, 3); } });
    at(c, 63, 59, -0.2, 1, () => { pose(c, 'M-34 0H34A34 34 0 0 1 -34 0Z', 2.2); carve(c, () => { stroke(c, 'M-27.5 0A27.5 27.5 0 0 0 27.5 0', 2); for (const [x, y, a] of [[-16, 6, 0.5], [-5.5, 7, 0.15], [5.5, 7, -0.15], [16, 6, -0.5], [-10, 16, 0.4], [0, 18, 0], [10, 16, -0.4]]) at(c, x, y, a, 1, () => full(c, 'M0 -3.4C2.6 0 2.4 3 0 3C-2.4 3 -2.6 0 0 -3.4Z')); }); });
  } },
  'mam-qua': { group: 'tet', name: ['Mâm ngũ quả', 'Plateau aux cinq fruits', 'Five-fruit tray'], draw: (c) => {
    // the buồng chuối holds the other fruits in its open hand
    mirror(c, () => { for (const [d, n] of [['M48 80C21 80 4 64 3 43L2 37L8 36L10 42C15 55 30 65 50 67Z', 'M7 46C12 62 26 72 42 74'], ['M49 73C28 71 13 53 13 34L12 28L18 27L20 33C23 47 34 57 50 60Z', 'M17 38C20 52 29 62 40 66'], ['M50 64C34 60 25 45 26 26L25.5 20L31 20L32.5 26C33 38 40 47 50 53Z', '']]) { pose(c, d, 1.1); if (n) carve(c, () => stroke(c, n, 1.2)); } carve(c, () => stroke(c, 'M0 42.5L12 40.5M10 33.5L22 31.5M23 25.5H34', 1.3)); });
    carve(c, () => circle(c, 50, 40, 18.6)); circle(c, 50, 40, 17.2); pose(c, 'M50 23C50 13 60 8 71 10C70 19 61 25 50 23Z', 1.2); carve(c, () => { stroke(c, 'M54 20Q60 15 66 13', 1.2); stroke(c, 'M39 39C40 33 43 30 47 29', 2.2); });
    for (const [x, y, r] of [[29, 69, 10], [71, 69, 10], [50, 67, 12.5]]) { carve(c, () => circle(c, x, y, r + 1.4)); circle(c, x, y, r); }
    pose(c, 'M67.5 61L64.5 51L69 54.5L72 49.5L75 54.5L79.5 51L76 61Z', 1.3);      // the crown of the pomegranate: five fruits, five drawings
    carve(c, () => { around(c, 4, 50, 60, () => full(c, 'M0 0C-3 -2 -3 -5 0 -7C3 -5 3 -2 0 0Z'), Math.PI / 4); circle(c, 29, 63, 1.4); for (const x of [29, 71]) stroke(c, `M${x - 6} 70Q${x - 6} 66 ${x - 3} 64.5`, 1.5); stroke(c, 'M4 78H96', 3); });
    soft(c, 'M10 79H90C86 85 74 87 62 87L66 95H34L38 87C26 87 14 85 10 79Z', 1.6); carve(c, () => stroke(c, 'M22 83H78', 1.3));
  } },
  'cau-doi': { group: 'tet', name: ['Câu đối', 'Vœux calligraphiés', 'Couplets'], w: 84, draw: (c) => {
    for (const [x, word] of [[21, 'PHÚC'], [63, 'LỘC']] as const) {
      stroke(c, `M${x - 11} 9L${x} 2L${x + 11} 9`, 1.4); c.fillRect(x - 14, 9, 28, 82); stroke(c, `M${x - 17} 10H${x + 17}M${x - 17} 91H${x + 17}`, 4);
      carve(c, () => { stroke(c, `M${x - 14} 14H${x + 14}M${x - 14} 87H${x + 14}`, 1.2); setFont(c, 18, 700); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; [...word].forEach((l, i) => c.fillText(l, x, 50.5 + 6.4 + (i - (word.length - 1) / 2) * (word.length > 3 ? 17.4 : 21))); });
    }
  } },
  quat: { group: 'tet', name: ['Quạt giấy', 'Éventail', 'Paper fan'], h: 68, draw: (c) => {
    const n = 14, A = 1.36, p = (i: number, r: number) => `${(50 + Math.sin(-A + (2 * A * i) / n) * r).toFixed(1)} ${(57 - Math.cos(-A + (2 * A * i) / n) * r).toFixed(1)}`, l = Array.from({ length: n + 1 }, (_, i) => i);
    stroke(c, l.filter((i) => i % 2 === 0).map((i) => `M50 57L${p(i, 24)}`).join(''), 2.1); stroke(c, `M50 57L${p(0, 50)}M50 57L${p(n, 50)}`, 3.4);
    full(c, `M${l.map((i) => p(i, i % 2 ? 48.6 : 52)).join('L')}L${l.toReversed().map((i) => p(i, i % 2 ? 20 : 22)).join('L')}Z`);
    carve(c, () => { stroke(c, l.slice(1, -1).map((i) => `M${p(i, 23)}L${p(i, 50)}`).join(''), 0.9); stroke(c, 'M17 45C24 38 28 28 42 25C56 22 70 24 82 41', 2.1); stroke(c, 'M44 25C46 20 49 17 54 15', 1.6); });
    for (const [x, y, r, a] of [[34, 28, 9, 0.2], [64, 24.5, 8, 0.8], [81, 40, 5.6, 0.4]]) { carve(c, () => circle(c, x, y, r * 0.5)); maiCreux(c, x, y, r, a); } carve(c, () => { for (const [x, y] of [[54.5, 14.5], [18, 43], [50, 28]]) circle(c, x, y, 1.9); });
    carve(c, () => circle(c, 50, 57, 5)); circle(c, 50, 57, 3.8); stroke(c, 'M50 60V66', 1.6);
  } },
  phao: { group: 'tet', name: ['Dây pháo', 'Pétards', 'Firecrackers'], w: 58, draw: (c) => {
    c.lineWidth = 2; c.beginPath(); c.arc(29, 6, 4, 0, 7); c.stroke(); stroke(c, 'M29 10V80', 2);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) at(c, 29 + s * 2, 15 + i * 13.4 + (s > 0 ? 3 : 0), s * -1.02, 1, () => { carve(c, () => soft(c, 'M-4.2 1H4.2V22H-4.2Z', 2.4)); soft(c, 'M-4.2 1H4.2V22H-4.2Z', 1.1); carve(c, () => stroke(c, 'M-6 5.4H6M-6 18H6', 1.4)); });
    at(c, 29, 88, 0.2, 0.24, () => { c.translate(-50, -50); carve(c, () => soft(c, star(50, 22, 8), 7)); full(c, star(50, 22, 8)); });
  } },
  'phao-hoa': { group: 'tet', name: ['Pháo hoa', 'Feu d’artifice', 'Fireworks'], draw: (c) => {
    const spray = (x: number, y: number, e: number, n: number) => at(c, x, y, 0, e, () => around(c, n, 0, 0, (i) => { const L = i % 2 ? 26 : 36; full(c, `M0 -9L-1.5 ${-L}Q0 ${-L - 3} 1.5 ${-L}Z`); circle(c, 0, -L - (i % 2 ? 7 : 8.5), i % 2 ? 1.7 : 2.4); }));
    spray(40, 42, 0.86, 20); spray(84, 73, 0.34, 12); spray(55, 90, 0.2, 10);
  } },
} satisfies Record<string, Silhouette>;

export type SilhouetteId = keyof typeof S;
export const SILHOUETTES: Record<SilhouetteId, Silhouette> = S;
export const SILHOUETTE_IDS = Object.keys(S) as SilhouetteId[];
export const isSilhouette = (id: string): id is SilhouetteId => id in S;
export const GROUPS: Group[] = ['christmas', 'tet', 'hoa', 'tim', 'no', 'xinh', 'kep', 'viet'];
const all = (g: Group) => SILHOUETTE_IDS.filter((id) => S[id].group === g);
/** What the season offers, shelf by shelf. Few stickers, well chosen: a shelf can borrow one from another group. */
const SHELVES: Record<Season, Partial<Record<Group, SilhouetteId[]>>> = {
  tet: { tet: ['li-xi', 'banh-chung', 'de', 'dua-hau', 'mam-qua', 'cau-doi', 'quat', 'phao', 'phao-hoa', 'den-long'], hoa: ['hoa-dao', 'hoa-mai', 'thuoc-duoc', 'sen'], xinh: ['tim', 'lap-lanh', 'non-la', 'meo'] },
  christmas: Object.fromEntries((['christmas', 'hoa', 'tim', 'no', 'xinh', 'kep', 'viet'] as const).map((g) => [g, all(g)])),
};
export const SHOWN_STICKERS = SHELVES[SEASON];
export const SHOWN_GROUPS = Object.keys(SHOWN_STICKERS) as Group[];

/** Draws a silhouette in a box `wide` pixels wide. The canvas must be empty: carving erases what is underneath. */
export function silhouette(c: C, id: SilhouetteId, width: number, color: string) {
  const s = SILHOUETTES[id]; c.save(); c.scale(width / (s.w ?? 100), width / (s.w ?? 100)); c.fillStyle = c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; s.draw(c); c.restore();
}
