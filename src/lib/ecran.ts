import { useSyncExternalStore } from 'react';

// La taille vient d'une boîte de 100svh, jamais de `innerHeight` : sur iPhone, celui-ci perd la hauteur du clavier, et Safari ne prévient pas quand le clavier se referme.
type Taille = { w: number; h: number; /** Ce qu'il faut laisser libre tout en bas : le geste d'accueil de l'iPhone. */ bas: number };
const SERVEUR: Taille = { w: 390, h: 844, bas: 0 }, abonnes = new Set<() => void>();
let taille: Taille | null = null, temoin: HTMLElement | null = null;
function mesurer(): Taille {
  if (!temoin) {
    temoin = document.createElement('div'); temoin.ariaHidden = 'true'; temoin.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100svh;visibility:hidden;pointer-events:none;z-index:-1'; document.body.append(temoin);
    new ResizeObserver(() => { const a = taille!, n = lire(); if (n.w === a.w && n.h === a.h && n.bas === a.bas) return; taille = n; for (const f of abonnes) f(); }).observe(temoin);
    // le clavier parti, Safari laisse parfois la page décalée vers le haut
    document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement?.matches('input, textarea')) scrollTo(0, 0); }, 60));
  }
  return (taille ??= lire());
}
const lire = (): Taille => ({ w: temoin!.clientWidth, h: temoin!.clientHeight, bas: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bas')) || 0 });
const suivre = (f: () => void) => { abonnes.add(f); return () => { abonnes.delete(f); }; };
/** La taille de l'écran, clavier fermé, à jour. */
export const useEcran = () => useSyncExternalStore(suivre, mesurer, () => SERVEUR);
