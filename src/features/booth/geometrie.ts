export type Rect = { x: number; y: number; w: number; h: number };
export type Geometrie = {
  W: number; H: number; mob: boolean; k: number;
  X: number; Y: number; L: number; T: number; pan: number;   // caisse et panneaux latéraux
  porte: Rect; interieur: Rect;
  viseur: Rect;                                              // cadre vu au fond de la cabine
  cible: Rect & { e: number };                               // le même cadre, une fois entré. e : épaisseur
  bouton: { x: number; y: number };
};

/** Le viseur plein cadre, photo en 4:3. `bas` : hauteur gardée pour la pose, les segments et le déclencheur. */
export function viseurCible(W: number, H: number): Geometrie['cible'] {
  const haut = W < 600 ? 64 : 60, bas = H < 740 ? 210 : 236, marge = W < 600 ? 12 : 40;
  let w = Math.min(W - 2 * marge, 980), e = 0, h = 0;
  for (let i = 0; i < 2; i++) {
    e = Math.min(34, Math.max(16, w * 0.045)); h = ((w - 2 * e) * 3) / 4 + 2 * e;
    if (h > H - haut - bas) w = ((H - haut - bas - 2 * e) * 4) / 3 + 2 * e;
  }
  e = Math.min(34, Math.max(16, w * 0.045)); h = ((w - 2 * e) * 3) / 4 + 2 * e;
  // sur téléphone il reste de la place : le viseur descend un peu, sans coller en haut
  return { x: (W - w) / 2, y: haut + Math.max(0, (H - haut - bas - h) * 0.4), w, h, e };
}

/** La hauteur des trois boutons d'entrée : ils restent sur le velours, le dernier n'a pas de fond et ne se lirait pas sur les carreaux. */
export const BOUTONS = 176;

export function geometrie(W: number, H: number): Geometrie {
  const mob = W < 600, tablette = !mob && H > W;
  const k = mob ? Math.min(W / 390, H / 844) : Math.min(H / 900, W / (tablette ? 900 : 1200));
  const L = (mob ? 318 : 500) * k, T = (mob ? 560 : 590) * k, pan = (mob ? 26 : 122) * k;
  const X = mob ? (W - L) / 2 : Math.min(W - L - 40, W * 0.56);
  const Y = mob ? Math.max(176 * k, Math.min(H - T - 84 * k, 196 * k)) : H - T - Math.max(64 * k, tablette ? 84 : 0);   // sur tablette, la base reste au-dessus du cartel
  const x = X + pan, w = L - 2 * pan, y = Y + 30 * k, h = T - 44 * k, sol = (mob ? 86 : 96) * k;
  const porte = { x, y, w, h: h - (mob ? 34 : 40) * k }, interieur = { x, y, w, h: h - sol };
  const cible = viseurCible(W, H), vw = w * 0.7, vh = (vw * cible.h) / cible.w;
  return {
    W, H, mob, k, X, Y, L, T, pan, porte, interieur, cible,
    viseur: { x: x + (w - vw) / 2, y: y + (mob ? 104 : 92) * k, w: vw, h: vh },
    bouton: { x: x + w / 2, y: Math.min(y + h * (mob ? 0.6 : 0.52), porte.y + porte.h - BOUTONS) },
  };
}

/**
 * Entrée dans la cabine. z : 0 devant la porte, 1 le nez dans le viseur.
 * Le monde grandit autour d'un point fixe, comme un vrai zoom, et le viseur suit exactement.
 */
export function zoom(g: Geometrie, z: number) {
  const s0 = g.viseur.w / g.cible.w, max = 1 / s0, monde = max ** z;
  const c0 = [g.viseur.x + g.viseur.w / 2, g.viseur.y + g.viseur.h / 2], c1 = [g.cible.x + g.cible.w / 2, g.cible.y + g.cible.h / 2];
  const reste = max === 1 ? 0 : (max - monde) / (max - 1);
  const cx = c1[0] + (c0[0] - c1[0]) * reste, cy = c1[1] + (c0[1] - c1[1]) * reste;
  return {
    monde: { x: cx - monde * c0[0], y: cy - monde * c0[1], s: monde },
    viseur: { x: cx - c1[0], y: cy - c1[1], s: monde * s0 },     // origine : centre du viseur
  };
}
