import { useSyncExternalStore } from 'react';
const suivre = (f: () => void) => { addEventListener('resize', f); return () => removeEventListener('resize', f); };
/** Taille de la fenêtre, à jour. */
export function useEcran() {
  const w = useSyncExternalStore(suivre, () => innerWidth, () => 390), h = useSyncExternalStore(suivre, () => innerHeight, () => 844);
  return { w, h };
}
