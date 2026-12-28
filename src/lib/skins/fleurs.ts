// Les fleurs du Tết : pêcher rose du Nord, abricotier jaune du Sud. Servent à la cabine, aux cadres et aux ornements.
import { alpha, mix, rng, type Ctx } from './skins';

export type Espece = 'dao' | 'mai';
type Teintes = { fond: string; corps: string; bord: string; ombre: string; filet: string; anthere: string; coeur: string; calice: string; bois: string; clairBois: string; feuille: string; jeune: string };
const TEINTES: Record<Espece, Teintes> = {
  dao: { fond: '#C64A63', corps: '#E58A9B', bord: '#FBE3E6', ombre: '#8E2C44', filet: '#F9DDDF', anthere: '#E3AE3F', coeur: '#8A2A40', calice: '#7E2B35', bois: '#4A2A22', clairBois: '#96685A', feuille: '#6F8A45', jeune: '#B4C27A' },
  mai: { fond: '#DE8D1C', corps: '#F3BC33', bord: '#FCE691', ombre: '#9A5A12', filet: '#E08E1E', anthere: '#8E4A17', coeur: '#B9701B', calice: '#8A8B3C', bois: '#4F3527', clairBois: '#A07F62', feuille: '#7A8C3E', jeune: '#C08A4A' },
};

/** Un pétale, du cœur (0,0) vers le haut, haut de 1. Rond et à peine échancré pour le mai, en goutte pleine pour le đào. */
function contour(c: Ctx, espece: Espece, l: number, d: number) {
  c.beginPath(); c.moveTo(0, 0);
  if (espece === 'mai') { c.bezierCurveTo(-l * 0.62, -0.2, -l * 1.28, -0.58, -l * 0.86, -0.86); c.bezierCurveTo(-l * 0.6, -1.02, -0.13, -1.02 - d, 0.015, -0.955); c.bezierCurveTo(0.15, -1.02 + d, l * 0.62, -1.02, l * 0.88, -0.84); c.bezierCurveTo(l * 1.26, -0.56, l * 0.6, -0.2, 0, 0); }
  else { c.bezierCurveTo(-l * 0.75, -0.14, -l * 1.32, -0.51, -l * 0.95, -0.8); c.bezierCurveTo(-l * 0.76, -0.95, -0.13, -0.995, d, -1.015); c.bezierCurveTo(0.14, -0.985, l * 0.77, -0.93, l * 0.96, -0.78); c.bezierCurveTo(l * 1.32, -0.5, l * 0.72, -0.14, 0, 0); }
}
/** Le pétale peint : dégradé du cœur vers le bord, volume en travers, trois nervures à peine visibles. */
function peindre(c: Ctx, espece: Espece, l: number, d: number, clarte: number) {
  const T = TEINTES[espece], g = c.createRadialGradient(0, 0, 0.05, 0, -0.1, 0.95);
  g.addColorStop(0, T.fond); g.addColorStop(0.3, mix(T.fond, T.corps, 0.72)); g.addColorStop(0.62, mix(T.corps, T.bord, 0.2 + clarte)); g.addColorStop(1, mix(T.corps, T.bord, 0.72 + clarte)); contour(c, espece, l, d); c.fillStyle = g; c.fill();
  const v = c.createLinearGradient(-l, 0, l, -0.12); v.addColorStop(0, alpha('#FFFFFF', 0.26)); v.addColorStop(0.42, alpha('#FFFFFF', 0)); v.addColorStop(1, alpha(T.ombre, 0.2)); c.fillStyle = v; c.fill();
  c.strokeStyle = alpha(T.ombre, 0.3); c.lineWidth = 0.016; c.stroke();
  c.strokeStyle = alpha(T.fond, 0.3); c.lineWidth = 0.013; c.beginPath(); for (const x of [-0.5, 0, 0.5]) { c.moveTo(x * 0.12, -0.24); c.quadraticCurveTo(x * l * 0.9, -0.5, x * l * 1.05, x ? -0.72 : -0.8); } c.stroke();
}

/** Un pétale seul, tombé. Même repère que `fleur` : centré, long d'environ `R`. */
export function petale(c: Ctx, espece: Espece, R: number, { seed = 1 }: { seed?: number } = {}) { const r = rng(seed * 31 + 5); c.save(); c.scale(R * (0.62 + r() * 0.38), R); c.translate(0, 0.5); peindre(c, espece, 0.42, (r() - 0.5) * 0.08, r() * 0.2); c.restore(); }

