// Fonds à motif : un aplat, puis un semis régulier. Tout est tracé en unités de la toile, donc identique à l'écran et à l'export.
import { deSaison, SAISON, type Saison } from '@/config';
import { reduite } from '@/lib/image';
import { gachBong } from '@/lib/skins/skins';
import type { SilhouetteId } from './silhouettes';

type C = CanvasRenderingContext2D;
type Nom = [vi: string, fr: string, en: string];
type Images = Map<string, HTMLImageElement | HTMLCanvasElement>;
/** `encre` : couleur donnée aux stickers posés sur ce motif. */
export type Motif = { saison?: Saison; nom: Nom; fond: string; encre: string; semis?: { ref: SilhouetteId; couleur: string; taille: number; pas: number; angle?: number }[]; tracer?: (c: C, W: number, H: number) => void };

const creme = '#F6F2E6', rouge = '#9A2F22', sapin = '#2F4634', bleu = '#3A5C9B', rose = '#EDB9BE', nuit = '#1E2B4A', ciel = '#B8CBDD', or = '#D8B25A', beige = '#E9DCC3';

/** Vichy : deux séries de bandes translucides, plus foncées là où elles se croisent. */
const vichy = (couleur: string, n = 14) => (c: C, W: number, H: number) => {
  const p = W / n; c.fillStyle = couleur; c.globalAlpha = 0.48;
  for (let x = 0; x < n; x += 2) c.fillRect(x * p, 0, p, H);
  for (let y = 0; y * p < H; y += 2) c.fillRect(0, y * p, W, p);
  c.globalAlpha = 1;
};
const rayures = (couleur: string, n: number, part = 0.5) => (c: C, W: number, H: number) => { const p = W / n; c.fillStyle = couleur; for (let i = 0; i < n; i++) c.fillRect(i * p + (p * (1 - part)) / 2, 0, p * part, H); };
const berlingot = (couleur: string, n: number) => (c: C, W: number, H: number) => { const p = W / n; c.save(); c.rotate(-Math.PI / 4); c.fillStyle = couleur; for (let x = -H; x < W + H; x += p) c.fillRect(x, 0, p / 2, W + H); c.restore(); };
const pois = (couleur: string, n: number, r: number) => (c: C, W: number, H: number) => { const p = W / n; c.fillStyle = couleur; c.beginPath(); for (let j = 0; j * p * 0.5 < H + p; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 1 : 0.5)) * p, y = j * p * 0.5; c.moveTo(x + p * r, y); c.arc(x, y, p * r, 0, 7); } c.fill(); };
const damier = (couleur: string, n: number) => (c: C, W: number, H: number) => { const p = W / n; c.fillStyle = couleur; for (let y = 0; y * p < H; y++) for (let x = y % 2; x < n; x += 2) c.fillRect(x * p, y * p, p, p); };
let carreau: HTMLCanvasElement | null = null;

// ---------- le Tết : imprimés à plat, comme au tampon ----------
const son = '#A3281E', diep = '#F4EBD6', dao = '#E9A0AC', coeurDao = '#C64A63', mai = '#E9B23C', coeurMai = '#A85F1B', la = '#7C8F55', cham = '#2C4460', bois = '#5A3527';
const place = (c: C, x: number, y: number, a: number, e: number, f: () => void) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(e, e); f(); c.restore(); };
const P = (d: string) => () => (P.vus[d] ??= new Path2D(d)); P.vus = {} as Record<string, Path2D>;      // Path2D n'existe pas au rendu serveur
/** Répète une maille de `nx` par largeur ; `dy` : hauteur sur largeur. Déborde d'une maille, pour que rien ne soit coupé net. */
const mailles = (c: C, W: number, H: number, nx: number, dy: number, f: (i: number, j: number) => void) => { const p = W / nx, n = H / (p * dy); for (let j = -1; j < n + 1; j++) for (let i = -1; i <= nx; i++) { c.save(); c.translate(i * p, j * p * dy); c.scale(p / 100, p / 100); f(i, j); c.restore(); } };

