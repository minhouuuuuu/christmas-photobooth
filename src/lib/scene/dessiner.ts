import { tirage, tirageVoisin } from '@/lib/film/film';
import type { ReglageFilm } from '@/lib/film/presets';
import { reduite } from '@/lib/image';
import { TABLEAUX } from '@/lib/paintings';
import { ajuster, ecriture } from '@/lib/police';
import { APP_NAME } from '@/config';
import { alpha, dahlia, PALETTE, papier, type Ctx } from '@/lib/skins/skins';
import { cadre, zoneDe } from './cadres';
import { empilement, places, toile } from './disposition';
import { CENTRE, decouper } from '@/lib/cadrage';
import { emplacements, FORMES, type FormeId } from './formats';
import { MATIERES, type MatiereId } from './matieres';
import { cleSilhouette, dessinerMotif } from './motifs';
import type { Ressources } from './ressources';
import type { Bande, Item, Scene } from './schema';
import { clarte, couleurAuto, ratioSticker } from './stickers';
import { estSilhouette } from './silhouettes';

// ---------- cache : ce qui coûte cher et ne change pas d'une image à l'autre ----------
const cache = new Map<string, HTMLCanvasElement>(), couches = new Map<string, HTMLCanvasElement>();
const PIXELS = 24e6;      // en tout : environ 96 Mo, une bande à la taille du fichier en pesant neuf
function garder(cle: string, faire: () => HTMLCanvasElement, max = 26, ou = cache, pixels = PIXELS) {
  let c = ou.get(cle); if (c) { ou.delete(cle); ou.set(cle, c); return c; }
  c = faire(); ou.set(cle, c); let total = 0; for (const x of ou.values()) total += x.width * x.height;
  for (const [k, x] of ou) { if (x === c || (ou.size <= max && total <= pixels)) break; ou.delete(k); total -= x.width * x.height; } return c;
}
export const viderCache = () => { cache.clear(); couches.clear(); };
const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; return [c, x]; };

const cleBande = (b: Bande, format: FormeId, film: ReglageFilm, r: Ressources, e: number) => `b|${e.toFixed(4)}|${format}|${JSON.stringify([b.frame, b.caption, film])}|${b.photoIds.map((id) => { const p = r.photos.get(id); return p ? `${p.id}${JSON.stringify(p.cadrage)}` : '-'; }).join()}`;
/**
 * Le papier et les ornements d'un cadre, sans photo : ils ne changent ni avec le film, ni avec la légende. Dessinés par paliers, trois par doublement de taille :
 * une bande tournée, agrandie ou réduite reprend ceux qui existent. S'il n'y en a que de plus petits, on les montre, et `manque` reçoit le dessin à faire.
 */
