// Fonds de matière, dessinés une fois à demi-taille puis agrandis : le même grain à l'écran et à l'export.
import { deSaison, SAISON, type Saison } from '@/config';
import { alpha, laque, papier, rideau, rng, tisser, type Ctx } from '@/lib/skins/skins';

/** `parPas` : le même dessin en tranches, pour ce qui se calcule point par point. */
type Matiere = { saison?: Saison; nom: [vi: string, fr: string, en: string]; clair: boolean; dessiner: (c: Ctx, w: number, h: number) => void; parPas?: (c: Ctx, w: number, h: number) => Generator<void, void> };
const velours = (couleur: string, seed = 5) => { const o = { plis: 4.2, seed, res: 1, couleur }; return { dessiner: (c: Ctx, w: number, h: number) => rideau(c, w, h + 14, o), parPas: (c: Ctx, w: number, h: number) => tisser(c, w, h + 14, o) }; };
const degrade = (arrets: [number, string][], dx = 0.35) => (c: Ctx, w: number, h: number) => {
  const g = c.createLinearGradient(w * dx, 0, w * (1 - dx), h); for (const [t, k] of arrets) g.addColorStop(t, k); c.fillStyle = g; c.fillRect(0, 0, w, h);
  grainer(c, w, h, 15);
};
/** Un grain léger : sans lui, un dégradé fait des marches une fois compressé par les réseaux. */
function grainer(c: Ctx, w: number, h: number, force: number) {
  const r = rng(9), t = document.createElement('canvas'); t.width = t.height = 128; const x = t.getContext('2d')!, d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = r() * 255; d.data[i + 3] = force; } x.putImageData(d, 0, 0); c.fillStyle = c.createPattern(t, 'repeat')!; c.fillRect(0, 0, w, h);
}
/** Lumières de Noël hors foyer, sur une nuit de sapin. */
const lumieres = (c: Ctx, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16261F'); g.addColorStop(1, '#0E1814'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rng(21);
  for (let i = 0; i < 90; i++) { const R = w * (0.012 + r() * r() * 0.075), x = r() * w, y = r() * h, [a, b, k] = [[255, 205, 120], [255, 170, 92], [238, 92, 74], [255, 232, 190]][Math.floor(r() * 4)], o = 0.1 + r() * 0.3, f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, `rgba(${a},${b},${k},${o * 0.7})`); f.addColorStop(0.82, `rgba(${a},${b},${k},${o})`); f.addColorStop(1, `rgba(${a},${b},${k},0)`); c.fillStyle = f; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); }
};

