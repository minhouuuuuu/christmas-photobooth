import { SAISON, type Saison } from '@/config';
import type { Photo } from '@/lib/film/film';
import { graineDe, reglage, type FilmId } from '@/lib/film/presets';
import { rng } from '@/lib/skins/skins';
import { places, toile, visages, legendes } from './disposition';
import { FORMATS, type FormatId } from './formats';
import type { CadreId } from './cadres';
import { boite, dansBoite, ecartees, semer, type Pose, type Rect } from './gestes';
import type { Fond, Item, Scene } from './schema';
import type { SilhouetteId } from './silhouettes';
import { ratioSticker, STICKER_IDS } from './stickers';

let n = 0;
export const nouvelId = () => `i${Date.now().toString(36)}${(n++).toString(36)}`;

/** Au Tết, un ornement en couleur et une ou deux silhouettes, pas plus. Le vide autour fait partie du dessin. Le fond et le cadre vont avec : entre deux bandes serrées, c'est surtout eux qu'on voit changer. */
export type Assortiment = { ornement?: 'nhanh-dao' | 'nhanh-mai' | 'day-long-den'; motifs: SilhouetteId[]; fond?: Fond; cadre?: CadreId };
/** Quatre assortiments par saison. « Đổi kiểu » passe de l'un à l'autre. */
export const ASSORTIMENTS: Record<Saison, Assortiment[]> = {
  tet: [
    // jamais deux fois de suite le même ornement : c'est parfois tout ce qui se voit autour de deux bandes
    { ornement: 'nhanh-dao', motifs: ['cau-doi'], fond: { kind: 'texture', id: 'giay-dieu' }, cadre: 'hoa-dao' },               // miền Bắc
    { ornement: 'day-long-den', motifs: ['mam-qua'], fond: { kind: 'texture', id: 'canh-gian' }, cadre: 'banh-chung' },           // la table du mùng 1
    { ornement: 'nhanh-mai', motifs: ['dua-hau'], fond: { kind: 'texture', id: 'giay-diep' }, cadre: 'li-xi' },                   // miền Nam
    { ornement: 'day-long-den', motifs: ['de', 'li-xi'], fond: { kind: 'color', id: '#1E2B4A' }, cadre: 'dong-ho' },           // l'année de la chèvre : elle est aussi sur le cadre
  ],
  noel: [
    { motifs: ['no', 'cay-thong', 'bong-tuyet', 'nhua-ruoi', 'lap-lanh', 'keo-gay', 'qua'] },
    { motifs: ['thuoc-duoc', 'cuc-hoa-mi', 'canh-la', 'hoa-dao', 'bo-cuc', 'chum-lap-lanh'] },
    { motifs: ['no-dai', 'tim', 'tim-ren', 'cherry', 'khan-ren', 'lap-lanh', 'no-manh'] },
    { motifs: ['tho', 'gau', 'meo', 'hoa-cuoi', 'tra-sua', 'tim-nho', 'sao-tron'] },
  ],
};

const T = 4;
/** Ce que le site a posé lui-même, et combien d'éléments à la fois : un de moins, et la personne a commencé son travail. */
const garniture = new WeakMap<Item, number>(), intactes = new WeakSet<Item[]>();
const intacte = (l: Item[]) => { const s = l.filter((i) => i.kind !== 'text'); return intactes.has(l) || (s.length > 0 && s.every((i) => garniture.get(i) === s.length)); };
/** La graine suivante : autre disposition, assortiment suivant. */
export const graineSuivante = (seed: number) => ((seed * 31 + 7919) % 25000) * T + ((seed + 1) % T);
/** Autre format, autre sens, autre disposition : les bandes reprennent leur place. Tant qu'aucun sticker n'a été touché ni retiré, la garniture est refaite ; sinon on garde le travail de la personne. */
export function mettreEnPage(s: Scene, p: Partial<Pick<Scene, 'canvas' | 'format' | 'layout'>>): Scene {
  const x = { ...s, ...p, devant: undefined, strips: s.strips.map((b) => ({ ...b, pose: undefined })) };
  return intacte(s.items) ? garnir(x, s.seed) : x;
}

