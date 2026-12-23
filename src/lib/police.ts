import type { Ctx } from './skins/skins';

let pile = '';
/** La seule police du site, écrite dans tokens.css. `espace` : interlettrage, en part de la taille. */
export function ecriture(c: Ctx, taille: number, graisse = 500, espace = 0) {
  pile ||= getComputedStyle(document.documentElement).getPropertyValue('--police').trim();
  c.font = `${graisse} ${taille}px ${pile || 'system-ui, sans-serif'}`; c.letterSpacing = `${taille * espace}px`;      // un vieux Safari ignore l'interlettrage, sans erreur
}
/** La même, réduite jusqu'à ce que le texte tienne dans la largeur. */
export function ajuster(c: Ctx, texte: string, large: number, taille: number, graisse = 500, espace = 0, mini = 10) {
  for (let t = taille; ; t--) { ecriture(c, t, graisse, espace); if (t <= mini || c.measureText(texte).width <= large) return; }
}
