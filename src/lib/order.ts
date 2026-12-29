/** New sequence when photo `from` arrives at place `to`: within a strip the others shift along, from one strip to the other the two swap. */
export function reorder<T>(list: readonly T[], from: number, to: number, perStrip: number): T[] {
  const l = [...list]; if (from === to || !(from in l) || !(to in l)) return l;
  if (Math.floor(from / perStrip) === Math.floor(to / perStrip)) l.splice(to, 0, ...l.splice(from, 1)); else [l[from], l[to]] = [l[to], l[from]];
  return l;
}