const PETALE_MAI = P('M0 -1C-10 -7 -17 -17 -15 -29C-13 -39 -5 -42 0 -40C5 -42 13 -39 15 -29C17 -17 10 -7 0 -1Z'), PETALE_DAO = P('M0 -1C-9 -8 -17 -18 -15 -29C-13 -38 -5 -42 -1.5 -41L0 -38L1.5 -41C5 -42 13 -38 15 -29C17 -18 9 -8 0 -1Z'), FEUILLE = P('M0 0C-6 -9 -6 -22 0 -33C6 -22 6 -9 0 0Z'), GOUTTE = P('M0 6C-7 4 -9 -5 0 -13C9 -5 7 4 0 6Z');
/** Fleur à cinq pétales, rayon 42. Un filet sépare les pétales ; le cœur est fait d'étamines fines. */
function fleurImprimee(c: C, petale: () => Path2D, couleur: string, coeur: string, filet: string) {
  c.lineJoin = c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { c.save(); c.rotate((i * 2 * Math.PI) / 5); c.fillStyle = couleur; c.fill(petale()); c.strokeStyle = filet; c.lineWidth = 1.5; c.stroke(petale()); c.restore(); }
  c.strokeStyle = c.fillStyle = coeur; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i < 15; i++) { const a = (i * 2 * Math.PI) / 15 + 0.2, l = i % 2 ? 13 : 18; c.moveTo(0, 0); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); } c.stroke();
  c.beginPath(); for (let i = 0; i < 15; i++) { const a = (i * 2 * Math.PI) / 15 + 0.2, l = i % 2 ? 13 : 18; c.moveTo(Math.cos(a) * l, Math.sin(a) * l); c.arc(Math.cos(a) * l, Math.sin(a) * l, 1.9, 0, 7); } c.arc(0, 0, 4, 0, 7); c.fill();
}
const fleurMai = (c: C, filet = son) => fleurImprimee(c, PETALE_MAI, mai, coeurMai, filet);
const fleurDao = (c: C) => fleurImprimee(c, PETALE_DAO, dao, coeurDao, '#F9E9E2');
const feuilleImprimee = (c: C, x: number, y: number, a: number, e: number, couleur = la) => place(c, x, y, a, e, () => { c.fillStyle = couleur; c.fill(FEUILLE()); });
const bouton = (c: C, x: number, y: number, a: number, e: number, couleur: string, calice: string) => place(c, x, y, a, e, () => { c.fillStyle = couleur; c.fill(GOUTTE()); c.fillStyle = calice; c.beginPath(); c.arc(0, 5, 3.6, 0, Math.PI); c.fill(); });

function maiRoi(c: C, W: number, H: number) {
  mailles(c, W, H, 3, 1.04, (_, j) => {
    const d = j & 1 ? 50 : 0;
    place(c, 27 + d, 30, 0.2, 0.52, () => { feuilleImprimee(c, 26, 24, 2.2, 0.8); feuilleImprimee(c, 34, 12, 1.7, 0.62); fleurMai(c); });
    place(c, 71 + d, 76, -0.5, 0.34, () => fleurMai(c));
    bouton(c, 74 + d, 32, 0.6, 0.62, mai, la); bouton(c, 28 + d, 84, -0.7, 0.5, mai, la);
    c.fillStyle = mai; for (const [x, y, r] of [[52, 60, 1.3], [92, 55, 1.1], [50, 100, 1.2]]) { c.beginPath(); c.arc(x + d, y, r, 0, 7); c.fill(); }
  });
}
const BRANCHE = P('M-58 34C-44 30 -36 20 -25 17C-15 15 -8 19 3 12C14 5 18 -9 31 -14C40 -18 48 -17 58 -27'), RAMEAU = P('M-24 17C-18 6 -21 -6 -11 -17M8 8C18 14 28 12 38 19');
const branchette = (c: C) => {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = bois; c.lineWidth = 3.4; c.stroke(BRANCHE()); c.lineWidth = 2; c.stroke(RAMEAU());
  feuilleImprimee(c, 44, -19, 0.1, 0.5); feuilleImprimee(c, 50, -22, 1.5, 0.45); feuilleImprimee(c, -38, 25, -0.5, 0.45); feuilleImprimee(c, 30, 14, 2.3, 0.42);
  bouton(c, 60, -31, 0.7, 0.72, dao, bois); bouton(c, 41, 21, 1.9, 0.66, coeurDao, bois); bouton(c, -44, 21, -0.6, 0.55, coeurDao, bois);
  place(c, -10, -21, 0.3, 0.4, () => fleurDao(c)); place(c, 25, -13, -0.2, 0.5, () => fleurDao(c)); place(c, -14, 20, 0.7, 0.44, () => fleurDao(c));
};
const daoRoi = (c: C, W: number, H: number) => mailles(c, W, H, 2, 0.7, (_, j) => { const d = j & 1 ? 50 : 0; place(c, 30 + d, 38, -0.12, 0.6, () => branchette(c)); c.fillStyle = dao; for (const [x, y, a] of [[78, 30, 0.6], [84, 52, 2.1], [70, 66, 4]]) place(c, x + d, y, a, 0.1, () => c.fill(PETALE_DAO())); });

