import { useSyncExternalStore } from 'react';
let marge: number | null = null;        // la zone du bas réservée au geste d'accueil de l'iPhone, lue une fois par taille d'écran
const suivre = (f: () => void) => { const g = () => { marge = null; f(); }; addEventListener('resize', g); return () => removeEventListener('resize', g); };
/** Taille de la fenêtre, à jour. `bas` : ce qu'il faut laisser libre tout en bas. */
export function useEcran() {
  const w = useSyncExternalStore(suivre, () => innerWidth, () => 390), h = useSyncExternalStore(suivre, () => innerHeight, () => 844);
  const bas = useSyncExternalStore(suivre, () => (marge ??= parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bas')) || 0), () => 0);
  return { w, h, bas };
}