/** Une fleur ouverte, centrée en 0,0, de rayon `R`. */
export function fleur(c: Ctx, espece: Espece, R: number, { seed = 1 }: { seed?: number } = {}) {
  const T = TEINTES[espece], r = rng(seed * 97 + 13), penche = r() * 6.28, ecrase = 0.78 + r() * 0.22, double = espece === 'dao' && r() < 0.45, clarte = r() * 0.16;
  c.save(); c.lineCap = c.lineJoin = 'round';
  c.rotate(penche); c.scale(R, R * ecrase); c.rotate(r() * 6.28);      // vue un peu de côté, jamais deux fois pareil
  const couronne = (n: number, k: number, l: number, tour: number, clair: number) => {
    const P = Array.from({ length: n }, () => ({ a: (r() - 0.5) * 0.16, k: k * (0.93 + r() * 0.09), d: (r() - 0.5) * 0.07, l: l * (0.95 + r() * 0.12) }));
    for (const passe of [0, 1]) for (let i = 0; i < n; i++) {
      const p = P[i]; c.save(); c.rotate(tour + (i * 2 * Math.PI) / n + p.a); c.scale(p.k, p.k);
      if (passe) peindre(c, espece, p.l, p.d, clair); else { c.translate(0.03, 0.07); contour(c, espece, p.l, p.d); c.fillStyle = alpha(T.ombre, 0.2); c.fill(); }      // ombre dessinée, pas floutée : la même à toutes les tailles
      c.restore();
    }
  };
  const l = espece === 'mai' ? 0.44 : 0.45; couronne(5, 1, l, 0, clarte); if (double) couronne(5, 0.68, l * 1.02, 0.63, clarte + 0.08);
  const n = espece === 'mai' ? 19 : 15, h = c.createRadialGradient(0, 0, 0, 0, 0, 0.34); h.addColorStop(0, alpha(T.coeur, 0.75)); h.addColorStop(0.45, alpha(T.coeur, 0.34)); h.addColorStop(1, alpha(T.coeur, 0)); c.fillStyle = h; c.beginPath(); c.arc(0, 0, 0.34, 0, 7); c.fill();
  for (let i = 0; i < n; i++) {
    const a = ((i + r() * 0.7) * 6.283) / n, d = (i % 3 ? 0.4 : 0.27) + r() * 0.1, x = Math.cos(a) * d, y = Math.sin(a) * d; c.strokeStyle = T.filet; c.lineWidth = 0.021; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(x * 0.6 - y * 0.12, y * 0.6 + x * 0.12, x, y); c.stroke();
    c.fillStyle = T.anthere; c.beginPath(); c.arc(x, y, 0.036, 0, 7); c.fill(); c.fillStyle = alpha('#FFF3C4', 0.6); c.beginPath(); c.arc(x - 0.01, y - 0.013, 0.014, 0, 7); c.fill();
  }
  c.fillStyle = mix(T.coeur, T.jeune, 0.35); c.beginPath(); c.arc(0, 0, 0.055, 0, 7); c.fill(); c.restore();
}

/** Un bouton posé en 0,0, qui pointe vers le haut. `ouvert` : 0 fermé, 1 prêt à s'ouvrir. `R` : la taille d'une fleur ouverte. */
export function bouton(c: Ctx, espece: Espece, R: number, { seed = 1, ouvert = 0 }: { seed?: number; ouvert?: number } = {}) {
  const T = TEINTES[espece], r = rng(seed * 53 + 3), k = R * (0.42 + ouvert * 0.24 + r() * 0.07), l = 0.36 + ouvert * 0.13;
  c.save(); c.lineCap = 'round'; c.strokeStyle = T.calice; c.lineWidth = R * 0.06; c.beginPath(); c.moveTo(0, R * 0.12); c.lineTo(0, 0); c.stroke(); c.scale(k, k);
  for (const [a, e] of ouvert > 0.3 ? [[-0.52, 0.86], [0.52, 0.86], [-0.2, 0.98], [0.24, 0.96]] : [[-0.2, 0.94], [0.2, 0.94], [0, 1]]) { c.save(); c.rotate(a); c.scale(e, e); peindre(c, espece, l, 0, espece === 'dao' ? -0.16 : -0.1); c.restore(); }
  c.fillStyle = T.calice; for (const a of [-0.62, 0.62, 0]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(-0.13, 0.05); c.quadraticCurveTo(-0.15, -0.22, 0, -0.42); c.quadraticCurveTo(0.15, -0.22, 0.13, 0.05); c.fill(); c.restore(); }
  c.fillStyle = mix(T.calice, T.bois, 0.3); c.beginPath(); c.ellipse(0, 0.03, 0.17, 0.11, 0, 0, 7); c.fill(); c.restore();
}

