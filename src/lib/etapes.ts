import { create } from 'zustand';

export const ETAPES = ['home', 'booth', 'review', 'print', 'decorate', 'finish'] as const;
export type Etape = (typeof ETAPES)[number];

/** Passages permis. `home → review` sert à l'import de photos. */
const SUITES: Record<Etape, readonly Etape[]> = {
  home: ['booth', 'review'],
  booth: ['review', 'home'],
  review: ['print', 'booth', 'home'],
  print: ['decorate', 'review', 'booth', 'home'],
  decorate: ['finish', 'review'],
  finish: ['decorate', 'home', 'booth'],
};
export const permis = (de: Etape, vers: Etape) => SUITES[de].includes(vers);
export const estEtape = (x: unknown): x is Etape => ETAPES.includes(x as Etape);

type Machine = { etape: Etape; poser: (e: Etape) => void };
export const useMachine = create<Machine>((set) => ({ etape: 'home', poser: (etape) => set({ etape }) }));

/**
 * Avance d'une étape sans changer d'URL. `remplacer` évite de laisser dans l'historique
 * une scène où le bouton retour n'a pas de sens (l'impression).
 */
export function aller(vers: Etape, { remplacer = false } = {}) {
  const { etape, poser } = useMachine.getState();
  if (etape === vers) return false;
  if (!permis(etape, vers)) return false;
  const etat = { ...history.state, etape: vers };
  if (remplacer) history.replaceState(etat, '');
  else history.pushState(etat, '');
  poser(vers);
  return true;
}

/** À brancher une fois : le bouton retour du téléphone recule d'une étape. */
export function brancherHistorique() {
  // Après un rechargement, les photos ne sont plus en mémoire : on repart de l'accueil.
  history.replaceState({ ...history.state, etape: 'home' }, '');
  const retour = (e: PopStateEvent) => {
    const x: unknown = e.state?.etape;
    useMachine.getState().poser(estEtape(x) ? x : 'home');
  };
  addEventListener('popstate', retour);
  return () => removeEventListener('popstate', retour);
}