function couche(quoi: 'papier' | 'dessus', b: Bande, format: FormeId, echelle: number, manque?: (() => void)[]): { cv: HTMLCanvasElement; juste: boolean } {
  const f = FORMES[format], C = cadre(b.frame), z = zoneDe(format), n = Math.ceil(Math.log2(echelle) * 3 - 1e-6), cle = (k: number) => `${quoi}|${b.frame}|${format}|${k}`;
  const faire = () => garder(cle(n), () => { const e = 2 ** (n / 3), [cv, c] = canvas(f.w * e, f.h * e); c.scale(e, e); if (quoi === 'papier') C.papier(c, z); else C.dessus?.(c, z); return cv; }, 12, couches, 9e6);
  for (let k = n; k <= n + 4; k++) { const cv = couches.get(cle(k)); if (cv) return { cv: garder(cle(k), () => cv, 12, couches), juste: true }; }
  if (manque) for (let k = n - 1; k >= n - 6; k--) { const cv = couches.get(cle(k)); if (cv) { manque.push(faire); return { cv, juste: false }; } }
  return { cv: faire(), juste: true };
}
/** Une bande finie. `e` : échelle, 1 pour l'impression. */
export function dessinerBande(b: Bande, format: FormeId, film: ReglageFilm, r: Ressources, e: number, garde = true): HTMLCanvasElement {
  const pas = bandeParPas(b, format, film, r, e, garde); for (;;) { const x = pas.next(); if (x.done) return x.value; }
}
/** La même, une photo à la fois. */
function* bandeParPas(b: Bande, format: FormeId, film: ReglageFilm, r: Ressources, e: number, voulu = true): Generator<void, HTMLCanvasElement> {
  const garde = voulu && !r.aplat;
  const f = FORMES[format], C = cadre(b.frame), z = zoneDe(format), cle = cleBande(b, format, film, r, e), deja = garde ? cache.get(cle) : undefined; if (deja) return garder(cle, () => deja);
  const [cv, c] = canvas(f.w * e, f.h * e), parCouches = garde && e < 0.6; let complet = true;      // à la taille d'impression, une couche pèse autant que la bande : on dessine directement
  c.save(); c.scale(e, e); const bord = C.bord?.(z); if (bord) c.clip(bord);
  const poser = (quoi: 'papier' | 'dessus') => { if (parCouches) { const l = couche(quoi, b, format, e, r.manque); complet &&= l.juste; c.drawImage(l.cv, 0, 0, f.w, f.h); } else { c.save(); if (quoi === 'papier') C.papier(c, z); else C.dessus?.(c, z); c.restore(); } };
  poser('papier'); yield;
  for (const [i, p] of emplacements(format).entries()) {
    if (r.aplat) { c.fillStyle = r.aplat; c.fillRect(p.x, p.y, p.w, p.h); continue; }
    const ph = r.photos.get(b.photoIds[i]); if (!ph) continue; const w = Math.max(2, Math.round(p.w * e)), h = Math.max(2, Math.round(p.h * e)), v = r.manque ? tirageVoisin(ph, film, w, h) : null;
    if (v) { complet = false; r.manque!.push(() => tirage(ph, film, w, h)); }
    c.drawImage(v ?? tirage(ph, film, w, h), p.x, p.y, p.w, p.h); yield;
  }
  if (C.dessus) poser('dessus');
  if (b.caption) {
    const L = C.legende, large = f.w - 2 * f.marge - (b.frame === 'banh-gung' || b.frame === 'thiep-cu' || b.frame === 'vong-la-thong' ? 330 : 40); c.fillStyle = L.couleur; c.textAlign = 'center'; c.textBaseline = 'middle';
    ajuster(c, b.caption, large, L.taille ?? 52, L.graisse, 0.01, 20);
    c.fillText(b.caption, f.w * (L.x ?? 0.5), f.h - f.bas * (1 - (L.y ?? 0.5)));
  }
  c.restore(); return garde && complet ? garder(cle, () => cv) : cv;
}
/** Ce qu'il reste à préparer pour montrer cette scène d'un coup, en petits morceaux : une photo, un papier, puis une bande. */
export function etapesBandes(s: Scene, r: Ressources, echelle: number): (() => void)[] {
  const l = places(s), f = FORMES[s.format], sans = { ...r, manque: undefined };
  return s.strips.flatMap((b, i) => {
    const e = (l[i].w * echelle) / f.w; if (cache.has(cleBande(b, s.format, s.film, r, e))) return [];
    const photos = emplacements(s.format).flatMap((p, k) => { const ph = r.photos.get(b.photoIds[k]); return ph ? [() => void tirage(ph, s.film, Math.max(2, Math.round(p.w * e)), Math.max(2, Math.round(p.h * e)))] : []; });
    return [...photos, () => void couche('papier', b, s.format, e), () => void couche('dessus', b, s.format, e), () => void dessinerBande(b, s.format, s.film, sans, e)];
  });
}

