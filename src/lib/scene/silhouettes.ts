// Stickers : des silhouettes d'une seule couleur, dessinées pour le projet. Les détails sont creusés, jamais ajoutés dans une seconde teinte.
// Chaque dessin tient dans une boîte de 100 × 100 (ou w × h) ; fillStyle et strokeStyle portent déjà la couleur.
import { SAISON, type Saison } from '@/config';
import { ecriture } from '@/lib/police';

type C = CanvasRenderingContext2D;
export type Groupe = 'hoa' | 'tim' | 'no' | 'xinh' | 'kep' | 'noel' | 'tet' | 'viet';
export type Silhouette = { groupe: Groupe; nom: [vi: string, fr: string, en: string]; w?: number; h?: number; dessiner: (c: C) => void };

// ---------- outils ----------
const plein = (c: C, d: string) => c.fill(new Path2D(d));
const trait = (c: C, d: string, l: number) => { c.lineWidth = l; c.stroke(new Path2D(d)); };
/** Forme pleine aux angles adoucis de `r`. */
const doux = (c: C, d: string, r: number) => { const p = new Path2D(d); c.fill(p); c.lineWidth = 2 * r; c.stroke(p); };
const rond = (c: C, x: number, y: number, r: number, ry = r, a = 0) => { c.beginPath(); c.ellipse(x, y, r, ry, a, 0, 7); c.fill(); };
const dans = (c: C, x: number, y: number, a: number, e: number, f: () => void, ey = e) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(e, ey); f(); c.restore(); };
const autour = (c: C, n: number, x: number, y: number, f: (i: number) => void, a0 = 0) => { for (let i = 0; i < n; i++) dans(c, x, y, a0 + (i * 2 * Math.PI) / n, 1, () => f(i)); };
const creux = (c: C, f: () => void) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.restore(); };
/** Pose une forme par-dessus une autre, séparée d'un filet creusé. */
const pose = (c: C, d: string, filet: number) => { creux(c, () => { const p = new Path2D(d); c.fill(p); c.lineWidth = 2 * filet; c.stroke(p); }); plein(c, d); };
const miroir = (c: C, f: () => void, axe = 50) => { f(); c.save(); c.translate(2 * axe, 0); c.scale(-1, 1); f(); c.restore(); };

// ---------- formes communes ----------
const COEUR = 'M50 89C22 68 5 51 5 32C5 18 15 9 28 9C38 9 46 15 50 24C54 15 62 9 72 9C85 9 95 18 95 32C95 51 78 68 50 89Z';
const FOLIOLE = 'M0 0C-10 -9 -21 -17 -21 -29C-21 -37 -15 -42 -9 -42C-4 -42 -1 -39 0 -35C1 -39 4 -42 9 -42C15 -42 21 -37 21 -29C21 -17 10 -9 0 0Z';
const FEUILLE = 'M0 0C-9 -8 -9 -20 0 -30C9 -20 9 -8 0 0Z';
const ECLAT = 'M50 3C53 34 66 47 97 50C66 53 53 66 50 97C47 66 34 53 3 50C34 47 47 34 50 3Z';
const etoile = (R: number, r: number, n = 5, x = 50, y = 50) => { let d = ''; for (let i = 0; i < 2 * n; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(2)} ${(y + Math.sin(a) * q).toFixed(2)}`; } return `${d}Z`; };
const spirale = (x: number, y: number, r0: number, r1: number, tours: number, a0: number, sens = 1) => { let d = ''; const n = Math.ceil(tours * 40); for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + sens * t * tours * 2 * Math.PI, r = r0 + (r1 - r0) * t; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(2)} ${(y + Math.sin(a) * r).toFixed(2)}`; } return d; };
function marguerite(c: C, x: number, y: number, R: number, n = 13) {
  autour(c, n, x, y, () => plein(c, `M0 ${-R * 0.3}C${-R * 0.13} ${-R * 0.45} ${-R * 0.2} ${-R * 0.8} ${-R * 0.12} ${-R * 0.96}Q${-R * 0.05} ${-R * 1.03} 0 ${-R * 0.95}Q${R * 0.05} ${-R * 1.03} ${R * 0.12} ${-R * 0.96}C${R * 0.2} ${-R * 0.8} ${R * 0.13} ${-R * 0.45} 0 ${-R * 0.3}Z`));
  rond(c, x, y, R * 0.25);
}
function fleurette(c: C, x: number, y: number, R: number, a = 0) { autour(c, 5, x, y, () => rond(c, 0, -R * 0.56, R * 0.4, R * 0.46), a); rond(c, x, y, R * 0.4); creux(c, () => rond(c, x, y, R * 0.17)); }
function pecher(c: C, x: number, y: number, R: number, a = 0) {
  dans(c, x, y, a, R / 46, () => {
    autour(c, 5, 0, 0, () => plein(c, 'M0 -3C-14 -11 -23 -25 -17 -36C-13 -43 -5 -45 0 -48C5 -45 13 -43 17 -36C23 -25 14 -11 0 -3Z')); rond(c, 0, 0, 7);
    creux(c, () => { autour(c, 10, 0, 0, (i) => { const L = i % 2 ? 15 : 21; trait(c, `M0 -4V${-L}`, 1.3); rond(c, 0, -L, 2.1); }, Math.PI / 10); rond(c, 0, 0, 2.6); });
  });
}
/** Une fleur à cinq pétales, creusée dans un aplat. */
const maiCreux = (c: C, x: number, y: number, R: number, a = 0) => { creux(c, () => autour(c, 5, x, y, () => rond(c, 0, -R * 0.6, R * 0.36, R * 0.4), a)); rond(c, x, y, R * 0.2); };
const feuille = (c: C, x: number, y: number, a: number, e: number, nervure = true) => dans(c, x, y, a, e, () => { plein(c, FEUILLE); if (nervure) creux(c, () => trait(c, 'M0 -3V-23', 1.3)); });
const yeuxFermes = (c: C, y: number, ecart: number, r: number) => { for (const s of [-1, 1]) trait(c, `M${50 + s * ecart - r} ${y}Q${50 + s * ecart} ${y + r * 1.1} ${50 + s * ecart + r} ${y}`, 2.6); };
const boucle = 'M48 41C36 24 17 15 9 21C3 27 4 53 11 59C20 62 37 55 48 48Z';