const sticker = (ref: string, p: Pose, flip = false, behindStrip = false): Item => ({ id: nouvelId(), kind: 'sticker', ref, x: p.x, y: p.y, scale: p.scale, rotation: p.rotation, flip, behindStrip });
/** La signature, en bas au milieu. */
const SIGNATURE: Rect = { x: 0.36, y: 0.955, w: 0.28, h: 0.045 };

/** « Giáng sinh bên sông » : velours, guirlande et silhouettes semées. */
function garnirNoel(s: Scene, seed: number): Item[] {
  const [W, H] = toile(s), aspect = W / H, fixes = s.canvas === 'alone' ? [] : [sticker('day-den', { x: 0.5, y: 0.036 + 0.026 * aspect, scale: 1.04, rotation: 0 })];
  const semes = semer(ASSORTIMENTS.noel[seed % T].motifs, Object.fromEntries(STICKER_IDS.map((id) => [id, ratioSticker(id)])), { graine: seed, nombre: 8, tailles: [0.18, 0.13, 0.09], debord: 0.16, protegees: [...visages(s), ...legendes(s), SIGNATURE], aspect, occupes: [{ x: 0.5, y: 0, scale: 0.1, rotation: 0 }] });
  // les plus grands passent derrière la bande : c'est ce qui donne la profondeur
  const bandes = places(s), derriere = (x: number, scale: number) => scale > 0.15 && bandes.some((p) => Math.abs(x * W - p.x) < p.w / 2 + scale * W * 0.4);
  return [...fixes, ...semes.map((p) => sticker(p.id, p, p.flip, derriere(p.x, p.scale)))];
}

/** Où sont les fleurs et les boutons de chaque rameau dans sa boîte : on compte ce qui se voit. Le pied, lui, doit rester caché. */
const RAMEAUX: Record<'nhanh-dao' | 'nhanh-mai', { pied: [number, number]; fleurs: [number, number][] }> = {
  'nhanh-dao': { pied: [0.05, 0.7], fleurs: [[0.21, 0.66], [0.38, 0.68], [0.49, 0.52], [0.52, 0.68], [0.64, 0.76], [0.77, 0.31], [0.77, 0.15], [0.42, 0.89], [0.33, 0.48], [0.42, 0.42], [0.68, 0.55], [0.9, 0.3], [0.31, 0.9]] },
  'nhanh-mai': { pied: [0.95, 0.76], fleurs: [[0.12, 0.5], [0.24, 0.42], [0.49, 0.36], [0.41, 0.17], [0.62, 0.43], [0.51, 0.63], [0.45, 0.75], [0.73, 0.74], [0.07, 0.31], [0.56, 0.88], [0.2, 0.3], [0.03, 0.46]] },
};
/** Un rameau sort de derrière la bande, en haut d'un côté, ou entre par le bord de l'image : la place et l'inclinaison qui montrent le plus de fleurs, sans rien laisser dépasser de l'autre côté. `cote` : 1 à droite, -1 à gauche. */
type Rameau = { pose: Pose; flip: boolean; occupe: Rect[] } | null;
const dejaCherches = new Map<string, Rameau>();
function rameau(s: Scene, ref: keyof typeof RAMEAUX, cote: number): Rameau {
  const [W, H] = toile(s), bandes = places(s), cle = JSON.stringify([ref, cote, W, H, bandes]), connu = dejaCherches.get(cle); if (connu !== undefined) return connu;
  const q = ratioSticker(ref), { pied, fleurs: F } = RAMEAUX[ref], envers = pied[0] > 0.5;        // calculé pied à gauche, sorti à droite ; le reste est un miroir
  let mieux: Rameau = null, note = -Infinity, montre = 0;
  for (const scale of [0.36, 0.43, 0.5, 0.6, 0.72, 0.86]) for (const rotation of [-1.25, -0.9, -0.6, -0.3, 0, 0.3]) for (let i = 0; i <= 18; i++) for (let j = 0; j <= 12; j++) {
    const w = scale * W, x = W * (0.6 + i * 0.04), y = H * (j * 0.04), c = Math.cos(rotation), t = Math.sin(rotation), r = w * 0.085;
    const reel = ([u, v]: [number, number]) => { const a = (envers ? 0.5 - u : u - 0.5) * w, b = (v - 0.5) * w * q; return [cote > 0 ? x + a * c - b * t : W - (x + a * c - b * t), y + a * t + b * c]; };
    const vue = (X: number, Y: number, m: number) => X > m && X < W - m && Y > m && Y < H - m && !bandes.some((p) => dansBoite(p, X, Y, -m));
    const bord = Math.max(...bandes.map((p) => (cote > 0 ? p.x : W - p.x))), cache = (X: number, Y: number) => X < 0 || X > W || Y < 0 || Y > H || bandes.some((p) => dansBoite(p, X, Y, W * 0.02));
    const [px, py] = reel(pied); if (!cache(px, py)) continue;      // un pied en pleine vue ne convient jamais
    const fleurs = F.map(reel), vues = fleurs.filter(([X, Y]) => vue(X, Y, r)), coupees = fleurs.filter(([X, Y]) => !vue(X, Y, r) && vue(X, Y, 0));
    const k = (vues.length - coupees.length * 0.5) * scale - fleurs.filter(([X, Y]) => (cote > 0 ? X : W - X) < bord && !cache(X, Y)).length * 0.6 - (y / H) * 1.2 - Math.abs(rotation) * 0.2;
    if (k > note) { note = k; montre = vues.length; mieux = { pose: { x: (cote > 0 ? x : W - x) / W, y: y / H, scale, rotation: rotation * cote }, flip: envers === cote > 0, occupe: [...vues, ...coupees].map(([X, Y]) => ({ x: (X - 1.15 * r) / W, y: (Y - 1.15 * r) / H, w: (2.3 * r) / W, h: (2.3 * r) / H })) }; }
  }
  if (dejaCherches.size > 60) dejaCherches.clear();
  const trouve = montre >= 3 ? mieux : null; dejaCherches.set(cle, trouve); return trouve;      // sans trois fleurs entières, il ne reste que des taches le long de la bande
}