/** Le dos : papier jauni, filigrane au dahlia, tampon, message. */
export function dessinerVerso(b: Bande, format: FormeId, date: string, e: number): HTMLCanvasElement {
  const f = FORMES[format], couche = f.w > f.h * 1.25, [cv, c] = canvas(f.w * e, f.h * e); c.scale(e, e);
  papier(c, f.w, f.h, { teinte: '#F1E8CF', seed: 17, age: 0.55 });
  c.save(); c.globalAlpha = 0.07; for (let y = 300, i = 0; y < f.h; y += 620, i++) for (let x = i % 2 ? 80 : 380; x < f.w + 200; x += 620) { c.save(); c.translate(x, y); c.rotate(0.4); dahlia(c, 150, { couleur: PALETTE.feuillage, sombre: PALETTE.encre, clair: PALETTE.nuage }); c.restore(); } c.restore();
  // tampon encré, légèrement de travers
  c.save(); c.translate(couche ? f.w - 430 : f.w / 2, couche ? f.h / 2 : f.h - 460); c.rotate(-0.07); c.globalAlpha = 0.72; c.strokeStyle = c.fillStyle = PALETTE.seine; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 250, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 228, 0, 7); c.stroke();
  c.save(); c.translate(0, -104); dahlia(c, 74, { couleur: PALETTE.seine, sombre: PALETTE.seine, clair: '#A9C0CE' }); c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle'; ajuster(c, APP_NAME, 372, 44, 600); c.fillText(APP_NAME, 0, 24); ecriture(c, 38, 500, 0.06); c.fillText(date, 0, 96); c.restore();
  if (b.back.message) {
    const large = f.w - (couche ? 1000 : 260), haut = couche ? f.h - 420 : f.h - 1240; let taille = couche ? 120 : 84, lignes: string[] = [];
    for (; taille > 40; taille -= 4) { ecriture(c, taille, 400); lignes = couper(c, b.back.message, large); if (lignes.length * taille * 1.45 < haut) break; }
    c.fillStyle = '#2B3A52'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; lignes.forEach((l, i) => c.fillText(l, 130, (couche ? 290 : 330) + i * taille * 1.45));
  }
  return cv;
}
export function couper(c: Pick<Ctx, 'measureText'>, texte: string, large: number): string[] {
  const out: string[] = [];
  for (const par of texte.split('\n')) {
    let l = '';
    for (const mot of par.split(' ')) {
      let m = mot; const essai = l ? `${l} ${m}` : m;
      if (c.measureText(essai).width <= large) { l = essai; continue; }
      if (l) out.push(l);
      while (c.measureText(m).width > large && m.length > 1) { let k = m.length - 1; while (k > 1 && c.measureText(m.slice(0, k)).width > large) k--; out.push(m.slice(0, k)); m = m.slice(k); }     // mot plus long que la ligne
      l = m;
    }
    out.push(l);
  }
  return out;
}

// ---------- éléments ----------
/** Flou, décalages et force, en part de la largeur. Lumière en haut à gauche ; deux couches sous une bande. */
type Ombre = [flou: number, x: number, y: number, force: number];
const OMBRES: Record<'item' | 'bande', Ombre[]> = { item: [[0.008, 0.002, 0.005, 0.42]], bande: [[0.004, 0.0009, 0.0015, 0.45], [0.022, 0.0066, 0.011, 0.38]] };
function ombrer(c: Ctx, [f, x, y, a]: Ombre, W: number) { c.shadowColor = alpha(PALETTE.encre, a); c.shadowBlur = W * f; c.shadowOffsetX = W * x; c.shadowOffsetY = W * y; }
let mesure: Ctx | null = null;
function boiteTexte(i: Extract<Item, { kind: 'text' }>) {
  mesure ??= document.createElement('canvas').getContext('2d')!; ecriture(mesure, 100, 600, -0.01);
  const l = i.texte.split('\n'), w = Math.max(20, ...l.map((x) => mesure!.measureText(x).width)) + 40; return { lignes: l, w, h: l.length * 128 + 24 };
}
/** Une bande se saisit comme un sticker : elle entre dans la liste des éléments, entre ceux de derrière et ceux de devant. */
export type Element = Item | { id: string; kind: 'bande'; x: number; y: number; scale: number; rotation: number; ratio: number };
function bandes(s: Scene): Element[] { if (s.canvas === 'alone') return []; const [W, H] = toile(s), l = places(s); return empilement(s).map((i) => { const p = l[i]; return { id: `bande-${i}`, kind: 'bande', x: p.x / W, y: p.y / H, scale: p.w / W, rotation: p.a, ratio: p.h / p.w }; }); }
export function ratioItem(i: Element) { if (i.kind === 'bande') return i.ratio; if (i.kind === 'sticker') return ratioSticker(i.ref); const b = boiteTexte(i); return b.h / b.w; }

