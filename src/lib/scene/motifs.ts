// Fonds à motif : un aplat, puis un semis régulier. Tout est tracé en unités de la toile, donc identique à l'écran et à l'export.
import { reduite } from '@/lib/image';
import { gachBong } from '@/lib/skins/skins';
import type { SilhouetteId } from './silhouettes';

type C = CanvasRenderingContext2D;
type Nom = [vi: string, fr: string, en: string];
type Images = Map<string, HTMLImageElement | HTMLCanvasElement>;
/** `encre` : couleur donnée aux stickers posés sur ce motif. */
export type Motif = { nom: Nom; fond: string; encre: string; semis?: { ref: SilhouetteId; couleur: string; taille: number; pas: number; angle?: number }[]; tracer?: (c: C, W: number, H: number) => void };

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

const M = {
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
  'keo-soc': { nom: ['Sọc kẹo', 'Sucre d’orge', 'Candy stripes'], fond: creme, encre: sapin, tracer: berlingot('#B8372B', 9) },
  'soc-lam': { nom: ['Sọc xanh', 'Rayures bleues', 'Blue stripes'], fond: '#F4F5F1', encre: rouge, tracer: rayures(bleu, 17, 0.42) },
  'ban-co': { nom: ['Bàn cờ', 'Damier', 'Checkerboard'], fond: creme, encre: rouge, tracer: damier('#3B2A22', 10) },
  'ban-co-hong': { nom: ['Bàn cờ hồng', 'Damier rose', 'Pink checkerboard'], fond: '#FBEFEA', encre: bleu, tracer: damier('#E3A0A8', 10) },
  'sao-dem': { nom: ['Trời sao', 'Nuit étoilée', 'Starry night'], fond: nuit, encre: creme, semis: [{ ref: 'lap-lanh', couleur: or, taille: 0.052, pas: 0.182 }] },
  tuyet: { nom: ['Bông tuyết', 'Flocons', 'Snowflakes'], fond: '#7E9CC0', encre: nuit, semis: [{ ref: 'bong-tuyet', couleur: '#FFFFFF', taille: 0.085, pas: 0.182, angle: 0.2 }] },
  'cay-thong': { nom: ['Rừng thông', 'Sapins', 'Fir trees'], fond: '#E7ECDF', encre: rouge, semis: [{ ref: 'cay-thong', couleur: sapin, taille: 0.08, pas: 0.167 }] },
  'nhua-ruoi': { nom: ['Lá ô rô', 'Houx', 'Holly'], fond: sapin, encre: creme, semis: [{ ref: 'nhua-ruoi', couleur: beige, taille: 0.09, pas: 0.2, angle: 0.15 }] },
  'gau-bong': { nom: ['Gấu bông', 'Oursons', 'Teddies'], fond: beige, encre: bleu, semis: [{ ref: 'gau', couleur: '#8A5A3C', taille: 0.075, pas: 0.182 }] },
  'gach-bong': { nom: ['Gạch bông', 'Carreaux de ciment', 'Cement tiles'], fond: '#D6D2BE', encre: creme, tracer: (c, W, H) => { carreau ??= gachBong(220); const p = W / 6; for (let y = 0; y * p < H; y++) for (let x = 0; x < 6; x++) c.drawImage(carreau, x * p - 0.4, y * p - 0.4, p + 0.8, p + 0.8); } },
} satisfies Record<string, Motif>;

export type MotifId = keyof typeof M;
export const MOTIFS: Record<MotifId, Motif> = M;
export const MOTIF_IDS = Object.keys(M) as MotifId[];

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