// ---------- le Tết ----------
type RVB = [number, number, number];
/** Le grain est pensé pour 540 points de large. Le fichier en a deux ou trois fois plus : même dessin, plus fin. En vignette, on garde l'échelle et on voit un coin de la matière. */
const unite = (w: number) => Math.max(1, w / 540);
/** Bruit lisse, de 0 à 1 : les nuages de la pâte à papier et les couches de laque. */
const bruit = (seed: number) => {
  const r = rng(seed), t = Float32Array.from({ length: 4096 }, r);
  return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (m: number, n: number) => t[((n & 63) << 6) | (m & 63)], h = q(i, j), l = q(i, j + 1); return (h + (q(i + 1, j) - h) * a) * (1 - b) + (l + (q(i + 1, j + 1) - l) * a) * b; };
};
/** Peint point par point sur une toile à part : `putImageData` ignore l'échelle et l'opacité du contexte. */
function* parPoint(c: Ctx, w: number, h: number, faire: (x: number, y: number, s: RVB) => void): Generator<void, void> {
  const u = unite(w), W = Math.ceil(w), H = Math.ceil(h), t = document.createElement('canvas'); t.width = W; t.height = H; const g = t.getContext('2d')!, im = g.createImageData(W, H), d = im.data, s: RVB = [0, 0, 0];
  for (let y = 0, i = 0; y < H; y++) { for (let x = 0; x < W; x++, i += 4) { faire(x / u, y / u, s); d[i] = s[0]; d[i + 1] = s[1]; d[i + 2] = s[2]; d[i + 3] = 255; } if (y % 60 === 59) yield; }
  g.putImageData(im, 0, 0); c.drawImage(t, 0, 0, W, H);
}
/** D'un seul coup pour une vignette, en tranches pour l'atelier : un téléphone met plusieurs images à tout peindre. */
const tranches = (peindre: (c: Ctx, w: number, h: number) => Generator<void, void>) => ({ dessiner: (c: Ctx, w: number, h: number) => { const pas = peindre(c, w, h); while (!pas.next().done); }, parPas: peindre });
/** Fibres longues et souples du papier dó. */
function fibres(c: Ctx, w: number, h: number, r: () => number, n: number, couleurs: string[], long: number, force: number) {
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = long * (0.35 + r()), a = r() * 6.3, b = a + (r() - 0.5) * 1.7, k = a + (r() - 0.5) * 2.4; c.strokeStyle = alpha(couleurs[Math.floor(r() * couleurs.length)], force * (0.35 + r() * 0.65)); c.lineWidth = 0.45 + r() * r() * 0.8; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + Math.cos(a) * l * 0.35, y + Math.sin(a) * l * 0.35, x + Math.cos(k) * l * 0.7, y + Math.sin(k) * l * 0.7, x + Math.cos(b) * l, y + Math.sin(b) * l); c.stroke(); }
}
/** Un éclat de feuille d'or ou de nacre : un petit polygone déchiré. */
function eclat(c: Ctx, x: number, y: number, R: number, r: () => number) { const n = 5 + Math.floor(r() * 3), a0 = r() * 6.3, e = 0.55 + r() * 0.45; c.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283, q = R * (0.55 + r() * 0.55); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * e); } c.closePath(); c.fill(); }
/** Bords un peu plus sombres : le regard reste sur les bandes. */
function bords(c: Ctx, w: number, h: number, couleur: string, force: number) { const g = c.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.45, Math.hypot(w, h) * 0.6); g.addColorStop(0, alpha(couleur, 0)); g.addColorStop(1, alpha(couleur, force)); c.fillStyle = g; c.fillRect(0, 0, w, h); }

/** Giấy hồng điều : papier dó teint, pâte inégale, fibres, et l'or posé au hasard, mat. */
function* hongDieu(c: Ctx, W: number, H: number): Generator<void, void> {
  const e = unite(W), w = W / e, h = H / e;
  const N = bruit(11), g = rng(12);
  yield* parPoint(c, W, H, (x, y, s) => { const n = N(x / 92, y / 92) * 0.55 + N(x / 31 + 9, y / 31) * 0.3 + N(x / 9, y / 9 + 5) * 0.15 - 0.5, verge = Math.sin(y * 1.9) * 0.9, v = n * 34 + verge + (g() - 0.5) * 9; s[0] = 165 + v; s[1] = 41 + v * 0.62; s[2] = 31 + v * 0.5; });
  const r = rng(5); c.save(); c.scale(e, e); fibres(c, w, h, r, (w * h) / 330, ['#D9705A', '#E08A6C', '#5E130D'], 26, 0.3); fibres(c, w, h, r, (w * h) / 5200, ['#EBA98A'], 52, 0.42);
  // une case sur trois porte de l'or : il reste rare et ne s'amasse jamais
  const p = 46; for (let j = 0; j * p < h; j++) for (let i = 0; i * p < w; i++) { const x = (i + r()) * p, y = (j + r()) * p, t = r(), R = 1.1 + r() ** 2.4 * 5.2, k = r(); if (t > 0.3) continue; c.fillStyle = alpha(k > 0.5 ? '#D9A64A' : '#C18D3A', 0.55 + k * 0.3); eclat(c, x, y, R, r); if (R > 2) { c.fillStyle = alpha('#F0CE84', 0.35); eclat(c, x - R * 0.2, y - R * 0.25, R * 0.45, r); } }
  bords(c, w, h, '#4A0F0A', 0.42); c.restore();
}