/** `large` : la largeur de l'élément quand on le dessine à part, sans son ombre. */
function dessinerItem(c: Ctx, i: Item, r: Ressources, W: number, H: number, auto: string, large?: number) {
  const w = large ?? i.scale * W, aplat = i.kind === 'sticker' && estSilhouette(i.ref); c.save();
  if (!aplat && !large) ombrer(c, OMBRES.item[0], W);      // une silhouette est un aplat imprimé : pas d'ombre
  c.translate(i.x * W, i.y * H); c.rotate(i.rotation); if (i.flip) c.scale(-1, 1);
  if (i.kind === 'sticker') { const im = r.images.get(aplat ? cleSilhouette(i.ref, i.couleur ?? auto) : `s:${i.ref}`); if (im) { const h = w * ratioSticker(i.ref); c.drawImage(reduite(im, w), -w / 2, -h / 2, w, h); } }
  else {
    const b = boiteTexte(i), k = w / b.w; c.scale(k, k); ecriture(c, 100, 600, -0.01); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (!i.contour) c.shadowColor = 'transparent';
    b.lignes.forEach((l, n) => { const y = (n - (b.lignes.length - 1) / 2) * 128; if (i.contour) { c.strokeStyle = '#FBFBF6'; c.lineWidth = 22; c.strokeText(l, 0, y); c.shadowColor = 'transparent'; } c.fillStyle = i.couleur; c.fillText(l, 0, y); });
  }
  c.restore();
}

function dessinerFond(c: Ctx, s: Scene, r: Ressources, W: number, H: number) {
  if (s.canvas === 'alone') return;
  const b = s.background;
  if (b.kind === 'color') { c.fillStyle = b.id; c.fillRect(0, 0, W, H); return; }
  if (b.kind === 'pattern') { dessinerMotif(c, b.id, r.images, W, H); return; }
  if (b.kind === 'painting' || b.kind === 'image') {
    const im = r.images.get(`${b.kind === 'image' ? 'f' : 't'}:${b.id}`); c.fillStyle = PALETTE.nuage; c.fillRect(0, 0, W, H); if (!im) return;
    if (b.kind === 'image') { const f = decouper(im.width, im.height, W / H, b.cadrage ?? CENTRE); c.drawImage(im, f.x, f.y, f.w, f.h, 0, 0, W, H); return; }
    const e = Math.max(W / im.width, H / im.height), [px, py] = TABLEAUX[b.id].mobile.split(' ').map((v) => parseFloat(v) / 100); c.drawImage(im, (W - im.width * e) * px, (H - im.height * e) * py, im.width * e, im.height * e); return;
  }
  // matières dessinées à taille fixe puis agrandies : le même grain de velours à l'écran et à l'export
  c.drawImage(matiere(b.id, toile(s)), 0, 0, W, H);
}
const matiere = (id: MatiereId, [tw, th]: [number, number]) => garder(`f|${id}|${tw}x${th}`, () => { const [cv, x] = canvas(tw / 2, th / 2); MATIERES[id].dessiner(x, tw / 2, th / 2); return cv; });
const aMatiere = (s: Scene) => (s.canvas !== 'alone' && s.background.kind === 'texture' ? s.background.id : null);
export const fondPret = (s: Scene) => { const id = aMatiere(s); return !id || cache.has(`f|${id}|${toile(s).join('x')}`); };
/** Dessine d'avance la matière du fond, par tranches. Sans effet sur un tableau, un motif ou un aplat. */
export function* fondParPas(s: Scene): Generator<void, void> {
  const id = aMatiere(s); if (!id || fondPret(s)) return; const [tw, th] = toile(s), M = MATIERES[id]; if (!M.parPas) { matiere(id, [tw, th]); return; }
  const [cv, x] = canvas(tw / 2, th / 2); yield* M.parPas(x, tw / 2, th / 2); garder(`f|${id}|${tw}x${th}`, () => cv);
}

