import { flushSync } from 'react-dom';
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

// ---------- le passage d'une étape à l'autre ----------
type Sens = 'avant' | 'arriere';
let attendue: Etape | null = null, dernier = 0;        // l'étape promise, le temps que le navigateur photographie l'écran qu'on quitte
let depart: Promise<void> | null = null;               // le mouvement n'est pas encore confié au navigateur

/** Le point vers lequel la caméra avance : l'élément `data-foyer` de la scène. */
function viser() {
  const b = document.querySelector('[data-foyer]')?.getBoundingClientRect();
  document.documentElement.style.setProperty('--foyer', b ? `${b.x + b.width / 2}px ${b.y + b.height / 2}px` : '50% 45%');
}
/**
 * On avance dans la scène qu'on quitte, ou on en ressort : le mouvement est dans globals.css. `avec` s'exécute juste avant le changement,
 * une fois l'écran photographié : ce qu'il efface ne disparaît donc pas sous les yeux.
 */
function passer(vers: Etape, sens: Sens, avec?: () => void, direct = false) {
  const { etape, poser } = useMachine.getState(), n = ++dernier, racine = document.documentElement;
  const changer = () => { avec?.(); if (n !== dernier) return; attendue = null; poser(vers); };
  // entre l'accueil et la cabine, c'est la cabine qui fait le zoom
  const cabine = (vers === 'home' || vers === 'booth') && (etape === 'home' || etape === 'booth');
  if (direct || cabine || document.hidden || !('startViewTransition' in document)) { delete racine.dataset.sens; changer(); return; }
  attendue = vers; racine.dataset.sens = sens; viser();
  const v = document.startViewTransition(() => { flushSync(changer); if (sens === 'arriere') viser(); });
  // `ready` échoue si le passage est sauté (onglet masqué, autre passage) : l'étape change quand même
  const p = (depart = v.ready.catch(() => {}).then(() => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => { if (depart === p) depart = null; ok(); })))));
  const finir = () => { if (n === dernier) delete racine.dataset.sens; }; v.finished.then(finir, finir);
}

/** Un dessin lourd, à la prochaine image. Pendant un passage, il attend que le mouvement soit parti : après, le navigateur le joue sans nous. Rend de quoi l'annuler. */
export function quandParti(f: () => void) {
  let vivant = true, id = 0; const lancer = () => { if (vivant) id = requestAnimationFrame(f); };
  if (depart) void depart.then(lancer); else lancer();
  return () => { vivant = false; cancelAnimationFrame(id); };
}

/**
 * Avance d'une étape sans changer d'URL. `remplacer` évite de laisser dans l'historique
 * une scène où le bouton retour n'a pas de sens (l'impression).
 */
export function aller(vers: Etape, { remplacer = false, avec }: { remplacer?: boolean; avec?: () => void } = {}) {
  const etape = attendue ?? useMachine.getState().etape;
  if (etape === vers) return false;
  if (!permis(etape, vers)) return false;
  const etat = { ...history.state, etape: vers };
  if (remplacer) history.replaceState(etat, '');
  else history.pushState(etat, '');
  passer(vers, 'avant', avec);
  return true;
}

/** À brancher une fois : le bouton retour du téléphone recule d'une étape. */
export function brancherHistorique() {
  // Après un rechargement, les photos ne sont plus en mémoire : on repart de l'accueil.
  history.replaceState({ ...history.state, etape: 'home' }, '');
  const retour = (e: PopStateEvent) => {
    const x: unknown = e.state?.etape, vers = estEtape(x) ? x : 'home', de = attendue ?? useMachine.getState().etape;
    passer(vers, ETAPES.indexOf(vers) > ETAPES.indexOf(de) ? 'avant' : 'arriere', undefined, e.hasUAVisualTransition);      // Safari anime déjà le geste de retour
  };
  addEventListener('popstate', retour);
  return () => removeEventListener('popstate', retour);
}
