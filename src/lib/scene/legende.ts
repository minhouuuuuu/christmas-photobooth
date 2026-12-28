/** Jours jusqu'à Noël, au calendrier de l'appareil. 0 le 25 décembre, `null` ensuite jusqu'au 30 novembre. */
export function joursAvantNoel(d: Date): number | null {
  if (d.getMonth() !== 11 || d.getDate() > 25) return null;
  return 25 - d.getDate();
}
export const dateCourte = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;

/** Le premier jour du Tết, au calendrier vietnamien (UTC+7) : il tombe parfois un jour avant le nouvel an chinois. */
export const TET = ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19', '2035-02-08', '2036-01-28'];
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'], CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
/** Le nom lunaire d'une année : 2027 donne « Đinh Mùi ». */
export const canChi = (an: number) => `${CAN[(an + 6) % 10]} ${CHI[(an + 8) % 12]}`;
/** Où l'on est par rapport au Tết. `jours` : ceux qui restent, dans les soixante derniers. `mung` : 1 à 3 pendant la fête. `null` le reste de l'année. */
export function tetDe(d: Date): { an: number; jours: number } | { an: number; mung: number } | null {
  const ici = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  for (const j of TET) { const e = Math.round((Date.parse(j) - ici) / 864e5), an = +j.slice(0, 4); if (e > 0 && e <= 60) return { an, jours: e }; if (e <= 0 && e > -3) return { an, mung: 1 - e }; }
  return null;
}
