import { densite as pour } from '@/lib/image';
import { toile } from '@/lib/scene/disposition';
import type { Scene } from '@/lib/scene/schema';

// Où tout se pose dans l'atelier. Partagé avec ce qui le prépare d'avance : à une autre taille, les photos seraient à refaire.
export const densite = pour;
/** Le panneau, et la place qu'il laisse à la composition. `bas` : la zone réservée au geste d'accueil de l'iPhone. */
export function disposer(W: number, H: number, bas: number) {
  const large = W >= 900, haut = 264 + bas, panneau = large ? { left: W - 436, top: 16, width: 420, height: H - 32 } : { left: 0, top: H - haut, width: W, height: haut };
  return { large, panneau, place: large ? { x: 24, y: 72, w: W - 436 - 48, h: H - 72 - 84 } : { x: 10, y: 64, w: W - 20, h: H - 64 - panneau.height - 58 } };
}
/** La taille affichée d'une scène dans la place `w` × `h`. */
export function ajuster(s: Scene, w: number, h: number) { const [tw, th] = toile(s), k = Math.min(w / tw, h / th); return { tw, W: Math.round(tw * k), H: Math.round(th * k) }; }