/** Bánh chưng vu de dessus : feuille lá dong pliée, quatre liens de lạt qui se croisent deux à deux. */
function banhChung(c: C, W: number, H: number) {
  mailles(c, W, H, 6, 1, (i, j) => {
    if ((i + j) & 1) return;
    c.save(); c.beginPath(); c.roundRect(4, 4, 92, 92, 9); c.fillStyle = '#768B5C'; c.fill(); c.clip();
    c.fillStyle = '#829766'; c.beginPath(); c.moveTo(0, 0); c.lineTo(100, 0); c.lineTo(0, 100); c.fill();
    c.strokeStyle = '#667B4E'; c.lineWidth = 1.2; c.beginPath(); for (let k = -5; k < 12; k++) { c.moveTo(k * 11, 0); c.lineTo(k * 11 + 34, 100); } c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(100, 0); c.lineTo(0, 100); c.stroke(); c.restore();
    const lat = (x: number, vertical: boolean, de = 2, l = 96) => { const r = (a: number, b: number, w: number, h: number) => (vertical ? c.fillRect(a, b, w, h) : c.fillRect(b, a, h, w)); c.fillStyle = 'rgba(48,62,34,.35)'; r(x - 4, de, 9.4, l); c.fillStyle = '#EBD9A6'; r(x - 4, de, 7.6, l); c.fillStyle = '#C9AE6E'; r(x - 0.7, de, 1, l); };
    for (const y of [33, 67]) lat(y, false); for (const x of [33, 67]) lat(x, true); lat(33, false, 58, 18); lat(67, false, 24, 18);      // dessus, dessous : le lien est tressé
  });
}

const PIVOINE = P('M0 -4C-13 -10 -19 -24 -12 -34C-9 -39 -4 -38 0 -34C4 -38 9 -39 12 -34C19 -24 13 -10 0 -4Z');
/** Chiếu cói : fleurs au pochoir sur le jonc, puis le tissage par-dessus, qui mange un peu l'encre. */
function chieu(c: C, W: number, H: number) {
  const rouge = '#B5402E', vert = '#6F8450';
  mailles(c, W, H, 2, 0.8, (i, j) => {
    // rien ne touche les lisières : une natte a ses fleurs entières
    const d = j & 1 ? 50 : 0, dedans = (x: number) => i * 100 + x > 20 && i * 100 + x < 180;
    if (dedans(50 + d)) place(c, 50 + d, 40, 0, 0.62, () => {
      for (let i = 0; i < 4; i++) { c.save(); c.rotate(Math.PI / 4 + (i * Math.PI) / 2); feuilleImprimee(c, -5, -27, -0.45, 0.8, vert); feuilleImprimee(c, 5, -27, 0.45, 0.8, vert); c.restore(); }
      c.fillStyle = rouge; for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * Math.PI) / 4); c.fill(PIVOINE()); c.restore(); }
      c.fillStyle = '#E8D7A8'; for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * Math.PI) / 4); c.beginPath(); c.ellipse(0, -23, 2, 6.5, 0, 0, 7); c.fill(); c.restore(); }
      c.beginPath(); c.arc(0, 0, 9.5, 0, 7); c.fill(); c.fillStyle = rouge; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill();
    });
    if (dedans(100 + d)) place(c, 100 + d, 40, 0, 0.22, () => { c.fillStyle = rouge; for (let i = 0; i < 4; i++) { c.save(); c.rotate((i * Math.PI) / 2); c.fill(PIVOINE()); c.restore(); } });
  });
  const u = W / 100; for (const [x, l, k] of [[1.2, 1.5, rouge], [3.5, 0.6, vert], [4.9, 0.6, rouge]] as [number, number, string][]) { c.fillStyle = k; c.fillRect(x * u, 0, l * u, H); c.fillRect((100 - x - l) * u, 0, l * u, H); }
  const p = W / 170; c.fillStyle = 'rgba(110,78,28,.17)'; for (let y = 0; y * p < H; y++) c.fillRect(0, y * p, W, p * 0.34); c.fillStyle = 'rgba(255,248,220,.2)'; for (let y = 0; y * p < H; y++) c.fillRect(0, (y + 0.45) * p, W, p * 0.3);
  c.fillStyle = 'rgba(110,78,28,.14)'; const q = W / 44; for (let x = 0; x < 44; x++) for (let y = x & 1; y * p < H; y += 2) c.fillRect((x + 0.5) * q, y * p, p * 0.7, p);
}