/** Une petite feuille tendre, du pied (0,0) vers le haut. */
export function feuille(c: Ctx, espece: Espece, long: number, { seed = 1 }: { seed?: number } = {}) {
  const T = TEINTES[espece], r = rng(seed * 41 + 7), l = 0.13 + r() * 0.05, q = (r() - 0.5) * 0.3; c.save(); c.scale(long, long); c.lineCap = 'round';
  const g = c.createLinearGradient(-l, 0, l, -1); g.addColorStop(0, T.feuille); g.addColorStop(1, T.jeune);
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-l * 1.5, -0.28, -l + q * 0.5, -0.72, q, -1); c.bezierCurveTo(l + q * 0.6, -0.68, l * 1.5, -0.26, 0, 0); c.fill();
  c.fillStyle = alpha(T.feuille, 0.4); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(q * 0.15, -0.55, q, -1); c.bezierCurveTo(l + q * 0.6, -0.68, l * 1.5, -0.26, 0, 0); c.fill();      // la moitié à l'ombre
  c.strokeStyle = alpha('#F4F1CE', 0.6); c.lineWidth = 0.018; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(q * 0.15, -0.55, q * 0.9, -0.92); c.stroke(); c.restore();
}

type Noeud = { x: number; y: number; w: number; a: number };
type Tige = { n: Noeud[]; rang: number };
/** Le bois : une tige qui change de cap à chaque nœud, et dont les rameaux continuent l'ancien cap. C'est ce qui fait le pêcher noueux. */
function pousser(r: () => number, long: number, epais: number, ampleur: number): Tige[] {
  const tiges: Tige[] = [], tige = (x: number, y: number, cap: number, L: number, w: number, rang: number, s: number, pas: number) => {
    const n: Noeud[] = [{ x, y, w, a: cap }]; tiges.push({ n, rang }); let a = cap;
    for (let i = 1; i <= pas; i++) {
      s = r() < 0.86 ? -s : s; const l = (L / pas) * (0.72 + r() * 0.56), t = i / pas; a = cap * (1 - t * (rang ? 0.35 : 1)) + s * (0.2 + r() * 0.34) * (rang ? 0.85 : 1); x += Math.cos(a) * l; y += Math.sin(a) * l; n.push({ x, y, w: w * (1 - t * (rang ? 0.72 : 0.8)), a });
    }
    return n;
  };
  const tronc = tige(0, 0, 0, long, epais, 0, r() < 0.5 ? -1 : 1, 7), fin = tronc[7], k = long / Math.hypot(fin.x, fin.y), t0 = -Math.atan2(fin.y, fin.x);      // redressé : la pointe tombe juste au bout de l'axe
  for (const p of tronc) { const x = p.x * k, y = p.y * k; p.x = x * Math.cos(t0) - y * Math.sin(t0); p.y = (x * Math.sin(t0) + y * Math.cos(t0)) * Math.min(1, ampleur * 1.2); }
  for (let i = 1; i < 7; i++) tronc[i].a = Math.atan2(tronc[i].y - tronc[i - 1].y, tronc[i].x - tronc[i - 1].x);
  for (let i = 1; i < 7; i++) {
    const p = tronc[i], q = tronc[i + 1], apres = Math.atan2(q.y - p.y, q.x - p.x), s = Math.sign(p.a - apres) || 1, L = long * (0.17 + r() * 0.19) * (1 - i * 0.055) * (0.45 + 0.55 * ampleur), n = tige(p.x, p.y, p.a + s * (0.42 + r() * 0.42) * (0.4 + 0.6 * ampleur), L, p.w * 0.56, 1, s, 3);
    if (r() < 0.75) tige(n[1].x, n[1].y, n[1].a - s * (0.5 + r() * 0.35), L * (0.36 + r() * 0.2), n[1].w * 0.66, 2, -s, 2);
    if (r() < 0.4) tige(p.x, p.y, apres - s * (0.6 + r() * 0.3), L * 0.4, p.w * 0.36, 2, s, 2);
  }
  return tiges;
}
/** Des points entre les nœuds, un peu déviés, un peu pincés : sans eux le bois a l'air d'un tuyau. */
function noueux(t: Tige, r: () => number): Noeud[] {
  const pas = t.rang ? 2 : 4; return t.n.flatMap((p, i) => {
    const q = t.n[i + 1], renfle = { ...p, w: p.w * (i && q ? 1.24 + r() * 0.2 : 1) }; if (!q) return [renfle];
    const a = Math.atan2(q.y - p.y, q.x - p.x); return [renfle, ...Array.from({ length: pas - 1 }, (_, k) => { const f = (k + 0.75 + r() * 0.5) / pas, w = p.w + (q.w - p.w) * f, d = (r() - 0.5) * w * 0.5; return { x: p.x + (q.x - p.x) * f - Math.sin(a) * d, y: p.y + (q.y - p.y) * f + Math.cos(a) * d, w: w * (0.8 + r() * 0.24), a }; })];
  });
}
function bois(c: Ctx, t: Tige, T: Teintes, r: () => number) {
  const P = noueux(t, r), fin = P.length - 1, cote = (s: number, k: number) => P.map((p, i) => { const q = P[Math.min(fin, i + 1)], o = P[Math.max(0, i - 1)], a = Math.atan2(q.y - o.y, q.x - o.x) + (s * Math.PI) / 2, w = p.w * 0.5 * k * (0.9 + (((i * 7 + (s > 0 ? 3 : 0)) % 5) / 5) * 0.24); return [p.x + Math.cos(a) * w, p.y + Math.sin(a) * w]; });
  const suivre = (l: number[][], debut: boolean, de = 0, a = l.length) => { if (debut) c.moveTo(l[de][0], l[de][1]); else c.lineTo(l[de][0], l[de][1]); for (let i = de + 1; i < a; i++) { const [x, y] = l[i], [u, v] = l[i - 1], f = 0.32; c.lineTo(u + (x - u) * (1 - f), v + (y - v) * (1 - f)); if (i < a - 1) { const [m, n] = l[i + 1]; c.quadraticCurveTo(x, y, x + (m - x) * f, y + (n - y) * f); } else c.lineTo(x, y); } };
  c.fillStyle = T.bois; c.beginPath(); suivre(cote(-1, 1), true); suivre(cote(1, 1).reverse(), false); c.closePath(); c.fill();
  // lumière sur l'arête du haut, ombre dessous : par morceaux, l'écorce n'est pas un vernis
  c.lineJoin = 'round'; c.lineCap = 'butt'; const haut = cote(-1, 0.5), dessous = cote(1, 0.6);
  for (let i = 0; i < fin; i++) { const w = P[i].w; c.strokeStyle = alpha(T.clairBois, 0.4 + r() * 0.42); c.lineWidth = w * (0.1 + r() * 0.14); c.beginPath(); suivre(haut, true, i, Math.min(fin + 1, i + 2 + (r() < 0.4 ? 1 : 0))); c.stroke(); c.strokeStyle = alpha('#1E0F0B', 0.42); c.lineWidth = w * 0.18; c.beginPath(); suivre(dessous, true, i, i + 2); c.stroke(); }
  c.lineCap = 'round';
  if (t.rang < 2) for (let i = 1; i <= fin; i++) for (let k = 0; k < (t.rang ? 1 : 3); k++) {      // petits traits en travers et fentes en long
    const f = 0.1 + r() * 0.8, o = P[i - 1], p = P[i], x = o.x + (p.x - o.x) * f, y = o.y + (p.y - o.y) * f, long = r() < 0.35, w = p.w * (long ? 0.4 : 0.1 + r() * 0.2), a = Math.atan2(p.y - o.y, p.x - o.x) + (long ? 0 : 1.25 + r() * 0.5); c.strokeStyle = r() < 0.45 ? alpha(T.clairBois, 0.6) : alpha('#1E0F0B', 0.5); c.lineWidth = p.w * 0.06; c.beginPath(); c.moveTo(x - Math.cos(a) * w, y - Math.sin(a) * w); c.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w); c.stroke();
  }
  if (!t.rang) {      // la coupe du sécateur au pied, et deux nœuds dans le bois
    const p = P[0], a = Math.atan2(P[1].y - p.y, P[1].x - p.x); c.save(); c.translate(p.x, p.y); c.rotate(a + 0.12); c.fillStyle = T.bois; c.beginPath(); c.ellipse(0, 0, p.w * 0.24, p.w * 0.53, 0, 0, 7); c.fill(); c.fillStyle = mix(T.clairBois, '#F0D9B4', 0.5); c.beginPath(); c.ellipse(-p.w * 0.03, 0, p.w * 0.17, p.w * 0.41, 0, 0, 7); c.fill(); c.strokeStyle = alpha(T.bois, 0.45); c.lineWidth = p.w * 0.035; c.beginPath(); c.ellipse(-p.w * 0.03, 0, p.w * 0.08, p.w * 0.2, 0, 0, 7); c.stroke(); c.restore();
    for (const i of [2, 9]) { const n = P[Math.min(i, fin)], q = n.w * 0.24; c.save(); c.translate(n.x, n.y); c.rotate(n.a); c.fillStyle = '#26130E'; c.beginPath(); c.ellipse(0, 0, q * 1.25, q * 0.72, 0, 0, 7); c.fill(); c.strokeStyle = alpha(T.clairBois, 0.8); c.lineWidth = q * 0.28; c.beginPath(); c.ellipse(0, 0, q * 1.55, q, 0, 3, 5.9); c.stroke(); c.restore(); }
  }
}