/** Le Tết : chaque élément a sa place. Le rameau en haut d'un côté, les silhouettes dans le vide qui reste, entières, jamais sur une bande. */
function garnirTet(s: Scene, seed: number): Item[] {
  if (s.canvas === 'alone') return [];             // la bande seule n'a pas de fond où poser quoi que ce soit : son cadre suffit
  const { ornement: voulu, motifs } = ASSORTIMENTS.tet[seed % T], [W, H] = toile(s), r = rng(seed + 1), cote = r() < 0.5 ? -1 : 1, poses: Item[] = [], bandes = places(s), pris: Rect[] = [SIGNATURE, ...visages(s), ...legendes(s)];
  // entre deux bandes serrées, un rameau ne montrerait que des pétales coupés : les lampions pendent au-dessus
  const branche = voulu && voulu !== 'day-long-den' ? rameau(s, voulu, cote) : null, ornement = branche ? voulu : 'day-long-den';
  if (ornement === 'day-long-den') { const h = ratioSticker(ornement) * (W / H); poses.push(sticker(ornement, { x: 0.5, y: h / 2 - 0.004, scale: 1.02, rotation: 0 }, cote < 0, true)); pris.push({ x: 0, y: 0, w: 1, h: h * 1.05 }); }
  else if (branche) { poses.push(sticker(ornement!, branche.pose, branche.flip, true)); pris.push(...branche.occupe); }
  // d'abord le coin opposé au rameau, puis l'autre côté plus bas. Sans la place d'être vue en grand, une silhouette reste au panneau : petite, elle ferait une miette
  const ancres = [[-cote, 0.8], [cote, 0.62]];
  for (const [k, id] of motifs.entries()) {
    const [c, y0] = ancres[k], ax = c > 0 ? 0.88 : 0.12, ay = y0 + (r() - 0.5) * 0.12, q = ratioSticker(id), rotation = (r() - 0.5) * 0.24; let mieux: Pose | null = null, note = -Infinity;
    for (const t of k ? [0.16, 0.14] : [0.21, 0.18, 0.15]) for (let i = 0; i <= 120; i++) for (let j = 0; j <= 48; j++) {
      const p = { x: i / 120, y: j / 48, scale: t / Math.sqrt(q), rotation }, b = boite(p, q, W / H), note1 = t * 6 - Math.abs(p.x - ax) * 1.1 - Math.abs(p.y - ay) * 1.4;
      if (note1 <= note || b.x < 0.012 || b.x + b.w > 0.988 || b.y < 0.018 || b.y + b.h > 0.982 || pris.some((z) => ecartees(b, z) < 0) || bandes.some((g) => touche(g, b, W, H, 0.006 * W))) continue;
      note = note1; mieux = p;
    }
    // un texte ne se met pas en miroir
    if (mieux) { const b = boite(mieux, q, W / H); poses.push(sticker(id, mieux, id !== 'cau-doi' && c > 0 && r() < 0.5)); const e = 0.04 * (W / H); pris.push({ x: b.x - 0.04, y: b.y - e, w: b.w + 0.08, h: b.h + 2 * e }); }
  }
  return poses;
}
/** Un rectangle droit, de 0 à 1, touche-t-il une bande inclinée ? On regarde son pourtour, plus serré qu'une bande. */
function touche(g: { x: number; y: number; w: number; h: number; a: number }, b: Rect, W: number, H: number, marge: number) {
  for (let i = 0; i <= 6; i++) for (const [u, v] of [[i / 6, 0], [i / 6, 1], [0, i / 6], [1, i / 6]]) if (dansBoite(g, (b.x + b.w * u) * W, (b.y + b.h * v) * H, -marge)) return true;
  return false;
}

