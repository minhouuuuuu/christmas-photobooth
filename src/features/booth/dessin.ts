// Portage de .claude/skills/skins-retro/references/accueil.html
import { densite } from '@/lib/image';
import * as S from '@/lib/skins/skins';
import type { Ctx } from '@/lib/skins/skins';
import { branche } from '@/lib/skins/fleurs';
import { lampion, panneauMai, TEINTES as D } from '@/lib/skins/tet';
import { APP_NAME, SAISON } from '@/config';
import type { TableauId } from '@/lib/paintings';
import type { Geometrie } from './geometrie';

export type Vues = Partial<Record<TableauId, HTMLImageElement>>;
export type Textes = { enseigne?: string };

const P = S.PALETTE;
const dans = (c: Ctx, x: number, y: number, f: () => void) => { c.save(); c.translate(x, y); f(); c.restore(); };

/** Met le canvas à la taille voulue et rend un contexte à l'échelle CSS. `max` : la densité au plus, moins pour ce qui reste sombre ou flou. */
export function preparer(cv: HTMLCanvasElement, w: number, h: number, max = 3): Ctx {
  const d = densite(w, h, max);
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  cv.style.width = `${w}px`; cv.style.height = `${h}px`;
  const c = cv.getContext('2d')!; c.setTransform(d, 0, 0, d, 0, 0); return c;
}

/** Derrière le rideau : ombre au sol, caisse, intérieur, carreaux. */
export function dessinerFond(c: Ctx, g: Geometrie) {
  const { X, Y, L, T, k, mob, porte: p, interieur: i } = g;
  // Ombre douce sans ctx.filter : la forme est hors champ, seule son ombre tombe dans l'image.
  // shadowOffset ignore l'échelle du contexte, d'où la correction par le dpr.
  const d = c.getTransform().a, loin = 4000;
  c.save(); c.shadowColor = 'rgba(30,32,22,.72)'; c.shadowBlur = 18 * d; c.shadowOffsetX = -loin * d; c.fillStyle = P.encre; c.beginPath();
  [[8, T - 2], [L, T - 2], [L - 30 * k, T + 18 * k], [-(mob ? 40 : 150) * k, T + 24 * k]].forEach(([a, b], n) => (n ? c.lineTo(X + a + loin, Y + b) : c.moveTo(X + a + loin, Y + b)));
  c.fill(); c.restore();
  dans(c, X, Y, () => S.laque(c, L, T, { reflet: D.reflet, base: D.caisse, seed: 4 }));
  const [bois, bc] = S.toile(i.w, i.h, d); S.laque(bc, i.w, i.h, { reflet: D.reflet, base: D.dedans, seed: 12 }); c.drawImage(bois, i.x, i.y, i.w, i.h);
  const o = c.createLinearGradient(0, i.y, 0, i.y + i.h);
  o.addColorStop(0, 'rgba(10,8,5,.75)'); o.addColorStop(.4, 'rgba(10,8,5,.35)'); o.addColorStop(1, 'rgba(10,8,5,.6)');
  c.fillStyle = o; c.fillRect(i.x, i.y, i.w, i.h);
  const hautSol = i.y + i.h, solH = Y + 30 * k + T - 44 * k - hautSol;
  S.sol(c, p.x, hautSol, p.w, solH, S.gachBong(96, D.carreaux), { rang: 4.4 });
  c.fillStyle = 'rgb(14,10,7)'; c.fillRect(p.x + p.w - 1.5, p.y, 2, hautSol + solH - p.y);      // selon la largeur, un filet de carrelage passait entre le rideau et l'encadrement
}