/**
 * Une branche qui part de 0,0 vers la droite (axe x), longue de `long`. `fleurs` : combien d'ouvertes.
 * `ampleur` : 1 pour des rameaux libres (un quart de la longueur de chaque côté), moins pour longer un bord. `taille` : grosseur des fleurs. `epais` : grosseur du bois.
 */
export function branche(c: Ctx, espece: Espece, long: number, { seed = 1, fleurs = 7, ampleur = 1, taille = 1, epais = 1 }: { seed?: number; fleurs?: number; ampleur?: number; taille?: number; epais?: number } = {}) {
  const T = TEINTES[espece], r = rng(seed * 131 + 17), tiges = pousser(r, long, long * 0.04 * epais, ampleur), R = long * 0.088 * taille * (6 / Math.max(3, fleurs)) ** 0.35;
  // où une fleur peut naître : sur les nœuds et au bout des rameaux, jamais au pied de la branche
  const sites = tiges.flatMap((t, k) => t.n.flatMap((p, i) => (i === 0 || (t.rang === 0 && i < 2) ? [] : [{ ...p, bout: i === t.n.length - 1, rang: t.rang, k, s: r() < 0.5 ? -1 : 1, v: r() + (t.rang === 0 ? 0.25 : 0) }])));
  const ordre = [...sites].sort((a, b) => a.v - b.v), ouvertes: { x: number; y: number; R: number; g: number }[] = [];
  for (const serre of [1.75, 1.2, 0.8]) for (const p of ordre) {
    if (ouvertes.length >= fleurs) break;
    const q = R * (0.72 + r() * 0.42), a = p.a + p.s * (p.bout ? 0.3 : 1.45), e = q * (p.bout ? 0.3 : 0.42), x = p.x + Math.cos(a) * e, y = p.y + Math.sin(a) * e;
    if (ouvertes.every((o) => Math.hypot(o.x - x, o.y - y) > (o.R + q) * 0.5 * serre)) ouvertes.push({ x, y, R: q, g: Math.floor(r() * 900) });
  }
  const libre = (x: number, y: number, d: number) => ouvertes.every((o) => Math.hypot(o.x - x, o.y - y) > o.R * d);
  c.save();
  for (const p of sites) if (p.rang && r() < (p.bout ? 0.7 : 0.3)) for (const s of r() < 0.5 ? [-1, 1] : [p.s]) { c.save(); c.translate(p.x, p.y); c.rotate(p.a + Math.PI / 2 + s * (0.35 + r() * 0.5)); feuille(c, espece, R * (0.62 + r() * 0.42), { seed: Math.floor(r() * 900) }); c.restore(); }
  for (const t of [...tiges].sort((a, b) => b.rang - a.rang)) bois(c, t, T, r);
  for (const p of sites) for (const s of p.bout ? [0] : [p.s, -p.s]) {
    const a = p.a + s * (0.75 + r() * 0.4), x = p.x + Math.cos(a) * p.w * 0.5, y = p.y + Math.sin(a) * p.w * 0.5, tire = r(); if (tire > (p.bout ? 1 : 0.42) || !libre(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3, 0.85)) continue;
    c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.translate(0, -R * 0.08); bouton(c, espece, R * (0.8 + r() * 0.25), { seed: Math.floor(r() * 900), ouvert: r() < 0.35 ? 0.9 : 0 }); c.restore();
  }
  for (const o of ouvertes) { c.save(); c.translate(o.x, o.y); fleur(c, espece, o.R, { seed: o.g }); c.restore(); }
  c.restore();
}