function dessinerBandes(c: Ctx, s: Scene, r: Ressources, e: number, suivre: (id: string, faire: () => void) => void) {
  const l = places(s);
  for (const i of empilement(s)) suivre(`bande-${i}`, () => {
    const p = l[i], w = p.w * e, h = p.h * e, cv = dessinerBande(s.strips[i], s.format, s.film, r, w / FORMES[s.format].w);
    c.save(); c.translate(p.x * e, p.y * e); c.rotate(p.a);
    if (s.canvas !== 'alone') {
      // la première ombre seule, l'image étant posée hors champ : dessinée deux fois, une bande penchée perd son bord lissé
      const [lisere, portee] = OMBRES.bande, W = toile(s)[0] * e, loin = 3 * W, m = c.getTransform(); ombrer(c, lisere, W); c.shadowOffsetX += loin; c.setTransform(m.a, m.b, m.c, m.d, m.e - loin, m.f); c.drawImage(cv, -w / 2, -h / 2, w, h);
      c.setTransform(m); ombrer(c, portee, W); c.drawImage(cv, -w / 2, -h / 2, w, h);
    }
    else c.drawImage(cv, -w / 2, -h / 2, w, h);
    c.restore();
  });
}
/** Sur une matière ou un aplat : l'encre des stickers et un léger halo. Sur un motif ou une image : une étiquette de papier, sinon elle s'y perd. */
function dessinerSignature(c: Ctx, s: Scene, W: number, H: number, encre: string) {
  if (!s.signature || s.canvas === 'alone') return;
  c.save(); ecriture(c, W * 0.0175, 500, 0.01); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  if (s.background.kind !== 'texture' && s.background.kind !== 'color') {
    const w = c.measureText(APP_NAME).width + W * 0.034, h = W * 0.042, y = H - W * 0.012 - h; c.shadowColor = alpha(PALETTE.encre, 0.35); c.shadowBlur = W * 0.004; c.shadowOffsetY = W * 0.001; c.fillStyle = PALETTE.papier; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, W * 0.004); c.fill();
    c.shadowColor = 'transparent'; c.fillStyle = PALETTE.encre; c.fillText(APP_NAME, W / 2, y + h * 0.68); c.restore(); return;
  }
  c.shadowColor = clarte(encre) > 0.55 ? alpha(PALETTE.encre, 0.85) : alpha(PALETTE.papier, 1); c.shadowBlur = W * 0.006; c.fillStyle = encre;
  for (let k = clarte(encre) > 0.55 ? 1 : 3; k--;) c.fillText(APP_NAME, W / 2, H - W * 0.014);
  c.restore();
}

/**
 * La seule fonction qui dessine une composition, à l'écran comme à l'export. `echelle` 1 : taille d'export.
 * `couche` ne garde qu'une partie, pour redessiner le seul élément saisi pendant un geste.
 */