/** Un enroulement : il suit d'abord le bord du nuage, puis rentre. */
const volute = (r: number, tours: number, a0: number, sens: number) => { let d = ''; for (let i = 0; i <= 96; i++) { const t = i / 96, a = a0 + sens * t * tours * 6.283, q = r * (1 - 0.86 * Math.max(0, (t * tours - 0.6) / (tours - 0.6))); d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(2)} ${(Math.sin(a) * q).toFixed(2)}`; } return P(d); };
const VOLUTES = [volute(1, 1.55, Math.PI * 0.5, 1), volute(1, 1.55, Math.PI * 0.5, -1)], TRAINE = P('M-44 21C-26 27 8 25 30 20C48 16 62 24 84 17M-22 29C2 33 26 30 42 26C52 24 60 27 68 25');
/** Nuage à volutes, comme sur les bois sculptés des đình : trois enroulements et une traîne. */
const nuageDinh = (c: C, fond: string, clair: string, ligne: string) => {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = ligne; c.lineWidth = 2.1; c.stroke(TRAINE());
  for (const [x, y, r, s] of [[4, -12, 21, 0], [-26, 5, 17, 1], [30, 5, 15, 0], [3, 11, 13, 1]]) { c.fillStyle = clair; c.strokeStyle = fond; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.fill(); c.save(); c.translate(x, y); c.scale(r, r); c.strokeStyle = ligne; c.lineWidth = 2.1 / r; c.stroke(VOLUTES[s]()); c.restore(); }
};
const nuages = (c: C, W: number, H: number) => mailles(c, W, H, 2.5, 0.56, (_, j) => place(c, 30 + (j & 1 ? 50 : 0), 30, 0, 0.56, () => { if (j & 1) c.scale(-1, 1); nuageDinh(c, cham, '#36506E', '#B9C3C0'); }));

const enveloppe = (c: C) => {
  c.fillStyle = 'rgba(126,29,20,.16)'; c.beginPath(); c.roundRect(-18, -29, 40, 62, 3); c.fill(); c.fillStyle = '#B3392A'; c.beginPath(); c.roundRect(-20, -31, 40, 62, 3); c.fill();
  c.fillStyle = '#9A2A1E'; c.beginPath(); c.moveTo(-20, -28); c.quadraticCurveTo(-20, -31, -17, -31); c.lineTo(17, -31); c.quadraticCurveTo(20, -31, 20, -28); c.lineTo(20, -21); c.quadraticCurveTo(0, -7, -20, -21); c.fill();
  c.strokeStyle = mai; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-20, -21); c.quadraticCurveTo(0, -7, 20, -21); c.stroke(); c.beginPath(); c.moveTo(-15, 24); c.lineTo(15, 24); c.stroke();
  place(c, 0, 6, 0.1, 0.27, () => fleurMai(c, '#B3392A'));
};
const phongBao = (c: C, W: number, H: number) => mailles(c, W, H, 3, 0.94, (_, j) => { const d = j & 1 ? 50 : 0; place(c, 28 + d, 52, j & 1 ? 0.22 : -0.2, 0.86, () => enveloppe(c)); c.fillStyle = dao; for (const [x, y, a] of [[76, 32, 0.5], [82, 72, 2.4]]) place(c, x + d, y, a, 0.2, () => c.fill(PETALE_DAO())); });

const M = {
  'mai-do': { saison: 'tet', nom: ['Hoa mai', 'Fleurs d’abricotier', 'Apricot blossoms'], fond: son, encre: diep, tracer: maiRoi },
  'dao-diep': { saison: 'tet', nom: ['Cành đào', 'Branches de pêcher', 'Peach branches'], fond: diep, encre: son, tracer: daoRoi },
  'phong-bao': { saison: 'tet', nom: ['Bao lì xì', 'Enveloppes de vœux', 'Lucky envelopes'], fond: '#F6DDD6', encre: cham, tracer: phongBao },
  'banh-chung': { saison: 'tet', nom: ['Bánh chưng', 'Gâteaux de riz', 'Rice cakes'], fond: diep, encre: son, tracer: banhChung },
  'chieu-coi': { saison: 'tet', nom: ['Chiếu cói', 'Natte fleurie', 'Woven mat'], fond: '#E8D7A8', encre: cham, tracer: chieu },
  'may-cham': { saison: 'tet', nom: ['Mây cuộn', 'Nuages', 'Clouds'], fond: cham, encre: diep, tracer: nuages },
  'caro-do': { nom: ['Caro đỏ', 'Vichy rouge', 'Red gingham'], fond: creme, encre: sapin, tracer: vichy(rouge) },
  'caro-hong': { nom: ['Caro hồng', 'Vichy rose', 'Pink gingham'], fond: '#FBF3EE', encre: rouge, tracer: vichy('#DE8E98') },
  'caro-xanh': { nom: ['Caro xanh lá', 'Vichy vert', 'Green gingham'], fond: creme, encre: rouge, tracer: vichy('#5E7C56') },
  'caro-lam': { nom: ['Caro xanh lam', 'Vichy bleu', 'Blue gingham'], fond: '#F4F5F1', encre: rouge, tracer: vichy('#5E83B8') },
  'no-do': { nom: ['Nơ đỏ', 'Nœuds rouges', 'Red bows'], fond: rose, encre: bleu, semis: [{ ref: 'no', couleur: rouge, taille: 0.085, pas: 0.2, angle: -0.12 }] },
  'no-xanh': { nom: ['Nơ xanh', 'Nœuds bleus', 'Blue bows'], fond: '#EEF1EF', encre: rouge, semis: [{ ref: 'no-manh', couleur: bleu, taille: 0.09, pas: 0.2, angle: 0.1 }] },
  'tim-do': { nom: ['Tim đỏ', 'Cœurs rouges', 'Red hearts'], fond: creme, encre: bleu, semis: [{ ref: 'tim', couleur: rouge, taille: 0.05, pas: 0.142 }] },
  'tim-hong': { nom: ['Tim ren', 'Cœurs de dentelle', 'Lace hearts'], fond: rouge, encre: creme, semis: [{ ref: 'tim-ren', couleur: rose, taille: 0.115, pas: 0.22, angle: 0.12 }] },
  'cuc-lam': { nom: ['Cúc họa mi', 'Marguerites', 'Daisies'], fond: ciel, encre: bleu, semis: [{ ref: 'cuc-hoa-mi', couleur: '#FFFFFF', taille: 0.095, pas: 0.2 }] },
  'hoa-dao': { nom: ['Hoa đào', 'Fleurs de pêcher', 'Peach blossoms'], fond: '#F7DFDD', encre: bleu, semis: [{ ref: 'hoa-dao', couleur: '#D9727F', taille: 0.088, pas: 0.2, angle: 0.3 }] },
  cherry: { nom: ['Cherry', 'Cerises', 'Cherries'], fond: '#FBF3EE', encre: sapin, semis: [{ ref: 'cherry', couleur: rouge, taille: 0.075, pas: 0.182, angle: -0.1 }] },
  'cham-bi': { nom: ['Chấm bi', 'Pois', 'Polka dots'], fond: rouge, encre: creme, tracer: pois(creme, 11, 0.13) },
  'keo-soc': { saison: 'noel', nom: ['Sọc kẹo', 'Sucre d’orge', 'Candy stripes'], fond: creme, encre: sapin, tracer: berlingot('#B8372B', 9) },
  'soc-lam': { nom: ['Sọc xanh', 'Rayures bleues', 'Blue stripes'], fond: '#F4F5F1', encre: rouge, tracer: rayures(bleu, 17, 0.42) },
  'ban-co': { nom: ['Bàn cờ', 'Damier', 'Checkerboard'], fond: creme, encre: rouge, tracer: damier('#3B2A22', 10) },
  'ban-co-hong': { nom: ['Bàn cờ hồng', 'Damier rose', 'Pink checkerboard'], fond: '#FBEFEA', encre: bleu, tracer: damier('#E3A0A8', 10) },
  'sao-dem': { nom: ['Trời sao', 'Nuit étoilée', 'Starry night'], fond: nuit, encre: creme, semis: [{ ref: 'lap-lanh', couleur: or, taille: 0.052, pas: 0.182 }] },
  tuyet: { saison: 'noel', nom: ['Bông tuyết', 'Flocons', 'Snowflakes'], fond: '#7E9CC0', encre: nuit, semis: [{ ref: 'bong-tuyet', couleur: '#FFFFFF', taille: 0.085, pas: 0.182, angle: 0.2 }] },
  'cay-thong': { saison: 'noel', nom: ['Rừng thông', 'Sapins', 'Fir trees'], fond: '#E7ECDF', encre: rouge, semis: [{ ref: 'cay-thong', couleur: sapin, taille: 0.08, pas: 0.167 }] },
  'nhua-ruoi': { saison: 'noel', nom: ['Lá ô rô', 'Houx', 'Holly'], fond: sapin, encre: creme, semis: [{ ref: 'nhua-ruoi', couleur: beige, taille: 0.09, pas: 0.2, angle: 0.15 }] },
  'gau-bong': { nom: ['Gấu bông', 'Oursons', 'Teddies'], fond: beige, encre: bleu, semis: [{ ref: 'gau', couleur: '#8A5A3C', taille: 0.075, pas: 0.182 }] },
  'gach-bong': { nom: ['Gạch bông', 'Carreaux de ciment', 'Cement tiles'], fond: '#D6D2BE', encre: creme, tracer: (c, W, H) => { carreau ??= gachBong(220); const p = W / 6; for (let y = 0; y * p < H; y++) for (let x = 0; x < 6; x++) c.drawImage(carreau, x * p - 0.4, y * p - 0.4, p + 0.8, p + 0.8); } },
} satisfies Record<string, Motif>;

export type MotifId = keyof typeof M;
export const MOTIFS: Record<MotifId, Motif> = M;
export const MOTIF_IDS = Object.keys(M) as MotifId[];
/** Le choix de la saison, dans l'ordre. Sans liste, tout ce qui n'est pas d'une autre saison. Un motif absent d'ici reste valide dans une composition. */
const CHOIX: Partial<Record<Saison, MotifId[]>> = { tet: ['mai-do', 'dao-diep', 'phong-bao', 'banh-chung', 'chieu-coi', 'may-cham', 'gach-bong', 'caro-do', 'caro-hong', 'cham-bi', 'tim-do', 'no-do'] };
export const MOTIFS_VUS = CHOIX[SAISON] ?? MOTIF_IDS.filter((id) => deSaison(MOTIFS[id]));

/** Aplat et semis en quinconce. Les silhouettes viennent de `images`, chargées par `preparer`. */
export function dessinerMotif(c: C, id: MotifId, images: Images, W: number, H: number) {
  const m = MOTIFS[id]; c.save(); c.fillStyle = m.fond; c.fillRect(0, 0, W, H); m.tracer?.(c, W, H);
  for (const s of m.semis ?? []) {
    const p = s.pas * W, w = s.taille * W, grand = images.get(cleSilhouette(s.ref, s.couleur)); if (!grand) continue; const im = reduite(grand, w), h = (w * im.height) / im.width;
    for (let j = 0; j * p * 0.5 < H + p; j++) for (let i = -1; i * p < W + p; i++) { c.save(); c.translate((i + (j % 2 ? 1 : 0.5)) * p, j * p * 0.5); c.rotate((s.angle ?? 0) * (j % 2 ? -1 : 1)); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
  }
  c.restore();
}
export const cleSilhouette = (ref: string, couleur: string) => `s:${ref}:${couleur.toLowerCase()}`;
