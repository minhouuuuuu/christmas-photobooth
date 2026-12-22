import { tirer } from '@/lib/film/film';
import type { ReglageFilm } from '@/lib/film/presets';
import { TABLEAUX, type TableauId } from '@/lib/paintings';
import { fonte } from '@/lib/police';
import { APP_NAME } from '@/config';
import { alpha, dahlia, laque, PALETTE, papier, rideau, type Ctx } from '@/lib/skins/skins';
import { cadre, zoneDe } from './cadres';
import { places, toile } from './disposition';
import { emplacements, FORMATS, type FormatId } from './formats';
import type { Ressources } from './ressources';
import type { Bande, Item, Scene } from './schema';
import { ratioSticker } from './stickers';

// ---------- cache : ce qui coûte cher et ne change pas d'une image à l'autre ----------
const cache = new Map<string, HTMLCanvasElement>();
function garder(cle: string, faire: () => HTMLCanvasElement, max = 26) {
  let c = cache.get(cle); if (c) { cache.delete(cle); cache.set(cle, c); return c; }
  c = faire(); cache.set(cle, c); while (cache.size > max) cache.delete(cache.keys().next().value!); return c;
}
export const viderCache = () => cache.clear();
const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; return [c, x]; };

/** Une bande finie. `e` : échelle, 1 pour l'impression. */
export function dessinerBande(b: Bande, format: FormatId, film: ReglageFilm, r: Ressources, e: number, garde = true): HTMLCanvasElement {
  const photos = b.photoIds.map((id) => r.photos.get(id)), f = FORMATS[format], C = cadre(b.frame), z = zoneDe(format);
  const faire = () => {
    const [cv, c] = canvas(f.w * e, f.h * e); c.save(); c.scale(e, e); const bord = C.bord?.(z); if (bord) c.clip(bord);
    c.save(); C.papier(c, z); c.restore();
    emplacements(format).forEach((p, i) => { const ph = photos[i]; if (ph) c.drawImage(tirer(ph, film, Math.max(2, Math.round(p.w * e)), Math.max(2, Math.round(p.h * e))), p.x, p.y, p.w, p.h); });
    c.save(); C.dessus?.(c, z); c.restore();
    if (b.caption) {
      const L = C.legende, large = f.w - 2 * f.marge - (b.frame === 'banh-gung' || b.frame === 'thiep-cu' || b.frame === 'vong-la-thong' ? 330 : 40); let t = L.taille; c.fillStyle = L.couleur; c.textAlign = 'center'; c.textBaseline = 'middle';
      do { c.font = fonte(L.police, t); t -= 2; } while (c.measureText(b.caption).width > large && t > 20);
      c.fillText(b.caption, f.w * (L.x ?? 0.5), f.h - f.bas * (1 - (L.y ?? 0.5)));
    }
    c.restore(); return cv;
  };
  return garde ? garder(`b|${e.toFixed(4)}|${format}|${JSON.stringify([b.frame, b.caption, film])}|${photos.map((p) => (p ? `${p.id}${JSON.stringify(p.cadrage)}` : '-')).join()}`, faire) : faire();
}

