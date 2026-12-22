/** Nouvelle suite quand la photo `de` arrive à la place `vers` : dans la même bande les autres se poussent, d'une bande à l'autre les deux s'échangent. */
export function reordonner<T>(liste: readonly T[], de: number, vers: number, parBande: number): T[] {
  const l = [...liste]; if (de === vers || !(de in l) || !(vers in l)) return l;
  if (Math.floor(de / parBande) === Math.floor(vers / parBande)) l.splice(vers, 0, ...l.splice(de, 1)); else [l[de], l[vers]] = [l[vers], l[de]];
  return l;
}
