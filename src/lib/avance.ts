// Ce qui coûte cher la première fois se prépare pendant que rien ne bouge : l'écran suivant n'a plus qu'à le montrer.
let tenu = false, dernier = 0, branche = false;
/** Une animation menée par le code est en cours (la machine imprime) : les travaux d'avance attendent. */
export const animation = { enCours: false };

function brancher() {
  if (branche) return; branche = true; const o = { capture: true, passive: true }, fin = () => { tenu = false; dernier = performance.now(); };
  addEventListener('pointerdown', () => { tenu = true; dernier = performance.now(); }, o); addEventListener('keydown', () => { dernier = performance.now(); }, o); addEventListener('wheel', () => { dernier = performance.now(); }, o);
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, fin, o);
}
/** Ni passage d'écran, ni doigt posé, ni appui tout juste relâché. */
const calme = () => !tenu && !animation.enCours && performance.now() - dernier > 450 && !document.hidden && !document.documentElement.dataset.sens;

/** Fait une liste de petits travaux, un par un, en laissant respirer la page entre deux. Une erreur n'arrête rien : le travail sera refait à son heure. Rend de quoi tout arrêter. */
export function enAvance(travaux: Iterable<() => unknown>, delai = 0): () => void {
  brancher(); const l = travaux[Symbol.iterator](); let vivant = true, id = 0;
  const tour = async () => {
    if (!vivant) return; if (!calme()) { id = window.setTimeout(tour, 120); return; }
    const t = performance.now(); let x; try { x = l.next(); if (x.done) return; await x.value(); } catch { if (!x) return; }
    const duree = performance.now() - t; if (vivant) id = window.setTimeout(tour, duree < 6 ? 4 : Math.min(160, duree * 1.3));
  };
  id = window.setTimeout(tour, delai); return () => { vivant = false; clearTimeout(id); };
}

/** Attend la fin d'un passage d'écran. */
export const auRepos = async () => { while (document.documentElement.dataset.sens) await new Promise((ok) => setTimeout(ok, 40)); };
/** Un travail découpé, à glisser dans une liste de travaux. */
export function* parPas(g: Generator<void, unknown>): Generator<() => unknown> { for (let fini = false; !fini;) yield () => { fini = !!g.next().done; }; }
/** L'image suivante, une fois celle-ci à l'écran. */
export const respirer = () => new Promise<void>((ok) => { if (document.hidden) setTimeout(ok); else requestAnimationFrame(() => setTimeout(ok)); });
/** Déroule un travail découpé, un pas par image. `null` s'il n'est plus utile. */
export async function derouler<T>(pas: Generator<void, T>, utile: () => boolean): Promise<T | null> {
  for (;;) { const x = pas.next(); if (x.done) return x.value; await respirer(); if (!utile()) return null; }
}