const S = {
  // ---------- hoa lá ----------
  'co-ba-la': { groupe: 'hoa', nom: ['Cỏ ba lá', 'Trèfle', 'Clover'], dessiner: (c) => { trait(c, 'M50 46C51 64 55 80 63 95', 4); autour(c, 3, 50, 47, () => { c.translate(0, -2); plein(c, FOLIOLE); creux(c, () => trait(c, 'M0 -7V-27', 1.6)); }); } },
  'co-bon-la': { groupe: 'hoa', nom: ['Cỏ bốn lá', 'Trèfle à quatre feuilles', 'Four-leaf clover'], dessiner: (c) => { trait(c, 'M50 46C52 66 48 82 38 94', 4); autour(c, 4, 50, 45, () => { c.translate(0, -2.4); c.scale(1.02, 1.02); plein(c, FOLIOLE); creux(c, () => { trait(c, 'M0 -7V-28', 1.6); }); }, Math.PI / 4); } },
  'hoa-dao': { groupe: 'hoa', nom: ['Hoa đào', 'Fleur de pêcher', 'Peach blossom'], dessiner: (c) => pecher(c, 50, 52, 48) },
  'hoa-mai': { groupe: 'hoa', nom: ['Hoa mai', 'Fleur d’abricotier', 'Apricot blossom'], dessiner: (c) => {
    autour(c, 5, 50, 52, () => { creux(c, () => rond(c, 0, -27, 19.6, 21.6)); rond(c, 0, -27, 18, 20); }); rond(c, 50, 52, 13);
    creux(c, () => { autour(c, 12, 50, 52, () => rond(c, 0, -13.5, 1.9)); autour(c, 5, 50, 52, () => trait(c, 'M0 -22V-31', 1.4)); });
  } },
  'thuoc-duoc': { groupe: 'hoa', nom: ['Thược dược', 'Dahlia', 'Dahlia'], dessiner: (c) => { for (const [n, L, l, a] of [[16, 47, 10, 0], [14, 35, 9, 0.2], [11, 24, 8, 0], [7, 14, 6, 0.3]]) autour(c, n, 50, 50, () => pose(c, `M0 0C${-l} ${-L * 0.42} ${-l} ${-L * 0.8} 0 ${-L}C${l} ${-L * 0.8} ${l} ${-L * 0.42} 0 0Z`, 0.75), a); creux(c, () => rond(c, 50, 50, 5)); rond(c, 50, 50, 3.6); } },
  'cuc-hoa-mi': { groupe: 'hoa', nom: ['Cúc họa mi', 'Marguerite', 'Daisy'], dessiner: (c) => { autour(c, 15, 50, 50, () => plein(c, 'M0 -14C-6 -22 -8.4 -38 -5.4 -46Q-2.6 -49.5 0 -45.5Q2.6 -49.5 5.4 -46C8.4 -38 6 -22 0 -14Z')); rond(c, 50, 50, 11.5); creux(c, () => { for (const [n, r] of [[9, 7.4], [4, 3]]) autour(c, n, 50, 50, () => rond(c, 0, -r, 0.95)); }); } },
  'bo-cuc': { groupe: 'hoa', nom: ['Bó cúc họa mi', 'Bouquet de marguerites', 'Bunch of daisies'], dessiner: (c) => {
    for (const d of ['M50 74C46 56 36 44 26 34', 'M50 74C50 56 51 40 52 22', 'M50 74C54 60 64 48 75 38', 'M50 74C44 62 34 58 20 58', 'M50 74C56 64 66 62 82 62']) trait(c, d, 2);
    for (const [x, y, r] of [[26, 33, 16], [53, 19, 17], [76, 37, 15.5], [18, 60, 11], [83, 62, 11]]) { creux(c, () => rond(c, x, y, r + 1)); marguerite(c, x, y, r); }
    feuille(c, 45, 62, -0.7, 0.55); feuille(c, 56, 62, 0.6, 0.6); trait(c, 'M50 72L38 96M50 72L46 97M50 72L55 97M50 72L63 95', 2.2);
    creux(c, () => trait(c, 'M42 74H59', 11)); doux(c, 'M46 72H54V77H46Z', 1.5); trait(c, 'M47 74C38 66 32 70 34 75C36 80 42 78 47 75M53 74C62 66 68 70 66 75C64 80 58 78 53 75', 2.4);
  } },
  sen: { groupe: 'hoa', nom: ['Hoa sen', 'Lotus', 'Lotus'], dessiner: (c) => {
    for (const [a, L, l] of [[1.28, 44, 9], [-1.28, 44, 9], [0.92, 53, 13], [-0.92, 53, 13], [0.48, 59, 15], [-0.48, 59, 15], [0, 63, 17]]) dans(c, 50, 78, a, 1, () => pose(c, `M0 0C${-l * 1.3} ${-L * 0.24} ${-l * 1.1} ${-L * 0.68} 0 ${-L}C${l * 1.1} ${-L * 0.68} ${l * 1.3} ${-L * 0.24} 0 0Z`, 1.1));
    creux(c, () => trait(c, 'M50 27V48M44 33C42 42 42 48 44 56M56 33C58 42 58 48 56 56', 1.3)); trait(c, 'M20 87C32 92 42 84 50 88C58 92 68 84 80 88', 3);
  } },
  tulip: { groupe: 'hoa', nom: ['Tulip', 'Tulipe', 'Tulip'], dessiner: (c) => { plein(c, 'M50 46C35 47 30 34 33 9C38 12 42 16 44 20C46 14 48 9 50 5C52 9 54 14 56 20C58 16 62 12 67 9C70 34 65 47 50 46Z'); creux(c, () => trait(c, 'M44 20C42 28 43 36 47 42M56 20C58 28 57 36 53 42', 1.4)); trait(c, 'M50 44V96', 3.2); plein(c, 'M50 95C32 88 24 70 27 50C40 60 49 76 50 95Z'); plein(c, 'M50 95C51 80 58 66 74 57C74 74 66 88 50 95Z'); } },
  'linh-lan': { groupe: 'hoa', nom: ['Linh lan', 'Muguet', 'Lily of the valley'], dessiner: (c) => {
    plein(c, 'M43 96C17 80 9 46 24 12C42 34 51 66 43 96Z'); creux(c, () => trait(c, 'M41 88C32 66 26 46 25 24', 1.4)); trait(c, 'M46 96C46 62 54 26 88 16', 2.6);
    for (const [x, y, e] of [[53, 53, 1.25], [57, 41, 1.2], [63, 31, 1.1], [71, 24, 1], [79, 19.5, 0.86], [87, 17, 0.7]]) { trait(c, `M${x} ${y}Q${x + 5} ${y - 1} ${x + 6} ${y + 5}`, 1.4); dans(c, x + 6, y + 12 * e, -0.12, e, () => { plein(c, 'M-5.4 2C-6.4 -8.5 6.4 -8.5 5.4 2L7.6 5L3.6 4.2L0 6.8L-3.6 4.2L-7.6 5Z'); }); }
  } },
  'oai-huong': { groupe: 'hoa', nom: ['Oải hương', 'Lavande', 'Lavender'], dessiner: (c) => { for (const [d, x0, y0, x1, y1] of [['M49 97C46 78 36 60 27 40', 33, 52, 19, 14], ['M50 97C50 74 50 60 50 40', 50, 48, 50, 5], ['M51 97C54 78 64 60 73 40', 67, 52, 81, 14]] as [string, number, number, number, number][]) { trait(c, d, 1.9); const a = Math.atan2(x1 - x0, y0 - y1); for (let i = 0; i < 7; i++) { const t = i / 6, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, e = 1 - t * 0.5; dans(c, x, y, a, e, () => { rond(c, -4.2, 0, 2.7, 4.4, -0.55); rond(c, 4.2, 0, 2.7, 4.4, 0.55); rond(c, 0, -1.6, 2.6, 4.4); }); } } } },
  'hoa-baby': { groupe: 'hoa', nom: ['Hoa baby', 'Gypsophile', 'Baby’s breath'], dessiner: (c) => { const bout: [number, number, number][] = []; const br = (x: number, y: number, a: number, L: number, n: number) => { const X = x + Math.sin(a) * L, Y = y - Math.cos(a) * L; trait(c, `M${x} ${y}L${X} ${Y}`, 0.9 + n * 0.45); if (!n) { bout.push([X, Y, a]); return; } br(X, Y, a - 0.42 - n * 0.03, L * 0.74, n - 1); br(X, Y, a + 0.36 + n * 0.05, L * 0.78, n - 1); if (n === 3) br(X, Y, a, L * 0.86, n - 2); }; trait(c, 'M50 97V70', 2.6); br(50, 72, 0, 22, 4); for (const [x, y, a] of bout) fleurette(c, x, y, 4.8, a); } },
  'duong-xi': { groupe: 'hoa', nom: ['Dương xỉ', 'Fougère', 'Fern'], dessiner: (c) => { trait(c, 'M46 97C46 66 50 36 60 5', 2.2); for (let i = 0; i < 17; i++) { const t = i / 16, y = 84 - t * 76, x = 46 + 14 * Math.pow(t, 1.7), L = 27 * (1 - t) * Math.min(1, 0.55 + t * 3) + 4, k = 0.24 * t; for (const s of [-1, 1]) dans(c, x, y, s * (1.15 - t * 0.5) + k, 1, () => plein(c, `M0 0C${-3.1} ${-L * 0.3} ${-2.4} ${-L * 0.75} 0 ${-L}C${2.4} ${-L * 0.75} ${3.1} ${-L * 0.3} 0 0Z`)); } } },
  'canh-la': { groupe: 'hoa', nom: ['Cành lá', 'Rameau d’eucalyptus', 'Leafy branch'], dessiner: (c) => { trait(c, 'M42 97C42 70 46 40 59 14', 2.4); for (const [x, y, a, e] of [[42, 80, -1.25, 0.98], [42, 76, 1.2, 0.98], [44, 60, -1.1, 0.94], [45, 55, 1.2, 0.92], [48, 41, -1, 0.82], [50, 36, 1.2, 0.78], [54, 23, -0.8, 0.66], [57, 18, 1.25, 0.58], [59.4, 14, 0.25, 0.4]]) dans(c, x, y, a, e, () => { plein(c, 'M0 0C-15 -8 -15 -26 0 -32C15 -26 15 -8 0 0Z'); creux(c, () => trait(c, 'M0 -4V-22', 1.6)); }); } },
  'hoa-hong': { groupe: 'hoa', nom: ['Hoa hồng', 'Rose', 'Rose'], dessiner: (c) => {
    trait(c, 'M50 52C50 68 47 82 42 97', 3.2); feuille(c, 49, 74, 1.05, 1.02); feuille(c, 47, 84, -1.05, 0.98);
    plein(c, 'M50 57C35 57 23 48 23 34C23 26 26 21 31 18C32 11 41 5 50 6C59 4 69 10 70 18C75 21 78 27 77 35C76 48 65 57 50 57Z');
    creux(c, () => { trait(c, 'M31 18C31 34 40 45 54 44C66 43 71 33 70 19', 1.7); trait(c, 'M38 18C37 30 44 37 52 36C61 35 64 27 62 18', 1.7); trait(c, 'M44 19C44 26 48 29 52 28C56 27 57 22 54 19C51 17 48 19 49 22', 1.7); trait(c, 'M26 38C32 48 40 52 50 52M75 38C72 45 67 50 60 52', 1.5); });
  } },
  'canh-dao': { groupe: 'hoa', nom: ['Cành đào', 'Branche de pêcher', 'Peach branch'], dessiner: (c) => { trait(c, 'M7 95C22 84 30 72 42 62C54 52 66 46 92 10', 3.6); trait(c, 'M42 62C40 48 34 38 24 28M62 46C72 48 82 46 93 40', 2.4); for (const [x, y, r, a] of [[38, 63, 18, 0.2], [66, 42, 16, 0.9], [23, 27, 13, 0.5]]) { creux(c, () => rond(c, x, y, r * 0.92)); pecher(c, x, y, r, a); } for (const [x, y] of [[93, 9], [82, 23], [94, 40], [12, 90], [52, 27]]) rond(c, x, y, 3.8); trait(c, 'M52 27C54 36 57 42 60 47', 1.8); } },

  // ---------- tim và sao ----------
  tim: { groupe: 'tim', nom: ['Trái tim', 'Cœur', 'Heart'], dessiner: (c) => plein(c, COEUR) },
  'tim-doi': { groupe: 'tim', nom: ['Hai trái tim', 'Deux cœurs', 'Two hearts'], dessiner: (c) => { dans(c, 2, 6, -0.12, 0.66, () => plein(c, COEUR)); dans(c, 42, 30, 0.18, 0.6, () => pose(c, COEUR, 4)); } },
  'tim-ren': { groupe: 'tim', nom: ['Tim ren', 'Cœur de dentelle', 'Lace heart'], dessiner: (c) => {
    const p: [number, number][] = [], q: [number, number][] = []; for (let i = 0; i < 720; i++) { const a = (i / 720) * 2 * Math.PI; q.push([16 * Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); }
    let L = 0; const cumul = q.map((u, i) => (i ? (L += Math.hypot(u[0] - q[i - 1][0], u[1] - q[i - 1][1])) : 0)); for (let i = 0, k = 0; i < 26; i++) { while (cumul[k] < (i / 26) * L) k++; p.push(q[k]); }
    const E = 2.42, d = (e: number) => q.filter((_, i) => i % 6 === 0).map(([x, y], i) => `${i ? 'L' : 'M'}${50 + x * e} ${47 + (y + 1) * e - 1 * e}`).join('') + 'Z';
    for (const [x, y] of p) rond(c, 50 + x * E, 47 + y * E, 5.4); plein(c, d(E)); creux(c, () => { for (const [x, y] of p) rond(c, 50 + x * E, 47 + y * E, 1.9); trait(c, d(1.98), 1.5); trait(c, d(1.72), 0.9); });
  } },
  'tim-nho': { groupe: 'tim', nom: ['Chùm tim', 'Pluie de cœurs', 'Little hearts'], dessiner: (c) => { for (const [x, y, e, a] of [[4, 34, 0.44, -0.3], [44, 4, 0.36, 0.15], [50, 48, 0.42, 0.28], [22, 78, 0.2, -0.1], [82, 38, 0.17, 0.4]]) dans(c, x, y, a, e, () => plein(c, COEUR)); } },
  sao: { groupe: 'tim', nom: ['Ngôi sao', 'Étoile', 'Star'], dessiner: (c) => plein(c, etoile(49, 19.6, 5, 50, 53)) },
  'sao-tron': { groupe: 'tim', nom: ['Sao mũm mĩm', 'Étoile ronde', 'Puffy star'], dessiner: (c) => doux(c, etoile(36, 22, 5, 50, 53), 9.5) },
  'lap-lanh': { groupe: 'tim', nom: ['Lấp lánh', 'Éclat', 'Sparkle'], dessiner: (c) => plein(c, ECLAT) },
  'chum-lap-lanh': { groupe: 'tim', nom: ['Chùm lấp lánh', 'Éclats', 'Sparkles'], dessiner: (c) => { dans(c, 18, 24, 0, 0.74, () => plein(c, ECLAT)); dans(c, 2, 4, 0, 0.34, () => plein(c, ECLAT)); dans(c, 68, 2, 0, 0.26, () => plein(c, ECLAT)); } },
  trang: { groupe: 'tim', nom: ['Trăng', 'Lune', 'Moon'], dessiner: (c) => { plein(c, 'M62 6C38 6 14 25 14 52C14 78 36 95 60 94C70 94 79 90 85 84C58 84 42 68 42 46C42 28 50 14 62 6Z'); dans(c, 60, 22, 0, 0.32, () => plein(c, ECLAT)); rond(c, 62, 64, 2.6); } },
  may: { groupe: 'tim', nom: ['Mây', 'Nuage', 'Cloud'], h: 66, dessiner: (c) => { plein(c, 'M20 60C9 60 3 52 3 44C3 35 10 28 19 28C21 14 33 5 46 6C57 6 66 13 69 23C71 22 73 22 75 22C88 22 97 31 97 42C97 53 88 60 78 60Z'); creux(c, () => trait(c, 'M31 34C31 26 37 20 45 20M66 37C69 33 74 32 79 34', 2.6)); } },

  // ---------- nơ và ren ----------
  no: { groupe: 'no', nom: ['Nơ', 'Nœud', 'Bow'], dessiner: (c) => { miroir(c, () => { plein(c, 'M47 48C42 64 32 78 17 88L31 87L35 97C46 84 52 66 53 50Z'); creux(c, () => trait(c, 'M46 57C42 68 36 77 28 85', 1.5)); }); miroir(c, () => { pose(c, boucle, 1.2); creux(c, () => trait(c, 'M46 43C36 34 26 30 17 31M46 47C36 48 26 51 19 50', 1.7)); }); creux(c, () => doux(c, 'M45 39H55V50H45Z', 5)); doux(c, 'M45 39H55V50H45Z', 3.4); } },
  'no-dai': { groupe: 'no', nom: ['Nơ dây dài', 'Nœud à longs rubans', 'Long ribbon bow'], dessiner: (c) => {
    plein(c, 'M46 30C36 44 40 56 33 68C29 76 24 84 22 95L30 90L36 98C38 84 46 74 47 60C48 48 50 40 52 30Z'); plein(c, 'M54 30C64 42 58 52 65 64C70 72 76 78 79 90L70 87L65 95C62 82 54 74 53 60C52 48 50 40 48 30Z');
    creux(c, () => trait(c, 'M50 33V70', 1.6)); dans(c, 14, -4, 0, 0.72, () => miroir(c, () => { pose(c, boucle, 1.6); creux(c, () => trait(c, 'M46 43C36 34 26 30 17 31M46 47C36 48 26 51 19 50', 2.2)); })); creux(c, () => doux(c, 'M47 24H53V32H47Z', 4.4)); doux(c, 'M47 24H53V32H47Z', 2.8);
  } },
  'no-manh': { groupe: 'no', nom: ['Nơ mảnh', 'Nœud au trait', 'Thin bow'], dessiner: (c) => { miroir(c, () => { trait(c, 'M49 38C34 10 8 8 7 26C7 42 32 44 49 39', 3.4); trait(c, 'M48 41C44 58 36 66 30 74C25 81 24 88 28 94', 3.4); }); creux(c, () => dans(c, 38, 29, 0, 0.24, () => { c.lineWidth = 20; c.stroke(new Path2D(COEUR)); })); dans(c, 38, 29, 0, 0.24, () => plein(c, COEUR)); } },
  'no-buom': { groupe: 'no', nom: ['Nơ bướm', 'Nœud papillon', 'Bow tie'], h: 60, dessiner: (c) => { miroir(c, () => { doux(c, 'M46 26C34 12 20 8 8 9C6 22 6 38 8 51C20 52 34 48 46 34Z', 2); creux(c, () => { trait(c, 'M44 28C34 24 26 22 19 23M44 32C34 36 26 38 19 37', 1.8); }); }); creux(c, () => doux(c, 'M46 23H54V37H46Z', 5)); doux(c, 'M46 23H54V37H46Z', 3.4); } },
  'khan-ren': { groupe: 'no', nom: ['Khăn ren', 'Napperon', 'Doily'], dessiner: (c) => {
    autour(c, 20, 50, 50, () => rond(c, 0, -42.5, 6.6)); rond(c, 50, 50, 42);
    creux(c, () => { autour(c, 20, 50, 50, () => rond(c, 0, -43, 2.5)); autour(c, 20, 50, 50, () => rond(c, 0, -34.5, 2.7, 3.6), Math.PI / 20); c.lineWidth = 1.5; for (const r of [29, 12.5]) { c.beginPath(); c.arc(50, 50, r, 0, 7); c.stroke(); } autour(c, 10, 50, 50, () => plein(c, 'M0 -14.5C-4.4 -19 -4 -25 0 -27C4 -25 4.4 -19 0 -14.5Z')); autour(c, 10, 50, 50, () => rond(c, 0, -25, 1.3), Math.PI / 10); autour(c, 6, 50, 50, () => rond(c, 0, -7, 1.7, 2.8)); rond(c, 50, 50, 1.6); });
  } },
  'vien-ren': { groupe: 'no', nom: ['Dải ren', 'Bande de dentelle', 'Lace trim'], w: 220, h: 44, dessiner: (c) => { c.fillRect(0, 4, 220, 17); for (let i = 0; i < 10; i++) rond(c, 11 + i * 22, 23, 11, 15); creux(c, () => { c.fillRect(0, 8.4, 220, 1.4); for (let i = 0; i < 20; i++) rond(c, 5.5 + i * 11, 14.4, 1.9); for (let i = 0; i < 10; i++) { const x = 11 + i * 22; autour(c, 5, x, 25, () => rond(c, 0, -3.7, 1.5, 2.2), Math.PI); for (const a of [-1, -0.5, 0, 0.5, 1]) rond(c, x + Math.sin(a) * 8.3, 23 + Math.cos(a) * 11.8, 0.95); } for (let i = 1; i < 10; i++) rond(c, i * 22, 20.5, 1.5); }); } },
  xoan: { groupe: 'no', nom: ['Vòng xoắn', 'Spirale', 'Spiral'], dessiner: (c) => trait(c, spirale(50, 50, 2, 45, 3.1, 0.6), 4.6) },
  'xoan-doi': { groupe: 'no', nom: ['Nét uốn', 'Volute', 'Scroll'], dessiner: (c) => { trait(c, `${spirale(66, 25, 2, 18, 1.55, 2.6)}C82 48 15.8 48 15.8 75`, 3.6); trait(c, spirale(34, 75, 2, 18.2, 1.55, -0.314), 3.6); dans(c, 62, 52, 1.9, 0.5, () => plein(c, FEUILLE)); dans(c, 40, 50, -1.2, 0.5, () => plein(c, FEUILLE)); } },

  // ---------- dễ thương ----------
  tho: { groupe: 'xinh', nom: ['Thỏ con', 'Lapin', 'Bunny'], dessiner: (c) => { miroir(c, () => { plein(c, 'M46 48C30 46 25 26 28 11C30 2 40 2 43 11C47 22 49 34 49 46Z'); creux(c, () => plein(c, 'M41 38C35 32 33 21 34 14C35 10 38 10 39 14C41 21 42 30 41 38Z')); }); plein(c, 'M50 38C74 38 86 52 86 68C86 86 71 96 50 96C29 96 14 86 14 68C14 52 26 38 50 38Z'); creux(c, () => { yeuxFermes(c, 66, 17, 5); plein(c, 'M46.5 73H53.5L50 77.5Z'); trait(c, 'M50 77V80M50 80Q46 85 42.5 81.5M50 80Q54 85 57.5 81.5', 2); rond(c, 25, 76, 4, 2.6); rond(c, 75, 76, 4, 2.6); }); } },
  meo: { groupe: 'xinh', nom: ['Mèo con', 'Chat', 'Kitty'], dessiner: (c) => { doux(c, 'M16 14C24 18 32 25 37 31C45 29 55 29 63 31C68 25 76 18 84 14C88 28 90 40 89 56C88 78 72 88 50 88C28 88 12 78 11 56C10 40 12 28 16 14Z', 3.4); creux(c, () => { rond(c, 32, 55, 4.2, 5.4); rond(c, 68, 55, 4.2, 5.4); plein(c, 'M46 62H54L50 67Z'); trait(c, 'M50 66V69M50 69Q45 75 40.5 70.5M50 69Q55 75 59.5 70.5', 2.2); trait(c, 'M11 61L23 63M11 71L23 69M89 61L77 63M89 71L77 69', 1.8); }); } },
  gau: { groupe: 'xinh', nom: ['Gấu bông', 'Ourson', 'Teddy'], dessiner: (c) => { miroir(c, () => { rond(c, 22, 25, 16); creux(c, () => rond(c, 22, 25, 7.6)); }); creux(c, () => rond(c, 50, 55, 43.6, 39.6)); rond(c, 50, 55, 42, 38); creux(c, () => { rond(c, 33, 50, 3.6); rond(c, 67, 50, 3.6); c.lineWidth = 2; c.beginPath(); c.ellipse(50, 67, 15, 12, 0, 0, 7); c.stroke(); rond(c, 50, 62, 4.6, 3.2); trait(c, 'M50 65V69M50 69Q46 74 42.5 70.5M50 69Q54 74 57.5 70.5', 2); }); } },
  canh: { groupe: 'xinh', nom: ['Đôi cánh', 'Ailes', 'Wings'], h: 66, dessiner: (c) => miroir(c, () => { plein(c, 'M47 30C42 14 26 3 4 5C3 12 6 17 10 20C6 24 9 31 16 33C13 39 19 45 26 44C26 51 33 56 40 52C46 49 49 40 47 30Z'); creux(c, () => trait(c, 'M10 20C20 22 29 24 37 30M16 33C24 33 32 34 38 38M26 44C31 42 36 42 40 43', 1.8)); }) },
  so: { groupe: 'xinh', nom: ['Vỏ sò', 'Coquillage', 'Seashell'], dessiner: (c) => { const n = 9, a = (i: number) => -1.62 + (i / n) * 3.24, R = (t: number) => 53 - 15 * Math.pow(Math.abs(t) / 1.62, 1.6), P = (t: number, r: number) => `${(50 + Math.sin(t) * r).toFixed(1)} ${(68 - Math.cos(t) * r).toFixed(1)}`; let d = `M42 86C30 84 18 78 ${P(a(0), R(a(0)))}`; for (let i = 0; i < n; i++) { const m = (a(i) + a(i + 1)) / 2; d += `Q${P(m, R(m) + 14)} ${P(a(i + 1), R(a(i + 1)))}`; } doux(c, `${d}C82 78 70 84 58 86Z`, 1.6); doux(c, 'M33 84C42 88 58 88 67 84L64 94H36Z', 2); creux(c, () => { for (let i = 1; i < n; i++) { const t = a(i); trait(c, `M${50 + Math.sin(t) * 7} ${80 - Math.cos(t) * 6}Q${P(t * 0.86, R(t) * 0.55)} ${P(t, R(t) - 5)}`, 1.9); } trait(c, 'M34 84.6C43 88 57 88 66 84.6', 1.7); }); } },
  buom: { groupe: 'xinh', nom: ['Bươm bướm', 'Papillon', 'Butterfly'], dessiner: (c) => { miroir(c, () => { plein(c, 'M48 48C42 26 26 10 9 12C1 14 4 38 14 47C20 53 34 54 48 51Z'); plein(c, 'M48 53C34 54 20 58 17 69C14 82 24 92 33 88C42 84 47 68 48 53Z'); creux(c, () => { plein(c, 'M39 42C33 30 24 22 15 21C13 28 17 38 23 42C28 45 34 45 39 42Z'); rond(c, 30, 71, 6.4, 8.6, 0.5); }); rond(c, 23, 32, 3.4, 4.6, -0.5); rond(c, 30, 71, 2.6, 4, 0.5); trait(c, 'M49.6 38C47 28 43 20 38 16', 1.8); rond(c, 38, 15.6, 2.2); }); creux(c, () => trait(c, 'M50 36V78', 8)); trait(c, 'M50 39V77', 5); } },
  cherry: { groupe: 'xinh', nom: ['Cherry', 'Cerises', 'Cherries'], dessiner: (c) => { trait(c, 'M62 9C44 24 32 40 29 62M62 9C66 30 70 44 71 64', 3); plein(c, 'M62 10C74 0 88 4 96 14C86 26 70 24 62 10Z'); creux(c, () => trait(c, 'M67 11C75 11 82 13 88 15', 1.5)); for (const [x, y] of [[27, 75], [71, 78]]) { plein(c, `M${x} ${y - 14}C${x + 12} ${y - 24} ${x + 23} ${y - 12} ${x + 20} ${y + 3}C${x + 17} ${y + 21} ${x - 17} ${y + 21} ${x - 20} ${y + 3}C${x - 23} ${y - 12} ${x - 12} ${y - 24} ${x} ${y - 14}Z`); creux(c, () => trait(c, `M${x - 12} ${y + 2}C${x - 13} ${y - 5} ${x - 10} ${y - 9} ${x - 7} ${y - 10}`, 2.8)); } } },
  'hoa-cuoi': { groupe: 'xinh', nom: ['Hoa cười', 'Fleur souriante', 'Smiling flower'], dessiner: (c) => { autour(c, 7, 50, 50, () => rond(c, 0, -29, 17.6)); rond(c, 50, 50, 29); creux(c, () => { rond(c, 41, 45, 3.2, 4.6); rond(c, 59, 45, 3.2, 4.6); trait(c, 'M37 55Q50 70 63 55', 3); }); } },
  'tra-sua': { groupe: 'xinh', nom: ['Trà sữa', 'Thé aux perles', 'Bubble tea'], dessiner: (c) => { trait(c, 'M54 30L62 4', 5.4); doux(c, 'M27 33C28 17 39 13 50 13C61 13 72 17 73 33Z', 1); creux(c, () => trait(c, 'M20 35.5H80', 2)); doux(c, 'M24 38H76V41H24Z', 2); creux(c, () => trait(c, 'M20 44.8H80', 1.8)); doux(c, 'M29 48H71L66 93H34Z', 2.6); creux(c, () => { trait(c, 'M33 58C39 54 45 62 51 58C57 54 62 61 68 58', 2.2); for (const [x, y] of [[39, 88], [47, 89], [55, 88], [62, 86], [42, 80], [51, 81], [59, 79], [37, 74], [49, 72], [61, 71]]) rond(c, x, y, 3.1); }); } },

  // ---------- kẹp và ghim ----------
  'kim-bang': { groupe: 'kep', nom: ['Kim băng', 'Épingle à nourrice', 'Safety pin'], dessiner: (c) => dans(c, 50, 46, -0.62, 1, () => { trait(c, 'M-37 8H31M-37 -8C-20 -14 10 -11 31 -7', 3); c.lineWidth = 3; c.beginPath(); c.arc(-39, 0, 8, 0.6, 5.7); c.stroke(); doux(c, 'M30 -10C41 -11 46 -6 46 0C46 6 41 11 30 10Z', 1.6); creux(c, () => trait(c, 'M33 6H38', 2.4)); dans(c, -4, 9, 0.62, 1, () => { c.lineWidth = 2; c.beginPath(); c.arc(0, 3, 4, 0, 7); c.stroke(); fleurette(c, 0, 19, 14); }); }) },
  'kep-toc': { groupe: 'kep', nom: ['Kẹp tóc', 'Barrette clic-clac', 'Snap clip'], dessiner: (c) => dans(c, 50, 50, 0.7, 1, () => { doux(c, 'M0 -46C9 -46 13 -38 13 -28C13 -4 8 24 0 46C-8 24 -13 -4 -13 -28C-13 -38 -9 -46 0 -46Z', 2); creux(c, () => { trait(c, 'M-7 -22C-7 0 -4 18 0 30C4 18 7 0 7 -22', 2.4); rond(c, 0, -34, 3.6); rond(c, 0, 37, 1.6); }); for (const y of [-19, -7]) dans(c, 0, y, 0, 0.09, () => { c.translate(-50, -50); plein(c, COEUR); }); }) },
  'kep-cang-cua': { groupe: 'kep', nom: ['Kẹp càng cua', 'Pince crabe', 'Claw clip'], h: 84, dessiner: (c) => { miroir(c, () => { doux(c, 'M46 25C40 12 28 5 17 8C24 13 29 20 31 28C16 32 7 44 7 58C8 66 10 72 14 77C17 72 19 67 20 61C22 68 25 74 29 79C32 73 33 68 33 62C36 69 39 74 43 78C46 72 47 66 47 58V34Z', 1.2); creux(c, () => { trait(c, 'M15 52C18 43 26 38 39 37', 2.2); rond(c, 26, 50, 3.4, 5.4, 0.25); rond(c, 38, 48, 3.4, 5.4, 0.1); }); }); creux(c, () => { trait(c, 'M50 30V84', 2.6); rond(c, 50, 30, 9.6); }); c.lineWidth = 3.4; c.beginPath(); c.arc(50, 30, 6, 0, 7); c.stroke(); } },
  'kep-buom': { groupe: 'kep', nom: ['Kẹp giấy', 'Pince à dessin', 'Bulldog clip'], dessiner: (c) => { rond(c, 50, 24, 19); creux(c, () => rond(c, 50, 23, 9)); plein(c, 'M39 36H61L64 56H36Z'); doux(c, 'M12 57H88C89 66 90 74 91 84H9C10 74 11 66 12 57Z', 2.4); creux(c, () => { trait(c, 'M10 74H90', 1.8); trait(c, 'M36 50H64', 1.8); rond(c, 22, 65, 2.2); rond(c, 78, 65, 2.2); }); } },
  'kep-go': { groupe: 'kep', nom: ['Kẹp gỗ', 'Pince à linge', 'Clothes peg'], dessiner: (c) => dans(c, 50, 50, 0.32, 1, () => { doux(c, 'M-12 -46H-3V10L-5 46H-10C-14 20 -14 -10 -12 -46Z', 1.6); doux(c, 'M12 -46H3V10L5 46H10C14 20 14 -10 12 -46Z', 1.6); creux(c, () => trait(c, 'M-18 -8H18', 11)); doux(c, 'M-15 -11H15V-5H-15Z', 2); creux(c, () => trait(c, 'M-6 -13V-3M0 -13V-3M6 -13V-3', 1.4)); }) },
  'bang-dinh': { groupe: 'kep', nom: ['Băng dính', 'Ruban adhésif', 'Washi tape'], w: 160, h: 44, dessiner: (c) => { let d = 'M4 4'; for (let i = 0; i < 6; i++) d += `L${i % 2 ? 4 : 8} ${4 + (i + 0.5) * 6}`; d += 'L4 40H156'; for (let i = 0; i < 6; i++) d += `L${i % 2 ? 152 : 156} ${40 - (i + 0.5) * 6}`; plein(c, `${d}L156 4Z`); creux(c, () => { for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) dans(c, 17 + i * 16 + (j ? 8 : 0) - 4, 10 + j * 16, 0, 0.09, () => plein(c, COEUR)); }); } },
  chuong: { groupe: 'kep', nom: ['Lục lạc', 'Grelot', 'Jingle bell'], dessiner: (c) => { c.lineWidth = 4; c.beginPath(); c.arc(50, 14, 9, 0, 7); c.stroke(); rond(c, 50, 60, 36); creux(c, () => { trait(c, 'M10 54H90M10 61H90', 2); rond(c, 34, 74, 3.8); rond(c, 66, 74, 3.8); trait(c, 'M50 72V100', 5); rond(c, 50, 74, 5); trait(c, 'M26 48C28 40 33 35 39 32', 3); }); } },

  // ---------- giáng sinh ----------
  'cay-thong': { groupe: 'noel', nom: ['Cây thông', 'Sapin', 'Christmas tree'], dessiner: (c) => { plein(c, 'M44 80H56V96H44Z'); doux(c, 'M50 52C44 64 32 75 17 82C27 86 38 80 44 84C48 87 52 87 56 84C62 80 73 86 83 82C68 75 56 64 50 52Z', 1.4); creux(c, () => trait(c, 'M20 68.5C30 71 40 65 45 68C49 70.5 51 70.5 55 68C60 65 70 71 80 68.5', 2)); doux(c, 'M50 32C44 44 35 53 24 59C32 63 40 57 45 61C49 63 51 63 55 61C60 57 68 63 76 59C65 53 56 44 50 32Z', 1.4); doux(c, 'M50 14C45 26 38 34 30 39C36 42 42 38 46 40C49 42 51 42 54 40C58 38 64 42 70 39C62 34 55 26 50 14Z', 1.4); creux(c, () => { plein(c, etoile(12.6, 5.4, 5, 50, 13)); for (const [x, y] of [[48, 33], [40, 53], [57, 51], [33, 77], [50, 74], [66, 76]]) rond(c, x, y, 2.5); }); plein(c, etoile(11, 4.6, 5, 50, 12)); } },
  'bong-tuyet': { groupe: 'noel', nom: ['Bông tuyết', 'Flocon', 'Snowflake'], dessiner: (c) => { autour(c, 6, 50, 50, () => { trait(c, 'M0 0V-45M0 -28L-10 -38M0 -28L10 -38M0 -15L-8.4 -23M0 -15L8.4 -23', 3.5); rond(c, 0, -45, 3); }); creux(c, () => plein(c, etoile(7, 4.2, 6))); } },
  'keo-gay': { groupe: 'noel', nom: ['Kẹo gậy', 'Sucre d’orge', 'Candy cane'], dessiner: (c) => { const d = 'M37 92V31C37 4 76 4 76 31V38'; trait(c, d, 15); creux(c, () => { trait(c, 'M27 84L47 74M27 68L47 58M27 52L47 42M27 35L48 28M38 9L51 23M66 4L62 22M86 20L68 31', 4.4); }); } },
  'nguoi-tuyet': { groupe: 'noel', nom: ['Người tuyết', 'Bonhomme de neige', 'Snowman'], dessiner: (c) => { trait(c, 'M27 60L8 46M12 49L8 56M12 49L6 47M73 60L92 46M88 49L92 56M88 49L94 47', 2.6); rond(c, 50, 72, 26, 25); creux(c, () => rond(c, 50, 36, 19.4)); rond(c, 50, 36, 18); creux(c, () => { rond(c, 43.5, 34, 2.4); rond(c, 56.5, 34, 2.4); plein(c, 'M49 38L62 41.5L49 43Z'); rond(c, 50, 68, 2.4); rond(c, 50, 78, 2.4); rond(c, 50, 88, 2.4); trait(c, 'M33 23.5H67', 2.2); }); doux(c, 'M31 19H69V20.6H31Z', 1.8); doux(c, 'M39 3H61V18H39Z', 1.8); creux(c, () => trait(c, 'M36 14H64', 2.4)); pose(c, 'M33 50C42 57 58 57 67 50L69 56C64 59 61 60 58 61L63 76L54 77L51 62C44 62 36 60 31 56Z', 1.3); } },
  tat: { groupe: 'noel', nom: ['Tất Noel', 'Chaussette de Noël', 'Stocking'], dessiner: (c) => { c.lineWidth = 3; c.beginPath(); c.arc(69, 8, 5, 0, 7); c.stroke(); doux(c, 'M33 12H72V24H33Z', 3); creux(c, () => trait(c, 'M28 29.4H78', 2.2)); doux(c, 'M37 32H69V60C69 76 58 82 46 90C36 97 20 95 16 86C12 77 20 70 29 67C35 65 37 62 37 56Z', 2); creux(c, () => { trait(c, 'M19 75C27 75 34 82 35 94', 2); trait(c, 'M72 54C63 54 56 60 55 70C55 76 57 81 61 83', 2); plein(c, etoile(8, 3.4, 5, 52, 45)); }); } },
  'banh-gung': { groupe: 'noel', nom: ['Bánh gừng', 'Bonhomme d’épices', 'Gingerbread man'], dessiner: (c) => { rond(c, 50, 23, 19); trait(c, 'M22 47H78', 17); trait(c, 'M44 62L33 86M56 62L67 86', 18); doux(c, 'M38 42H62V66H38Z', 4); creux(c, () => { rond(c, 43.5, 21, 2.3); rond(c, 56.5, 21, 2.3); trait(c, 'M43 28.5Q50 35 57 28.5', 2.2); rond(c, 50, 51, 2.5); rond(c, 50, 61, 2.5); trait(c, 'M19.5 40.5Q23 44 19.5 47.5Q16 51 19.5 54.5M80.5 40.5Q77 44 80.5 47.5Q84 51 80.5 54.5M24.5 80.5Q30 79 32 83Q35 87 40 86M75.5 80.5Q70 79 68 83Q65 87 60 86', 2); }); } },
  'nhua-ruoi': { groupe: 'noel', nom: ['Lá ô rô', 'Houx', 'Holly'], dessiner: (c) => { const f = 'M0 0C-8 -4 -13 -2 -16 -4C-13 -9 -13 -13 -11 -16C-15 -18 -17 -20 -18 -24C-13 -24 -11 -27 -9 -30C-11 -34 -12 -37 -11 -41C-7 -39 -4 -41 0 -50C4 -41 7 -39 11 -41C12 -37 11 -34 9 -30C11 -27 13 -24 18 -24C17 -20 15 -18 11 -16C13 -13 13 -9 16 -4C13 -2 8 -4 0 0Z'; for (const s of [-1, 1]) dans(c, 50 + s * 3, 58, s * 1.02, 1.02, () => { plein(c, f); creux(c, () => trait(c, 'M0 -8V-40M0 -17L-7 -21M0 -17L7 -21M0 -28L-6 -32M0 -28L6 -32', 1.5)); }); dans(c, 50, 54, Math.PI, 0.72, () => { creux(c, () => { c.lineWidth = 5; c.stroke(new Path2D(f)); c.fill(new Path2D(f)); }); plein(c, f); creux(c, () => trait(c, 'M0 -16V-40', 1.9)); }); for (const [x, y] of [[40, 58], [60, 58], [50, 45]]) { creux(c, () => rond(c, x, y, 10.6)); rond(c, x, y, 9.2); creux(c, () => trait(c, `M${x - 5} ${y - 1}Q${x - 4} ${y - 5} ${x} ${y - 5.4}`, 1.8)); } } },
  qua: { groupe: 'noel', nom: ['Hộp quà', 'Cadeau', 'Gift'], dessiner: (c) => { trait(c, 'M50 33C40 6 18 8 22 21C25 31 41 33 50 33M50 33C60 6 82 8 78 21C75 31 59 33 50 33', 5); doux(c, 'M11 36H89V48H11Z', 2.4); creux(c, () => trait(c, 'M5 53H95', 2)); doux(c, 'M17 56H83V93H17Z', 2.4); creux(c, () => trait(c, 'M43.5 35V97M56.5 35V97', 2)); } },
  'mu-noel': { groupe: 'noel', nom: ['Mũ Noel', 'Bonnet de Noël', 'Santa hat'], dessiner: (c) => { plein(c, 'M16 68C18 40 34 14 60 12C76 11 86 24 88 48L80 50C76 40 72 36 67 34C74 46 78 56 80 68Z'); creux(c, () => { trait(c, 'M67 34C60 29 54 27 47 28', 2); rond(c, 85, 55, 11.6); trait(c, 'M8 68.6H92', 2.4); }); rond(c, 85, 55, 9.8); doux(c, 'M15 74H83C88 74 88 88 83 88H15C10 88 10 74 15 74Z', 3); } },
  'tuan-loc': { groupe: 'noel', nom: ['Tuần lộc', 'Renne', 'Reindeer'], dessiner: (c) => { miroir(c, () => { trait(c, 'M42 42C34 34 26 28 23 8M29 27C22 26 14 22 10 14M34 34C32 26 33 20 37 13', 4.2); plein(c, 'M36 50C26 42 16 42 9 47C14 57 26 61 36 58Z'); }); plein(c, 'M50 38C64 38 70 47 69 58C68 68 65 74 65 82C65 91 58 96 50 96C42 96 35 91 35 82C35 74 32 68 31 58C30 47 36 38 50 38Z'); creux(c, () => { yeuxFermes(c, 60, 9.5, 3.6); rond(c, 50, 82, 7, 5.6); trait(c, 'M50 87V91', 1.8); }); } },

  // ---------- việt nam ----------
  'non-la': { groupe: 'viet', nom: ['Nón lá', 'Chapeau conique', 'Conical hat'], h: 74, dessiner: (c) => { trait(c, 'M22 44C24 66 38 72 50 71C62 72 76 66 78 44', 2.4); doux(c, 'M50 6C60 20 78 36 95 46C82 54 66 56 50 56C34 56 18 54 5 46C22 36 40 20 50 6Z', 1.8); creux(c, () => { trait(c, 'M42 18Q50 21 58 18M32 28.5Q50 34.5 68 28.5M20 38.5Q50 48.5 80 38.5', 1.7); trait(c, 'M50 10V54M48 12C42 28 34 42 26 53M52 12C58 28 66 42 74 53', 1); }); } },
  'den-long': { groupe: 'viet', nom: ['Đèn lồng', 'Lampion', 'Lantern'], w: 84, dessiner: (c) => { trait(c, 'M42 3V12', 2.4); doux(c, 'M32 12H52V16H32Z', 1.6); plein(c, 'M31 19.5H53C72 24 80 34 78 45C76 56 60 63 54 72H30C24 63 8 56 6 45C4 34 12 24 31 19.5Z'); creux(c, () => trait(c, 'M42 18V73M37 18C26 30 25 48 37 73M47 18C58 30 59 48 47 73M31 19C12 30 14 48 32 73M53 19C72 30 70 48 52 73', 1.6)); doux(c, 'M32 75.4H52V78H32Z', 1.5); trait(c, 'M34 81V90M39.3 81V94M44.7 81V94M50 81V90', 2); } },
  'chuon-chuon': { groupe: 'viet', nom: ['Chuồn chuồn', 'Libellule', 'Dragonfly'], dessiner: (c) => dans(c, 49, 47, 0.42, 0.9, () => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); plein(c, 'M3 -20C16 -36 38 -40 47 -32C48 -24 26 -14 3 -14Z'); plein(c, 'M3 -11C20 -10 40 -4 43 5C39 12 16 2 3 -6Z'); creux(c, () => trait(c, 'M8 -19C20 -28 32 -31 41 -30M8 -9C20 -6 30 -2 37 4', 1.5)); c.restore(); } creux(c, () => trait(c, 'M0 -30V44', 8)); rond(c, 0, -29, 6.4, 5.4); rond(c, 0, -15, 4.2, 9.6); trait(c, 'M0 -6V44', 3.6); creux(c, () => { for (let y = 3; y < 42; y += 8) trait(c, `M-4 ${y}H4`, 1.2); }); }) },
  'to-pho': { groupe: 'viet', nom: ['Tô phở', 'Bol de phở', 'Bowl of phở'], dessiner: (c) => { trait(c, 'M44 30C37 23 49 17 43 8M58 30C51 23 63 17 57 8', 3.2); trait(c, 'M68 46L90 16M74 48L96 21', 3); creux(c, () => trait(c, 'M6 49H94', 6)); doux(c, 'M8 46C22 38 78 38 92 46Z', 1); creux(c, () => trait(c, 'M4 49.4H96', 2)); doux(c, 'M8 53H92C91 70 81 82 67 87H33C19 82 9 70 8 53Z', 1.6); doux(c, 'M36 91H64V94H36Z', 1.8); creux(c, () => { trait(c, 'M14 62C24 68 32 58 42 64C52 70 58 58 68 64C76 68 82 60 88 62', 2.2); }); } },
  'xe-dap': { groupe: 'viet', nom: ['Xe đạp chở hoa', 'Vélo fleuri', 'Flower bicycle'], h: 74, dessiner: (c) => dans(c, 6, 5, 0, 0.93, () => { for (const x of [21, 78]) { c.lineWidth = 3; c.beginPath(); c.arc(x, 53, 17, 0, 7); c.stroke(); autour(c, 8, x, 53, () => trait(c, 'M0 -2V-16', 0.8)); rond(c, x, 53, 3); } trait(c, 'M21 53L36 30H68L49 54H21M36 30L49 54M66 22L78 53M60 20H70', 3); trait(c, 'M34 24L37 32', 3); doux(c, 'M27 22H41V24H30Z', 1.6); rond(c, 49, 54, 4.4); doux(c, 'M4 27H24L21 36H7Z', 1.4); for (const [x, y, r] of [[5, 18, 6], [15, 12, 7], [24, 19, 6]]) { creux(c, () => rond(c, x, y, r + 0.6)); fleurette(c, x, y, r + 1.4, x); } }) },
  // ---------- tết ----------
  'li-xi': { groupe: 'tet', nom: ['Bao lì xì', 'Enveloppe de vœux', 'Lucky envelope'], w: 74, dessiner: (c) => dans(c, 37, 53, 0.09, 1, () => {
    for (const [a, x, y] of [[0.13, 6, -46], [-0.1, -5, -43]]) dans(c, x, y, a, 1, () => { pose(c, 'M-19 0H19V34H-19Z', 1.3); creux(c, () => { trait(c, 'M-15 26V4H15V26', 1.2); rond(c, 0, 12, 5); }); });
    creux(c, () => doux(c, 'M-28 -25H28V40H-28Z', 4.6)); doux(c, 'M-28 -25H28V40H-28Z', 3); creux(c, () => { trait(c, 'M-31 -25C-20 -9 -9 -3 0 -3C9 -3 20 -9 31 -25', 1.8); rond(c, 0, -4, 8.4); }); rond(c, 0, -4, 6.8);
    maiCreux(c, 0, 21, 14); creux(c, () => { rond(c, 0, -4, 2.2); for (const s of [-1, 1]) for (const [x, y] of [[21, 9], [21, 33]]) rond(c, s * x, y, 1.7); });
  }) },
  'banh-chung': { groupe: 'tet', nom: ['Bánh chưng', 'Gâteau de riz', 'Rice cake'], h: 94, dessiner: (c) => {
    // toujours par paire, comme on les offre : seul et à plat, un carré ficelé se lit comme une fenêtre
    const lat = [-11, 11].flatMap((k) => [`M${k} -33V33`, `M-33 ${k}H33`]).join(''), brins = [-12.5, -9.5, 9.5, 12.5].flatMap((k) => [`M${k} -36V36`, `M-36 ${k}H36`]).join('');
    const gateau = (x: number, y: number, a: number, noeud: boolean) => dans(c, x, y, a, 1, () => {
      creux(c, () => doux(c, 'M-27 -27H27V27H-27Z', 6)); doux(c, 'M-27 -27H27V27H-27Z', 4); trait(c, lat, 4.4);
      creux(c, () => trait(c, brins, 1.3));
      if (noeud) { const d = 'M11 -11C15 -22 25 -23 23 -17C21 -12 15 -11 11 -11C4 -10 0 -4 2 0M11 -11C16 -6 18 -2 17 3'; creux(c, () => trait(c, d, 6)); trait(c, d, 2.8); }
    });
    dans(c, 2.5, 5, 0, 0.94, () => { gateau(62, 35, 0.3, false); gateau(38, 54, -0.1, true); });
  } },
  de: { groupe: 'tet', nom: ['Dê con', 'Chevreau', 'Baby goat'], dessiner: (c) => {
    plein(c, 'M80 56C80 45 87 39 95 42C95 50 91 57 84 61Z'); for (const x of [51, 71]) doux(c, `M${x} 68H${x + 6}L${x + 5} 93H${x + 1}Z`, 1.6);
    pose(c, 'M38 56C50 49 72 47 82 54C89 60 88 70 85 77L84 95H75L73 79C65 82 56 82 50 80L48 95H39L37 74Z', 1.2); creux(c, () => { trait(c, 'M38 90H50M74 90H86', 1.5); });
    maiCreux(c, 69, 64, 8);
    pose(c, 'M29 57C28 66 31 73 34 77C37 73 40 66 39 57Z', 1.4);
    miroir(c, () => { pose(c, 'M22 29C12 26 3 34 2 47C11 50 21 43 25 35Z', 1.4); creux(c, () => trait(c, 'M18 34C13 35 9 39 7 43', 1.7)); pose(c, 'M25 22C20 16 19 9 23 3C29 7 32 13 32 20Z', 1.2); creux(c, () => trait(c, 'M21 13L28 10M23 18L31 15', 1.2)); }, 34);
    pose(c, 'M34 16C46 16 52 24 51 34C50 43 44 46 43 53C42 60 39 63 34 63C29 63 26 60 25 53C24 46 18 43 17 34C16 24 22 16 34 16Z', 1.5);
    creux(c, () => { for (const s of [-1, 1]) { rond(c, 34 + s * 9, 36, 3.6, 4.2); rond(c, 34 + s * 2.6, 52, 1.1, 1.5, s * 0.5); } trait(c, 'M34 54.5V56.5M34 56.5Q31.5 59.5 29.5 57.5M34 56.5Q36.5 59.5 38.5 57.5M30 18Q31 25 34 26Q37 25 38 18', 1.5); });
    for (const s of [-1, 1]) rond(c, 34 + s * 8.4, 36.6, 2.2, 2.8);
  } },
  'dua-hau': { groupe: 'tet', nom: ['Dưa hấu', 'Pastèque', 'Watermelon'], dessiner: (c) => {
    trait(c, 'M38 13C37 7 41 3 46 4', 3.2); rond(c, 40, 47, 38, 36);
    creux(c, () => { for (const k of [-0.86, -0.46, 0, 0.46, 0.86]) { let d = ''; for (let i = 0; i <= 90; i++) { const t = i / 90, y = 12 + t * 70, x = 40 + k * 37 * Math.sin(Math.PI * Math.min(0.97, 0.05 + t * 0.93)) + Math.sin(t * 40) * 1.7; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; } trait(c, d, 3); } });
    dans(c, 63, 59, -0.2, 1, () => { pose(c, 'M-34 0H34A34 34 0 0 1 -34 0Z', 2.2); creux(c, () => { trait(c, 'M-27.5 0A27.5 27.5 0 0 0 27.5 0', 2); for (const [x, y, a] of [[-16, 6, 0.5], [-5.5, 7, 0.15], [5.5, 7, -0.15], [16, 6, -0.5], [-10, 16, 0.4], [0, 18, 0], [10, 16, -0.4]]) dans(c, x, y, a, 1, () => plein(c, 'M0 -3.4C2.6 0 2.4 3 0 3C-2.4 3 -2.6 0 0 -3.4Z')); }); });
  } },
  'mam-qua': { groupe: 'tet', nom: ['Mâm ngũ quả', 'Cinq fruits', 'Five-fruit tray'], dessiner: (c) => {
    // le buồng chuối tient les autres fruits dans sa main ouverte
    miroir(c, () => { for (const [d, n] of [['M48 80C21 80 4 64 3 43L2 37L8 36L10 42C15 55 30 65 50 67Z', 'M7 46C12 62 26 72 42 74'], ['M49 73C28 71 13 53 13 34L12 28L18 27L20 33C23 47 34 57 50 60Z', 'M17 38C20 52 29 62 40 66'], ['M50 64C34 60 25 45 26 26L25.5 20L31 20L32.5 26C33 38 40 47 50 53Z', '']]) { pose(c, d, 1.1); if (n) creux(c, () => trait(c, n, 1.2)); } creux(c, () => trait(c, 'M0 42.5L12 40.5M10 33.5L22 31.5M23 25.5H34', 1.3)); });
    creux(c, () => rond(c, 50, 40, 18.6)); rond(c, 50, 40, 17.2); pose(c, 'M50 23C50 13 60 8 71 10C70 19 61 25 50 23Z', 1.2); creux(c, () => { trait(c, 'M54 20Q60 15 66 13', 1.2); trait(c, 'M39 39C40 33 43 30 47 29', 2.2); });
    for (const [x, y, r] of [[29, 69, 10], [71, 69, 10], [50, 67, 12.5]]) { creux(c, () => rond(c, x, y, r + 1.4)); rond(c, x, y, r); }
    creux(c, () => { autour(c, 4, 50, 60, () => plein(c, 'M0 0C-3 -2 -3 -5 0 -7C3 -5 3 -2 0 0Z'), Math.PI / 4); for (const x of [29, 71]) { rond(c, x, 63, 1.4); trait(c, `M${x - 6} 70Q${x - 6} 66 ${x - 3} 64.5`, 1.5); } trait(c, 'M4 78H96', 3); });
    doux(c, 'M10 79H90C86 85 74 87 62 87L66 95H34L38 87C26 87 14 85 10 79Z', 1.6); creux(c, () => trait(c, 'M22 83H78', 1.3));
  } },
  'cau-doi': { groupe: 'tet', nom: ['Câu đối', 'Vœux calligraphiés', 'Couplets'], w: 84, dessiner: (c) => {
    for (const [x, mot] of [[21, 'PHÚC'], [63, 'LỘC']] as const) {
      trait(c, `M${x - 11} 9L${x} 2L${x + 11} 9`, 1.4); c.fillRect(x - 14, 9, 28, 82); trait(c, `M${x - 17} 10H${x + 17}M${x - 17} 91H${x + 17}`, 4);
      creux(c, () => { trait(c, `M${x - 14} 14H${x + 14}M${x - 14} 87H${x + 14}`, 1.2); ecriture(c, 18, 700); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; [...mot].forEach((l, i) => c.fillText(l, x, 50.5 + 6.4 + (i - (mot.length - 1) / 2) * (mot.length > 3 ? 17.4 : 21))); });
    }
  } },
  quat: { groupe: 'tet', nom: ['Quạt giấy', 'Éventail', 'Paper fan'], h: 68, dessiner: (c) => {
    const n = 14, A = 1.36, p = (i: number, r: number) => `${(50 + Math.sin(-A + (2 * A * i) / n) * r).toFixed(1)} ${(57 - Math.cos(-A + (2 * A * i) / n) * r).toFixed(1)}`, l = Array.from({ length: n + 1 }, (_, i) => i);
    trait(c, l.filter((i) => i % 2 === 0).map((i) => `M50 57L${p(i, 24)}`).join(''), 2.1); trait(c, `M50 57L${p(0, 50)}M50 57L${p(n, 50)}`, 3.4);
    plein(c, `M${l.map((i) => p(i, i % 2 ? 48.6 : 52)).join('L')}L${l.toReversed().map((i) => p(i, i % 2 ? 20 : 22)).join('L')}Z`);
    creux(c, () => { trait(c, l.slice(1, -1).map((i) => `M${p(i, 23)}L${p(i, 50)}`).join(''), 0.9); trait(c, 'M17 45C24 38 28 28 42 25C56 22 70 24 82 41', 2.1); trait(c, 'M44 25C46 20 49 17 54 15', 1.6); });
    for (const [x, y, r, a] of [[34, 28, 9, 0.2], [64, 24.5, 8, 0.8], [81, 40, 5.6, 0.4]]) { creux(c, () => rond(c, x, y, r * 0.5)); maiCreux(c, x, y, r, a); } creux(c, () => { for (const [x, y] of [[54.5, 14.5], [18, 43], [50, 28]]) rond(c, x, y, 1.9); });
    creux(c, () => rond(c, 50, 57, 5)); rond(c, 50, 57, 3.8); trait(c, 'M50 60V66', 1.6);
  } },
  phao: { groupe: 'tet', nom: ['Dây pháo', 'Pétards', 'Firecrackers'], w: 58, dessiner: (c) => {
    c.lineWidth = 2; c.beginPath(); c.arc(29, 6, 4, 0, 7); c.stroke(); trait(c, 'M29 10V80', 2);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) dans(c, 29 + s * 2, 15 + i * 13.4 + (s > 0 ? 3 : 0), s * -1.02, 1, () => { creux(c, () => doux(c, 'M-4.2 1H4.2V22H-4.2Z', 2.4)); doux(c, 'M-4.2 1H4.2V22H-4.2Z', 1.1); creux(c, () => trait(c, 'M-6 5.4H6M-6 18H6', 1.4)); });
    dans(c, 29, 88, 0.2, 0.24, () => { c.translate(-50, -50); creux(c, () => doux(c, etoile(50, 22, 8), 7)); plein(c, etoile(50, 22, 8)); });
  } },
  'ao-dai': { groupe: 'tet', nom: ['Áo dài', 'Tunique ao dai', 'Ao dai'], w: 62, dessiner: (c) => {
    plein(c, 'M23 62L17 97Q24 100 31 97L32 80L35 97Q42 100 50 97L41 62Z'); trait(c, 'M20 40C15 47 12 55 11 65M42 40C47 47 50 55 51 64', 4.6); dans(c, 10.6, 68.8, 0.1, 1, () => rond(c, 0, 0, 1.7, 2.6)); dans(c, 51.4, 67.8, -0.1, 1, () => rond(c, 0, 0, 1.7, 2.6));
    pose(c, 'M27 33C21 34 17 36 18 42C19 49 24 51 24.5 56C23 64 18 72 15 87C25 92 35 84 56 89C53 78 43 69 38 57C38 51 43 49 44 42C45 36 41 34 35 33Z', 1.2);
    maiCreux(c, 25, 78, 5.4); maiCreux(c, 44, 81, 3.8, 0.3); creux(c, () => { rond(c, 34.5, 74, 1.2); rond(c, 34, 82, 1); });
    pose(c, 'M24.5 20C23 30 24 39 26.5 46C28.5 53 32 58 36.5 61C36 55 38 48 38.5 41C39 33 38.8 26 37.5 20Z', 1.1); creux(c, () => trait(c, 'M29 27C28.5 38 30 47 33 53M34 27C34 36 34.5 43 34.5 49', 0.9));
    pose(c, 'M31 2C35 9 44 16 53 21C45 25.5 17 25.5 9 21C18 16 27 9 31 2Z', 1.2); creux(c, () => trait(c, 'M23.5 13Q31 16 38.5 13M16 18Q31 22.5 46 18', 1.1));
  } },
  'phao-hoa': { groupe: 'tet', nom: ['Pháo hoa', 'Feu d’artifice', 'Fireworks'], dessiner: (c) => {
    const gerbe = (x: number, y: number, e: number, n: number) => dans(c, x, y, 0, e, () => autour(c, n, 0, 0, (i) => { const L = i % 2 ? 26 : 36; plein(c, `M0 -9L-1.5 ${-L}Q0 ${-L - 3} 1.5 ${-L}Z`); rond(c, 0, -L - (i % 2 ? 7 : 8.5), i % 2 ? 1.7 : 2.4); }));
    gerbe(40, 42, 0.86, 20); gerbe(84, 73, 0.34, 12); gerbe(55, 90, 0.2, 10);
  } },
} satisfies Record<string, Silhouette>;