export function drawScene(c: Ctx, s: Scene, r: Ressources, echelle: number, couche?: { avant?: string; seul?: string; apres?: string }) {
  const [tw, th] = toile(s), W = tw * echelle, H = th * echelle, cible = couche?.avant ?? couche?.seul ?? couche?.apres; let phase: 'avant' | 'seul' | 'apres' = 'avant';
  const actif = () => !couche || (phase === 'avant' && couche.avant) || (phase === 'seul' && couche.seul) || (phase === 'apres' && couche.apres);
  const suivre = (id: string, faire: () => void) => { if (id === cible) phase = 'seul'; if (actif()) faire(); if (id === cible) phase = 'apres'; };
  const auto = couleurAuto(s.background), items = (l: Item[]) => l.forEach((i) => suivre(i.id, () => dessinerItem(c, i, r, W, H, auto)));
  c.imageSmoothingQuality = 'high';
  if (actif()) dessinerFond(c, s, r, W, H);
  items(s.items.filter((i) => i.behindStrip)); dessinerBandes(c, s, r, echelle, suivre);
  items(s.items.filter((i) => !i.behindStrip)); if (actif()) dessinerSignature(c, s, W, H, auto);
}
/** Un élément à part, droit, et son ombre : le temps d'un geste, on les déplace sans rien redessiner. Mesures en pixels de toile. `decal` : où tombe l'ombre, `marge` : ce qu'elle dépasse. */
export type Piece = { image: HTMLCanvasElement; ombre: HTMLCanvasElement | null; decal: [number, number]; marge: number };
/** Un vide autour de l'image : Safari ne lisse pas le bord d'un calque penché, il lisse ce qui est dedans. */
const VIDE = 2;
export function detacher(s: Scene, i: Element, r: Ressources, echelle: number): Piece {
  const W = toile(s)[0] * echelle, w = i.scale * W, h = w * ratioItem(i), [image, c] = canvas(w + 2 * VIDE, h + 2 * VIDE), l0 = image.width - 2 * VIDE, k = l0 / w; c.translate(VIDE, VIDE);
  if (i.kind === 'bande') c.drawImage(dessinerBande(s.strips[Number(i.id.slice(6))], s.format, s.film, r, w / FORMES[s.format].w), 0, 0, l0, image.height - 2 * VIDE);
  else { c.scale(k, k); dessinerItem(c, { ...i, x: 0.5, y: 0.5, rotation: 0 }, r, w, h, couleurAuto(s.background), w); }
  const sans = i.kind === 'sticker' ? estSilhouette(i.ref) : i.kind === 'text' ? !i.contour : s.canvas === 'alone'; if (sans) return { image, ombre: null, decal: [0, 0], marge: 0 };
  const l = OMBRES[i.kind === 'bande' ? 'bande' : 'item'], [, x0, y0] = l[l.length - 1], marge = Math.ceil(W * l[l.length - 1][0] * 1.6), [ombre, o] = canvas(w + 2 * marge, h + 2 * marge), loin = ombre.width + image.width, a = -i.rotation;
  // l'image est posée hors champ, seule son ombre tombe dans la toile
  for (const [f, x, y, force] of l) { const dx = (x - x0) * W, dy = (y - y0) * W; ombrer(o, [f, 0, 0, force], W); o.shadowOffsetX = loin + dx * Math.cos(a) - dy * Math.sin(a); o.shadowOffsetY = dx * Math.sin(a) + dy * Math.cos(a); o.drawImage(image, marge - VIDE - loin, marge - VIDE); }
  return { image, ombre, decal: [x0 * W, y0 * W], marge };
}
/** Ordre d'affichage réel, du fond vers l'avant. */
export const ordre = (s: Scene): Element[] => [...s.items.filter((i) => i.behindStrip), ...bandes(s), ...s.items.filter((i) => !i.behindStrip)];

export function exporter(s: Scene, r: Ressources): HTMLCanvasElement { const [w, h] = toile(s), [cv, c] = canvas(w, h); drawScene(c, s, r, 1); return cv; }
/** La même image qu'`exporter`, en petits pas : entre deux, la page répond et les animations continuent. */
export function* exporterParPas(s: Scene, r: Ressources): Generator<void, HTMLCanvasElement> {
  yield* fondParPas(s); yield; yield* bandesParPas(s, r); yield; return exporter(s, r);
}
/** Les bandes à la taille du fichier, une photo à la fois. Elles servent tant que ni la photo, ni le cadre, ni le film ne changent. */
export function* bandesParPas(s: Scene, r: Ressources): Generator<void, void> {
  for (const [i, p] of places(s).entries()) yield* bandeParPas(s.strips[i], s.format, s.film, r, p.w / FORMES[s.format].w);
}
