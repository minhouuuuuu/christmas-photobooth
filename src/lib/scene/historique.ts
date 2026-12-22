export type Historique<T> = { present: T; passe: T[]; futur: T[] };
export const debuter = <T>(present: T): Historique<T> => ({ present, passe: [], futur: [] });
export const pousser = <T>(h: Historique<T>, x: T): Historique<T> => (x === h.present ? h : { present: x, passe: [...h.passe, h.present], futur: [] });
export const annuler = <T>(h: Historique<T>): Historique<T> => (h.passe.length ? { present: h.passe[h.passe.length - 1], passe: h.passe.slice(0, -1), futur: [h.present, ...h.futur] } : h);
export const retablir = <T>(h: Historique<T>): Historique<T> => (h.futur.length ? { present: h.futur[0], passe: [...h.passe, h.present], futur: h.futur.slice(1) } : h);