/** Devant le rideau : encadrement, vitrine, fente, enseigne, Noël. */
export function dessinerDevant(d: Ctx, g: Geometrie, vues: Vues, textes: Textes) {
  const { W, H, X, Y, L, T, k, mob, porte: p } = g, h = T - 44 * k;
  if (SAISON === 'tet' && !mob) pecher(d, g);
  dans(d, X - 12 * k, Y - 16 * k, () => { S.laque(d, L + 24 * k, 30 * k, { reflet: D.reflet, base: D.caisse, seed: 8 }); S.moulure(d, 0, 0, L + 24 * k, 30 * k, { reflet: D.reflet, e: 5 * k }); });
  d.fillStyle = 'rgba(12,13,8,.45)'; d.fillRect(X, Y + 14 * k, L, 9 * k);
  S.moulure(d, p.x - 7 * k, p.y - 7 * k, p.w + 14 * k, h + 7 * k, { reflet: D.reflet, e: 7 * k });
  dans(d, X - 8 * k, Y + T - 16 * k, () => { S.laque(d, L + 16 * k, 18 * k, { reflet: D.reflet, base: D.socle, seed: 21 }); S.moulure(d, 0, 0, L + 16 * k, 18 * k, { reflet: D.reflet, e: 3 * k }); });
  if (!mob) panneaux(d, g, vues);
  const sw = (mob ? 288 : 400) * k, sh = (mob ? 60 : 74) * k;
  for (const q of [.28, .72]) S.laiton(d, X + L * q - 4, Y - 46 * k, 8 * k, 34 * k, { rayon: 1 });
  S.enseigne(d, X + (L - sw) / 2, Y - 46 * k - sh, sw, sh, textes.enseigne ?? APP_NAME, { cadre: D.enseigne, encre: D.mot });
  if (SAISON === 'noel') {
    if (H > 700 && !mob) S.guirlande(d, [[-20, 6], [W * .33, 12], [W * .66, 12], [W + 20, 6]], { par: 7, fleche: 24 });
    S.guirlande(d, [[X - 12 * k, Y + 12 * k], [X + L / 2, Y + 14 * k], [X + L + 12 * k, Y + 12 * k]], { par: mob ? 4 : 6, fleche: 9 * k, seed: 6 });
  } else tet(d, g);
}

/** Le pêcher, glissé derrière la corniche qui cache son pied : il part vers la gauche, dans le ciel. */
function pecher(d: Ctx, { X, Y, k }: Geometrie) {
  dans(d, X + 60 * k, Y + 4 * k, () => { d.rotate(Math.PI + .34); d.scale(1, -1); branche(d, 'dao', Math.min(400 * k, X), { seed: 3, fleurs: 11 }); });
}

/** Filets de laiton et lampions. Sur téléphone il n'y a pas de ciel à gauche : le pêcher retombe devant le velours, avec un seul lampion. */
function tet(d: Ctx, { X, Y, L, k, mob, porte: p }: Geometrie) {
  d.strokeStyle = D.filet!; d.lineWidth = Math.max(1, 1.6 * k); d.strokeRect(p.x - 9 * k, p.y - 9 * k, p.w + 18 * k, p.h + 50 * k);
  if (mob) {
    // peint à part, pour que la branche entière porte une seule ombre sur le velours
    const e = d.getTransform().a, w = L, h = 230 * k, [cv, c] = S.toile(w, h, e); c.translate(L - 14 * k, -4 * k); c.rotate(Math.PI - .3); c.scale(1, -1); branche(c, 'dao', 214 * k, { seed: 3, fleurs: 8 });
    d.save(); d.beginPath(); d.rect(X, Y + 14 * k, L + 40, h); d.clip(); d.shadowColor = 'rgba(30,6,3,.5)'; d.shadowBlur = 7 * k * e; d.shadowOffsetX = -5 * k * e; d.shadowOffsetY = 7 * k * e; d.drawImage(cv, X, Y + 14 * k, w, h); d.restore();
  }
  const bouts = [[X - 5 * k, 20, '#D9A033'], [X + L + 10 * k, 44, '#B3321F']] as const;
  for (const [x, l, couleur] of mob ? bouts.slice(0, 1) : bouts) dans(d, x, Y + 10 * k, () => { d.strokeStyle = '#3B1D13'; d.lineWidth = 1.2; d.beginPath(); d.moveTo(0, 0); d.lineTo(0, l * k); d.stroke(); d.translate(0, l * k); lampion(d, (mob ? 18 : 30) * k, { couleur }); });
}