/** Giấy điệp : la nacre broyée passée au balai d'aiguilles, qui laisse ses stries. */
function* diep(c: Ctx, W: number, H: number): Generator<void, void> {
  const e = unite(W), w = W / e, h = H / e;
  const N = bruit(21), g = rng(22);
  yield* parPoint(c, W, H, (x, y, s) => { const o = y + 26 * N(x / 170, y / 240) + 5 * N(x / 45 + 3, y / 90), n = (N(x / 105, o / 2.3) - 0.5) * 7 + (N(x / 60 + 7, o / 6) - 0.5) * 7 + (N((x + y) / 130, (y - x) / 130 + 20) - 0.5) * 12 + (g() - 0.5) * 7; s[0] = 243 + n; s[1] = 233 + n; s[2] = 213 + n * 1.15; });
  const r = rng(23); c.save(); c.scale(e, e); fibres(c, w, h, r, (w * h) / 1500, ['#B79A6A', '#FFFFFF', '#CDB58A'], 24, 0.4);
  for (let i = 0; i < (w * h) / 420; i++) { c.fillStyle = r() > 0.35 ? alpha('#FFFFFF', 0.45 + r() * 0.55) : alpha(r() > 0.5 ? '#E3C3BE' : '#BFD0CD', 0.6); eclat(c, r() * w, r() * h, 0.5 + r() ** 3 * 1.7, r); }
  bords(c, w, h, '#B08A54', 0.26); c.restore();
}

/** Sơn mài cánh gián : laque brune poncée jusqu'aux couches rouges et dorées, coquille d'œuf incrustée dans deux angles. */
function* canhGian(c: Ctx, W: number, H: number): Generator<void, void> {
  const e0 = unite(W), w = W / e0, h = H / e0;
  const N = bruit(31), g = rng(32), r = rng(33), T = 8.6, L = Math.ceil(w / T) + 3, pts = Array.from({ length: L * (Math.ceil(h / T) + 3) }, () => [r() * 0.92, r() * 0.92, r()] as const);
  yield* parPoint(c, W, H, (x, y, s) => {
    // bruit tourné puis tordu : droit, il laisserait voir sa grille
    const p1 = N((x + y) / 90, (y - x) / 90 + 30) * 1.6, p2 = N((x - y) / 80 + 30, (x + y) / 80) * 1.6, n = N((x + 0.6 * y) / 105 + p1, (y - 0.6 * x) / 105 + 20 + p2) * 0.6 + N((0.8 * x - y) / 34 + 40 + p2, (0.8 * y + x) / 34 + p1) * 0.4, f = N((x + 0.4 * y) / 7, (y - 0.4 * x) / 7 + 60), rouge = Math.max(0, Math.min(1, (n - 0.4) * 2.4)) * (0.72 + f * 0.28), b = (g() - 0.5) * 5;
    s[0] = 66 + rouge * 34 + b; s[1] = 28 + rouge * 7 + b * 0.7; s[2] = 20 + rouge * 3 + b * 0.6;
    // la coquille : dense dans l'angle, puis des éclats isolés
    const bas = 1 - Math.hypot(x / w, (h - y) / w) / 0.47, haut = 1 - Math.hypot((w - x) / w, y / w) / 0.33, z = Math.max(bas, haut); if (z <= -0.1) return;
    const u = x / T, v = y / T, i0 = Math.floor(u), j0 = Math.floor(v); let d1 = 9, d2 = 9, q = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = (j0 + j + 1) * L + i0 + i + 1, p = pts[k], dx = i0 + i + p[0] - u, dy = j0 + j + p[1] - v, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; q = k; } else if (d < d2) d2 = d; }
    const [, , a] = pts[q], cx = (q % L) - 1, cy = Math.floor(q / L) - 1, dens = z * 2.3 + (N((cx + cy) / 5.5, (cy - cx) / 5.5 + 30) - 0.5) * 1.1; if (dens < a * 0.8 + 0.12) return;
    const e = Math.max(0, Math.min(1, (d2 - d1 - 0.05) * 9)) * (0.7 + 0.2 * Math.min(1, dens)), t = (a - 0.5) * 26 + (f - 0.5) * 14; s[0] += (214 + t - s[0]) * e; s[1] += (190 + t - s[1]) * e; s[2] += (152 + t - s[2]) * e;
  });
  // l'or en poudre, semé autour de la coquille
  c.save(); c.scale(e0, e0); for (let i = 0; i < (w * h) / 420; i++) { const t = r() * r(), a = r() * 1.7 - 0.1, h1 = r() > 0.42, l = w * (0.3 + t * 0.5) * (h1 ? 1 : 0.75), x = h1 ? Math.cos(a) * l : w - Math.cos(a) * l, y = h1 ? h - Math.sin(a) * l : Math.sin(a) * l; c.fillStyle = alpha('#D9A64A', (0.2 + r() * 0.5) * (1 - t * 0.7)); eclat(c, x, y, 0.5 + r() ** 5 * 1.8, r); }
  // le poli : une lueur large, sans arête
  const v = c.createLinearGradient(0, 0, w, h * 0.8); v.addColorStop(0.2, 'rgba(255,226,196,0)'); v.addColorStop(0.5, 'rgba(255,226,196,.10)'); v.addColorStop(0.8, 'rgba(255,226,196,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h); bords(c, w, h, '#180805', 0.45); c.restore();
}