/** Le dos : papier jauni, filigrane au dahlia, tampon, message. */
export function dessinerVerso(b: Bande, format: FormatId, date: string, e: number): HTMLCanvasElement {
  const f = FORMATS[format], [cv, c] = canvas(f.w * e, f.h * e); c.scale(e, e);
  papier(c, f.w, f.h, { teinte: '#F1E8CF', seed: 17, age: 0.55 });
  c.save(); c.globalAlpha = 0.07; for (let y = 300, i = 0; y < f.h; y += 620, i++) for (let x = i % 2 ? 80 : 380; x < f.w + 200; x += 620) { c.save(); c.translate(x, y); c.rotate(0.4); dahlia(c, 150, { couleur: PALETTE.feuillage, sombre: PALETTE.encre, clair: PALETTE.nuage }); c.restore(); } c.restore();
  // tampon encré, légèrement de travers
  c.save(); c.translate(f.w / 2, f.h - 460); c.rotate(-0.07); c.globalAlpha = 0.72; c.strokeStyle = c.fillStyle = PALETTE.seine; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 250, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 228, 0, 7); c.stroke();
  c.save(); c.translate(0, -104); dahlia(c, 74, { couleur: PALETTE.seine, sombre: PALETTE.seine, clair: '#A9C0CE' }); c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle'; let t = 74; do { c.font = fonte('pinyon', t); t -= 2; } while (c.measureText(APP_NAME).width > 400); c.fillText(APP_NAME, 0, 26); c.font = fonte('xanh', 50); c.fillText(date, 0, 118); c.restore();
  if (b.back.message) {
    const large = f.w - 260; let taille = 118, lignes: string[] = [];
    for (; taille > 44; taille -= 4) { c.font = fonte('patrick', taille); lignes = couper(c, b.back.message, large); if (lignes.length * taille * 1.4 < f.h - 1240) break; }
    c.fillStyle = '#2B3A52'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; lignes.forEach((l, i) => c.fillText(l, 130, 330 + i * taille * 1.4));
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
let mesure: Ctx | null = null;
function boiteTexte(i: Extract<Item, { kind: 'text' }>) {
  mesure ??= document.createElement('canvas').getContext('2d')!; mesure.font = fonte(i.police, 100);
  const l = i.texte.split('\n'), w = Math.max(20, ...l.map((x) => mesure!.measureText(x).width)) + 40; return { lignes: l, w, h: l.length * 128 + 24 };
}
export function ratioItem(i: Item) { if (i.kind === 'sticker') return ratioSticker(i.ref); const b = boiteTexte(i); return b.h / b.w; }

function dessinerItem(c: Ctx, i: Item, r: Ressources, W: number, H: number) {
  const w = i.scale * W; c.save();
  c.shadowColor = alpha(PALETTE.encre, 0.42); c.shadowBlur = W * 0.008; c.shadowOffsetX = W * 0.002; c.shadowOffsetY = W * 0.005;
  c.translate(i.x * W, i.y * H); c.rotate(i.rotation); if (i.flip) c.scale(-1, 1);
  if (i.kind === 'sticker') { const im = r.images.get(`s:${i.ref}`); if (im) { const h = w * ratioSticker(i.ref); c.drawImage(im, -w / 2, -h / 2, w, h); } }
  else {
    const b = boiteTexte(i), k = w / b.w; c.scale(k, k); c.font = fonte(i.police, 100); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (!i.contour) c.shadowColor = 'transparent';
    b.lignes.forEach((l, n) => { const y = (n - (b.lignes.length - 1) / 2) * 128; if (i.contour) { c.strokeStyle = '#FBFBF6'; c.lineWidth = 22; c.strokeText(l, 0, y); c.shadowColor = 'transparent'; } c.fillStyle = i.couleur; c.fillText(l, 0, y); });
  }
  c.restore();
}

function dessinerFond(c: Ctx, s: Scene, r: Ressources, W: number, H: number) {
  if (s.canvas === 'alone') return;
  const b = s.background;
  if (b.kind === 'color') { c.fillStyle = b.id; c.fillRect(0, 0, W, H); return; }
  if (b.kind === 'painting') {
    const im = r.images.get(`t:${b.id}`); c.fillStyle = PALETTE.nuage; c.fillRect(0, 0, W, H); if (!im) return;
    const e = Math.max(W / im.width, H / im.height), [px, py] = TABLEAUX[b.id as TableauId].mobile.split(' ').map((v) => parseFloat(v) / 100); c.drawImage(im, (W - im.width * e) * px, (H - im.height * e) * py, im.width * e, im.height * e); return;
  }
  // matières dessinées à taille fixe puis agrandies : le même grain de velours à l'écran et à l'export
  const [tw, th] = toile(s);
  c.drawImage(garder(`f|${b.id}|${tw}x${th}`, () => { const [cv, x] = canvas(tw / 2, th / 2); if (b.id === 'velours') rideau(x, tw / 2, th / 2 + 14, { plis: 4.2, seed: 5, res: 1 }); else if (b.id === 'laque') laque(x, tw / 2, th / 2, { seed: 4 }); else papier(x, tw / 2, th / 2, { teinte: '#EFE9D8', seed: 4 }); return cv; }), 0, 0, W, H);
}

function dessinerBandes(c: Ctx, s: Scene, r: Ressources, e: number) {
  places(s).forEach((p, i) => {
    const w = p.w * e, h = p.h * e, cv = dessinerBande(s.strips[i], s.format, s.film, r, w / FORMATS[s.format].w);
    c.save(); c.translate(p.x * e, p.y * e); c.rotate(p.a);
    if (s.canvas !== 'alone') for (const [f, d, a] of [[0.004, 0.0015, 0.45], [0.022, 0.011, 0.38]]) { const W = toile(s)[0] * e; c.shadowColor = alpha(PALETTE.encre, a); c.shadowBlur = W * f; c.shadowOffsetX = W * d * 0.6; c.shadowOffsetY = W * d; c.drawImage(cv, -w / 2, -h / 2, w, h); }      // lumière en haut à gauche, deux couches
    else c.drawImage(cv, -w / 2, -h / 2, w, h);
    c.restore();
  });
}
function dessinerSignature(c: Ctx, s: Scene, W: number, H: number) {
  if (!s.signature || s.canvas === 'alone') return;
  c.save(); c.font = fonte('pinyon', W * 0.027); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = PALETTE.papier; c.shadowColor = alpha(PALETTE.encre, 0.85); c.shadowBlur = W * 0.006; c.fillText(APP_NAME, W / 2, H - W * 0.014); c.restore();
}

/**
 * La seule fonction qui dessine une composition, à l'écran comme à l'export. `echelle` 1 : taille d'export.
 * `couche` ne garde qu'une partie, pour redessiner le seul élément saisi pendant un geste.
 */
export function drawScene(c: Ctx, s: Scene, r: Ressources, echelle: number, couche?: { avant?: string; seul?: string; apres?: string }) {
  const [tw, th] = toile(s), W = tw * echelle, H = th * echelle, cible = couche?.avant ?? couche?.seul ?? couche?.apres; let phase: 'avant' | 'seul' | 'apres' = 'avant';
  const actif = () => !couche || (phase === 'avant' && couche.avant) || (phase === 'seul' && couche.seul) || (phase === 'apres' && couche.apres);
  const items = (l: Item[]) => l.forEach((i) => { if (i.id === cible) phase = 'seul'; if (actif()) dessinerItem(c, i, r, W, H); if (i.id === cible) phase = 'apres'; });
  c.imageSmoothingQuality = 'high';
  if (actif()) dessinerFond(c, s, r, W, H);
  items(s.items.filter((i) => i.behindStrip)); if (actif()) dessinerBandes(c, s, r, echelle);
  items(s.items.filter((i) => !i.behindStrip)); if (actif()) dessinerSignature(c, s, W, H);
}
/** Ordre d'affichage réel, du fond vers l'avant. */
export const ordre = (s: Scene) => [...s.items.filter((i) => i.behindStrip), ...s.items.filter((i) => !i.behindStrip)];

export function exporter(s: Scene, r: Ressources): HTMLCanvasElement { const [w, h] = toile(s), [cv, c] = canvas(w, h); drawScene(c, s, r, 1); return cv; }
export const enBlob = (c: HTMLCanvasElement, type = 'image/png', q?: number) => new Promise<Blob>((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error('toBlob'))), type, q));
