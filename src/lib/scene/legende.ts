/** Jours jusqu'à Noël, au calendrier de l'appareil. 0 le 25 décembre, `null` ensuite jusqu'au 30 novembre. */
export function joursAvantNoel(d: Date): number | null {
  if (d.getMonth() !== 11 || d.getDate() > 25) return null;
  return 25 - d.getDate();
}
export const dateCourte = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