/** Une garniture par saison. */
export const GARNITURES: Record<Saison, (s: Scene, seed: number) => Item[]> = { tet: garnirTet, noel: garnirNoel };
/** La graine donne la disposition et l'assortiment. Les textes restent. */
export function garnir(s: Scene, seed: number, saison = SAISON): Scene {
  const poses = GARNITURES[saison](s, seed), items = [...s.items.filter((i) => i.kind === 'text'), ...poses]; for (const i of poses) garniture.set(i, poses.length); intactes.add(items);
  return { ...s, seed, items };
}
/** « Đổi kiểu » : l'assortiment suivant. Le fond et le cadre suivent tant que la personne n'en a pas choisi d'autres. */
export function changerStyle(s: Scene, saison = SAISON): Scene {
  const seed = graineSuivante(s.seed), ici = ASSORTIMENTS[saison][s.seed % T], la = ASSORTIMENTS[saison][seed % T], f = s.background;
  return garnir({ ...s, background: ici.fond?.kind === f.kind && ici.fond.id === f.id ? la.fond ?? f : f, strips: s.strips.map((b) => (b.frame === ici.cadre ? { ...b, frame: la.cadre ?? b.frame } : b)) }, seed, saison);
}
export const DEPART: Record<Saison, { fond: Fond; cadre: CadreId }> = { tet: { fond: ASSORTIMENTS.tet[0].fond!, cadre: ASSORTIMENTS.tet[0].cadre! }, noel: { fond: { kind: 'texture', id: 'velours' }, cadre: 'vong-la-thong' } };
export function creerScene(photos: Photo[], format: FormatId, film: FilmId, legende: string, message = ''): Scene {
  const f = FORMATS[format], seed = (graineDe(photos[0]?.id ?? 'x') % 25000) * T, { fond, cadre } = DEPART[SAISON];
  return garnir({
    v: 1, format, canvas: '4:5', layout: f.bandes === 2 ? 'sideBySide' : 'tilted', film: reglage(film), background: fond,
    strips: Array.from({ length: f.bandes }, (_, i) => ({ photoIds: photos.slice(i * f.parBande, (i + 1) * f.parBande).map((p) => p.id), frame: cadre, caption: legende, back: { message: i ? '' : message } })),
    items: [], signature: true, seed,
  }, seed);
}
