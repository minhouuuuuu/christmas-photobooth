export type History<T> = { present: T; past: T[]; future: T[] };
export const begin = <T>(present: T): History<T> => ({ present, past: [], future: [] });
export const push = <T>(h: History<T>, x: T): History<T> => (x === h.present ? h : { present: x, past: [...h.past, h.present], future: [] });
export const undo = <T>(h: History<T>): History<T> => (h.past.length ? { present: h.past[h.past.length - 1], past: h.past.slice(0, -1), future: [h.present, ...h.future] } : h);
export const redoLast = <T>(h: History<T>): History<T> => (h.future.length ? { present: h.future[0], past: [...h.past, h.present], future: h.future.slice(1) } : h);
