// L'habillage du Tết pour la cabine : teintes de la laque, lampions de Hội An, panneau peint.
import { SAISON } from '@/config';
import { branche } from './fleurs';
import { alpha, laiton, mix, papier, rng, type Ctx } from './skins';

/** Les teintes de la cabine et de la machine à imprimer. À Noël, exactement celles d'avant. */
export const TEINTES = {
  tet: {
    caisse: '#50241A', socle: '#3A1A12', dedans: '#4A281B', bac: '#7A4427', enseigne: '#3A1811', mot: '#6E1A12', reflet: '#FFB27A', filet: '#C9A15A' as string | null,
    rideau: { couleur: '#B3321F', ombre: [44, 9, 5], feu: [255, 160, 118] }, carreaux: { a: '#EADFC4', b: '#C98A2E', c: '#A3281E', d: '#4A241A' },
  },
  noel: {
    caisse: '#3F4A34', socle: '#2C3425', dedans: '#4A3A2A', bac: '#6B4A32', enseigne: undefined, mot: undefined, reflet: '#FFFFFF', filet: null as string | null,
    rideau: {}, carreaux: {},
  },
}[SAISON];

/** Un lampion de soie, attaché en 0,0 et pendu vers le bas. `R` : demi-largeur du bulbe. `feu` : 0 éteint, 1 allumé. Hauteur totale : 3,3 R. */
export function lampion(c: Ctx, R: number, { couleur = '#B3321F', feu = 1 }: { couleur?: string; feu?: number } = {}) {
  const sombre = mix(couleur, '#2A0D08', .62), clair = mix(couleur, '#FFC978', .3 + .35 * feu), bois = '#3B1D13', or = '#D9A94F';
  // un côté du bulbe, resserré de -1 à 1 : les côtes de bambou sont le même profil vu de trois quarts
  const cote = (f: number, retour = false) => {
    if (retour) { c.lineTo(.24 * R * f, 2.2 * R); c.bezierCurveTo(.44 * R * f, 2.04 * R, 1.02 * R * f, 1.78 * R, R * f, 1.2 * R); c.bezierCurveTo(.98 * R * f, .66 * R, .36 * R * f, .68 * R, .26 * R * f, .42 * R); }
    else { c.lineTo(.26 * R * f, .42 * R); c.bezierCurveTo(.36 * R * f, .68 * R, .98 * R * f, .66 * R, R * f, 1.2 * R); c.bezierCurveTo(1.02 * R * f, 1.78 * R, .44 * R * f, 2.04 * R, .24 * R * f, 2.2 * R); }
  };
  c.save(); c.lineCap = c.lineJoin = 'round';
  if (feu > 0) { const h = c.createRadialGradient(0, 1.25 * R, .5 * R, 0, 1.25 * R, 2 * R); h.addColorStop(0, `rgba(255,190,104,${.42 * feu})`); h.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = h; c.fillRect(-2 * R, -.75 * R, 4 * R, 4 * R); }
  c.strokeStyle = bois; c.lineWidth = Math.max(.8, R * .05); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, .34 * R); c.stroke();
  // franges, derrière le culot
  const r = rng(5); for (let i = 0; i < 13; i++) { const u = i / 6 - 1, l = (.62 - .1 * u * u + r() * .05) * R; c.strokeStyle = mix(couleur, i % 3 ? '#3A0F08' : or, i % 3 ? .3 : .55); c.lineWidth = R * .045; c.beginPath(); c.moveTo(u * .17 * R, 2.3 * R); c.quadraticCurveTo(u * .2 * R, 2.3 * R + l * .5, u * .25 * R, 2.3 * R + l); c.stroke(); }
  // la soie, un fuseau à la fois : la bougie est au centre, les fuseaux du bord fuient dans l'ombre
  const bords = [-1, -.9, -.64, -.23, .23, .64, .9, 1];
  for (let i = 0; i < 7; i++) {
    const a = bords[i], b = bords[i + 1], m = Math.abs(a + b) / 2, g = c.createLinearGradient(0, .42 * R, 0, 2.2 * R), t = m * (a + b > 0 ? .55 : .8), ton = (p: number) => mix(mix(clair, couleur, p), sombre, t * .8);
    g.addColorStop(0, mix(ton(1), sombre, .55)); g.addColorStop(.28, ton(.75)); g.addColorStop(.52, ton(.15)); g.addColorStop(.75, ton(.7)); g.addColorStop(1, mix(ton(1), sombre, .6));
    c.fillStyle = g; c.beginPath(); c.moveTo(.26 * R * a, .42 * R); cote(a); cote(b, true); c.closePath(); c.fill(); c.strokeStyle = g; c.lineWidth = .4; c.stroke();
  }
  c.strokeStyle = alpha(mix(couleur, '#1E0804', .7), .62); c.lineWidth = Math.max(.5, R * .028); for (const f of bords) { c.beginPath(); c.moveTo(.26 * R * f, .42 * R); cote(f); c.stroke(); }
  // chapeau et culot de bois tourné, filetés d'or
  for (const [y, l, h] of [[.32, .33, .13], [2.17, .3, .13]]) {
    const g = c.createLinearGradient(-l * R, 0, l * R, 0); g.addColorStop(0, '#2A130C'); g.addColorStop(.68, '#7A4527'); g.addColorStop(1, bois);
    c.fillStyle = g; c.beginPath(); c.roundRect(-l * R, y * R, 2 * l * R, h * R, R * .04); c.fill(); c.fillStyle = or; c.fillRect(-l * R, (y + h * .4) * R, 2 * l * R, R * .03);
  }
  c.restore();
}

/** Le panneau de droite : un rameau de mai du Sud sur papier điều, face à la branche de đào du Nord. */
export function panneauMai(c: Ctx, w: number, h: number) {
  laiton(c, -5, -5, w + 10, h + 10, { rayon: 2 });
  papier(c, w, h, { teinte: '#9C2A1C', seed: 6, age: .1 });
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  const o = c.createLinearGradient(w, 0, 0, h); o.addColorStop(0, 'rgba(255,170,110,.16)'); o.addColorStop(1, 'rgba(50,8,4,.34)'); c.fillStyle = o; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(226,180,96,.6)'; c.lineWidth = Math.max(.6, w * .012); c.strokeRect(w * .07, w * .07, w * .86, h - w * .14);
  c.translate(w * .4, h * 1.01); c.rotate(-Math.PI / 2 + .06); branche(c, 'mai', h * .84, { seed: 9, fleurs: 5, ampleur: .5, taille: .85 });
  c.restore();
}
