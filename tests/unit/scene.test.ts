import { expect, it } from 'vitest';
import { spots, FORMATS, formatFor, type FormatId } from '@/lib/scene/formats';
import { canChi, daysToChristmas, TET, tetOf } from '@/lib/scene/caption';

it.each(Object.keys(FORMATS) as FormatId[])('%s: the photos fill the strip exactly', (id) => {
  const f = FORMATS[id], l = spots(id), d = l[l.length - 1];
  expect(d.x + d.w + f.margin).toBe(f.w); expect(d.y + d.h + f.bottom).toBe(f.h);
});
it('adapts the format to the number of photos', () => expect([1, 3, 4, 6, 8, 12].map(formatFor)).toEqual(['strip4', 'strip3', 'strip4', 'sheet6', 'pair4', 'pair4']));
it('counts the days until Christmas', () => {
  expect(daysToChristmas(new Date(2026, 11, 22, 23, 59))).toBe(3); expect(daysToChristmas(new Date(2026, 11, 25))).toBe(0);
  expect(daysToChristmas(new Date(2026, 11, 26))).toBeNull(); expect(daysToChristmas(new Date(2027, 0, 3))).toBeNull();
});
it('counts the days until Tết, then the first three', () => {
  expect(tetOf(new Date(2026, 11, 28))).toEqual({ year: 2027, days: 40 }); expect(tetOf(new Date(2026, 11, 28, 23, 59))).toEqual({ year: 2027, days: 40 });
  expect(tetOf(new Date(2027, 1, 5, 23, 59))).toEqual({ year: 2027, days: 1 });      // the day before, until midnight
  for (const mung of [1, 2, 3]) expect(tetOf(new Date(2027, 1, 5 + mung))).toEqual({ year: 2027, mung });
  expect(tetOf(new Date(2027, 1, 9))).toBeNull(); expect(tetOf(new Date(2027, 6, 14))).toBeNull();
  expect(tetOf(new Date(2026, 11, 8))).toEqual({ year: 2027, days: 60 }); expect(tetOf(new Date(2026, 11, 7))).toBeNull();
  expect(tetOf(new Date(2028, 0, 26))).toEqual({ year: 2028, mung: 1 }); expect(tetOf(new Date(2030, 1, 2))).toEqual({ year: 2030, mung: 1 });      // 2030: one day before China
});
it('gives the lunar name of the year', () => { expect([2024, 2026, 2027, 2028].map(canChi)).toEqual(['Giáp Thìn', 'Bính Ngọ', 'Đinh Mùi', 'Mậu Thân']); });
it('the Tết table: one date per year, in order, between 21 January and 20 February', () => {
  expect(TET.map((j) => +j.slice(0, 4))).toEqual(TET.map((_, i) => 2027 + i)); for (const j of TET) { expect(j.slice(5) >= '01-21' && j.slice(5) <= '02-20', j).toBe(true); }
});