/** Rend flou sans `filter`, absent de Safari : réduire par moitiés, puis remonter par doubles. */
function fondu(im: HTMLCanvasElement, n: number) {
  let t = im; const tailles: [number, number][] = [[im.width, im.height]]; for (let i = 0; i < n; i++) tailles.push([Math.ceil(tailles[i][0] / 2), Math.ceil(tailles[i][1] / 2)]);
  for (const [w, h] of [...tailles.slice(1), ...tailles.slice(0, -1).reverse()]) { const u = document.createElement('canvas'); u.width = w; u.height = h; const x = u.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, w, h); t = u; }
  return t;
}
/** Lampions de Hội An hors foyer : des bulbes de soie à côtes, pendus dans la nuit chaude. Les bandes couvrent le milieu, ils restent en haut et sur les bords. */
function denLong(c: Ctx, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#43180F'); g.addColorStop(0.6, '#38130E'); g.addColorStop(1, '#220D0B'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const lampion = (x: Ctx, px: number, py: number, R: number, [a, b, k]: RVB, o: number, haut: number) => {
    x.save(); x.translate(px * w, py * h); let f = x.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 2.7); f.addColorStop(0, `rgba(${a},${b},${k},.34)`); f.addColorStop(1, `rgba(${a},${b},${k},0)`); x.fillStyle = f; x.fillRect(-R * 3, -R * 3, R * 6, R * 6);
    x.globalAlpha = o; x.strokeStyle = '#1C0B08'; x.lineWidth = R * 0.05; x.beginPath(); x.moveTo(0, -R * 9); x.lineTo(0, -R * haut); x.stroke();
    const bulbe = new Path2D(`M${-R * 0.3} ${-R * haut}C${-R * 0.75} ${-R * haut * 0.95} ${-R} ${-R * 0.5} ${-R} ${-R * 0.1}C${-R} ${R * 0.45} ${-R * 0.5} ${R * 0.6} ${-R * 0.26} ${R * 0.95}H${R * 0.26}C${R * 0.5} ${R * 0.6} ${R} ${R * 0.45} ${R} ${-R * 0.1}C${R} ${-R * 0.5} ${R * 0.75} ${-R * haut * 0.95} ${R * 0.3} ${-R * haut}Z`);
    f = x.createRadialGradient(0, 0, 0, 0, 0, R * 1.1); f.addColorStop(0, '#FFE0A0'); f.addColorStop(0.38, `rgb(${Math.min(255, a + 14)},${b + 40},${k + 22})`); f.addColorStop(0.75, `rgb(${a},${b},${k})`); f.addColorStop(1, `rgb(${Math.round(a * 0.68)},${Math.round(b * 0.6)},${Math.round(k * 0.6)})`); x.fillStyle = f; x.fill(bulbe);
    x.save(); x.clip(bulbe); x.strokeStyle = `rgba(${Math.round(a * 0.5)},${Math.round(b * 0.35)},${Math.round(k * 0.35)},.5)`; x.lineWidth = R * 0.055; for (const e of [0.34, 0.7]) { x.beginPath(); x.ellipse(0, 0, R * e, R * 1.12, 0, 0, 7); x.stroke(); } x.restore();
    x.fillStyle = '#2B120C'; x.fillRect(-R * 0.32, -R * (haut + 0.1), R * 0.64, R * 0.16); x.fillRect(-R * 0.28, R * 0.88, R * 0.56, R * 0.13);
    x.strokeStyle = `rgb(${a},${Math.round(b * 0.9)},${k})`; x.lineWidth = R * 0.075; x.beginPath(); for (let i = -2; i < 3; i++) { x.moveTo(i * R * 0.085, R); x.lineTo(i * R * 0.105, R * 1.62); } x.stroke(); x.restore();
  };
  const R: RVB = [204, 58, 34], A: RVB = [224, 136, 48], P: RVB = [214, 100, 98], plans: [number, [number, number, number, RVB, number][]][] = [
    [4, [[0.24, 0.3, 0.036, A, 0.6], [0.42, 0.2, 0.03, P, 0.55], [0.58, 0.27, 0.034, R, 0.6], [0.77, 0.36, 0.032, A, 0.55], [0.14, 0.62, 0.034, R, 0.5], [0.88, 0.68, 0.036, P, 0.45]]],
    [3, [[0.095, 0.2, 0.12, R, 0.95], [0.335, 0.085, 0.072, A, 0.85], [0.66, 0.1, 0.08, P, 0.85], [0.91, 0.24, 0.135, A, 0.92], [0.02, 0.53, 0.07, P, 0.75], [0.985, 0.57, 0.075, R, 0.8]]],
  ];
  for (const [n, l] of plans) { const t = document.createElement('canvas'); t.width = Math.ceil(w); t.height = Math.ceil(h); const x = t.getContext('2d')!; for (const [px, py, e, k, o] of l) lampion(x, px, py, e * w, k, o, 0.86); c.drawImage(fondu(t, n + Math.round(Math.log2(unite(w)))), 0, 0, t.width, t.height); }
  grainer(c, w, h, 12);
}