function panneaux(d: Ctx, { X, Y, L, T, k, pan }: Geometrie, vues: Vues) {
  for (const px of [X, X + L - pan]) S.moulure(d, px + 14 * k, Y + 36 * k, pan - 30 * k, T - 66 * k, { reflet: D.reflet, e: 7 * k });
  // vitrine et bande d'exemple
  const ex = X + 27 * k, ey = Y + 64 * k, ew = pan - 56 * k, eh = 236 * k; S.laiton(d, ex - 5, ey - 5, ew + 10, eh + 10, { rayon: 2 });
  const l = d.createLinearGradient(0, ey, 0, ey + eh); l.addColorStop(0, '#FFF6DF'); l.addColorStop(1, '#EBCB8C'); d.fillStyle = l; d.fillRect(ex, ey, ew, eh);
  dans(d, ex + 15 * k, ey + 26 * k, () => {
    d.rotate(-.05); const sw = ew - 28 * k, sh = 180 * k; S.papier(d, sw, sh, { contour: S.bordDentele(sw, sh, { pas: 6, creux: 1.2 }) });
    const extraits: [TableauId, number, number][] = [['bg-4', 700, 420], ['bg-1', 1000, 300], ['bg-2', 700, 500], ['bg-3', 1300, 1150]];
    extraits.forEach(([id, ox, oy], n) => {
      const im = vues[id], y = (5 + n * 40) * k; d.save();
      if (im) {
        const r = im.naturalWidth / 2576;                       // coordonnées données dans l'original
        d.drawImage(im, ox * r, oy * r, 1100 * r, 800 * r, 4 * k, y, sw - 8 * k, 36 * k);
        d.globalCompositeOperation = 'saturation';
      }
      d.fillStyle = '#808080'; d.fillRect(4 * k, y, sw - 8 * k, 36 * k); d.restore();
    });
  });
  S.fente(d, X + 34 * k, Y + 356 * k, pan - 70 * k, 8 * k);
  dans(d, X + 22 * k, Y + 440 * k, () => { S.laque(d, pan - 44 * k, 56 * k, { reflet: D.reflet, base: D.bac, seed: 9 }); d.fillStyle = 'rgba(10,8,5,.6)'; d.fillRect(6 * k, 5 * k, pan - 56 * k, 20 * k); S.moulure(d, 0, 0, pan - 44 * k, 56 * k, { reflet: D.reflet, e: 4 * k }); });
  if (SAISON === 'tet') dans(d, X + L - pan + 27 * k, Y + 64 * k, () => panneauMai(d, ew, eh));
  if (SAISON === 'noel') dans(d, X + L - pan / 2, Y + 118 * k, () => { d.shadowColor = 'rgba(0,0,0,.4)'; d.shadowBlur = 6; d.shadowOffsetY = 3; S.couronne(d, 43 * k); });
}

/** L'intérieur, une fois entré : bois sombre, halo du viseur, rideau tassé sur les côtés. */
export function dessinerInterieur(c: Ctx, g: Geometrie) {
  const { W, H, cible: v, mob } = g;
  S.laque(c, W, H, { reflet: D.reflet, base: D.dedans, seed: 12 });
  const n = mob ? 3 : 6;                                        // lambris
  for (let i = 1; i < n; i++) { const x = (W * i) / n; c.fillStyle = 'rgba(12,9,5,.5)'; c.fillRect(x - 1, 0, 2, H); c.fillStyle = 'rgba(255,240,210,.06)'; c.fillRect(x + 1, 0, 1, H); }
  const cx = v.x + v.w / 2, cy = v.y + v.h / 2, o = c.createRadialGradient(cx, cy, v.h * .3, cx, cy, Math.hypot(W, H) * .56);
  o.addColorStop(0, 'rgba(18,13,8,.28)'); o.addColorStop(.55, 'rgba(18,13,8,.62)'); o.addColorStop(1, 'rgba(14,11,7,.86)');
  c.fillStyle = o; c.fillRect(0, 0, W, H);
  if (!mob) {
    const bord = Math.min(v.x - 20, W * .13);
    if (bord > 30) { c.save(); S.rideau(c, W, H, { ...D.rideau, ouvert: (1 - (2 * bord) / W) / .78, res: .5 }); c.restore(); }
  }
}
