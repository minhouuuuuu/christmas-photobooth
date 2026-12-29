/** Days until Christmas, by the device's calendar. 0 on 25 December, then `null` until 30 November. */
export function daysToChristmas(d: Date): number | null {
  if (d.getMonth() !== 11 || d.getDate() > 25) return null;
  return 25 - d.getDate();
}
export const shortDate = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;

/** The first day of Tết, by the Vietnamese calendar (UTC+7): it sometimes falls a day before the Chinese new year. */
export const TET = ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19', '2035-02-08', '2036-01-28'];
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'], CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
/** The lunar name of a year: 2027 gives “Đinh Mùi”. */
export const canChi = (year: number) => `${CAN[(year + 6) % 10]} ${CHI[(year + 8) % 12]}`;
/** Where we are relative to Tết. `days`: those left, within the last sixty. `mung`: 1 to 3 during the holiday. `null` the rest of the year. */
export function tetOf(d: Date): { year: number; days: number } | { year: number; mung: number } | null {
  const today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  for (const j of TET) { const e = Math.round((Date.parse(j) - today) / 864e5), year = +j.slice(0, 4); if (e > 0 && e <= 60) return { year, days: e }; if (e <= 0 && e > -3) return { year, mung: 1 - e }; }
  return null;
}