const M = {
  'giay-dieu': { saison: 'tet', nom: ['Giấy điều', 'Papier rouge', 'Red paper'], clair: false, ...tranches(hongDieu) },
  'giay-diep': { saison: 'tet', nom: ['Giấy điệp', 'Papier nacré', 'Pearl paper'], clair: true, ...tranches(diep) },
  'canh-gian': { saison: 'tet', nom: ['Sơn mài cánh gián', 'Laque brune', 'Brown lacquer'], clair: false, ...tranches(canhGian) },
  'den-long': { saison: 'tet', nom: ['Đèn lồng', 'Lampions', 'Lantern glow'], clair: false, dessiner: denLong },
  velours: { nom: ['Nhung đỏ', 'Velours rouge', 'Red velvet'], clair: false, ...velours('#9A2F22') },
  'velours-hong': { nom: ['Nhung hồng', 'Velours rose', 'Pink velvet'], clair: false, ...velours('#C9707C', 8) },
  'velours-xanh': { nom: ['Nhung xanh lá', 'Velours vert', 'Green velvet'], clair: false, ...velours('#2F5A41', 12) },
  'velours-lam': { nom: ['Nhung xanh lam', 'Velours bleu', 'Blue velvet'], clair: false, ...velours('#2B4C86', 3) },
  'den-dem': { saison: 'noel', nom: ['Đèn đêm', 'Lumières de nuit', 'Night lights'], clair: false, dessiner: lumieres },
  'hoang-hon': { nom: ['Hoàng hôn', 'Crépuscule', 'Sunset'], clair: false, dessiner: degrade([[0, '#3B4A78'], [0.45, '#B77A8C'], [0.75, '#E9A27C'], [1, '#F2C78F']]) },
  'suong-mai': { nom: ['Sương mai', 'Brume du matin', 'Morning mist'], clair: true, dessiner: degrade([[0, '#C9D9E6'], [0.5, '#EFE3E4'], [1, '#F3D9CE']]) },
  laque: { nom: ['Sơn mài', 'Laque', 'Lacquer'], clair: false, dessiner: (c, w, h) => laque(c, w, h, { seed: 4 }) },
  papier: { nom: ['Giấy', 'Papier', 'Paper'], clair: true, dessiner: (c, w, h) => papier(c, w, h, { teinte: '#EFE9D8', seed: 4 }) },
} satisfies Record<string, Matiere>;
export type MatiereId = keyof typeof M;
export const MATIERES: Record<MatiereId, Matiere> = M;
export const FONDS_MATIERE = Object.keys(M) as [MatiereId, ...MatiereId[]];
/** Le choix de la saison, dans l'ordre. Sans liste, tout ce qui n'est pas d'une autre saison. Un fond absent d'ici reste valide dans une composition. */
const CHOIX: Partial<Record<Saison, MatiereId[]>> = { tet: ['giay-dieu', 'giay-diep', 'canh-gian', 'den-long', 'velours', 'suong-mai'] };
export const MATIERES_VUES = CHOIX[SAISON] ?? FONDS_MATIERE.filter((id) => deSaison(MATIERES[id]));