export type SilhouetteId = keyof typeof S;
export const SILHOUETTES: Record<SilhouetteId, Silhouette> = S;
export const SILHOUETTE_IDS = Object.keys(S) as SilhouetteId[];
export const estSilhouette = (id: string): id is SilhouetteId => id in S;
export const GROUPES: Groupe[] = ['noel', 'tet', 'hoa', 'tim', 'no', 'xinh', 'kep', 'viet'];
const tous = (g: Groupe) => SILHOUETTE_IDS.filter((id) => S[id].groupe === g);
/** Ce que la saison propose, rayon par rayon. Peu de stickers, choisis : un rayon peut en emprunter à un autre groupe. */
const RAYONS: Record<Saison, Partial<Record<Groupe, SilhouetteId[]>>> = {
  tet: { tet: ['li-xi', 'banh-chung', 'de', 'dua-hau', 'mam-qua', 'cau-doi', 'quat', 'phao', 'phao-hoa', 'den-long'], hoa: ['hoa-dao', 'hoa-mai', 'thuoc-duoc', 'sen'], xinh: ['tim', 'lap-lanh', 'non-la', 'meo'] },
  noel: Object.fromEntries((['noel', 'hoa', 'tim', 'no', 'xinh', 'kep', 'viet'] as const).map((g) => [g, tous(g)])),
};
export const STICKERS_VUS = RAYONS[SAISON];
export const GROUPES_VUS = Object.keys(STICKERS_VUS) as Groupe[];

/** Dessine une silhouette dans une boîte de `large` pixels. La toile doit être vide : les creux effacent ce qu'il y a dessous. */
export function silhouette(c: C, id: SilhouetteId, large: number, couleur: string) {
  const s = SILHOUETTES[id]; c.save(); c.scale(large / (s.w ?? 100), large / (s.w ?? 100)); c.fillStyle = c.strokeStyle = couleur; c.lineCap = c.lineJoin = 'round'; s.dessiner(c); c.restore();
}
