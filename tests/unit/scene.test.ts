import { expect, it } from 'vitest';
import { emplacements, FORMATS, formatPour, type FormatId } from '@/lib/scene/formats';
import { canChi, joursAvantNoel, TET, tetDe } from '@/lib/scene/legende';

it.each(Object.keys(FORMATS) as FormatId[])('%s : les photos remplissent exactement la bande', (id) => {
  const f = FORMATS[id], l = emplacements(id), d = l[l.length - 1];
  expect(d.x + d.w + f.marge).toBe(f.w); expect(d.y + d.h + f.bas).toBe(f.h);
});
it('adapte le format au nombre de photos', () => expect([1, 3, 4, 6, 8, 12].map(formatPour)).toEqual(['strip4', 'strip3', 'strip4', 'sheet6', 'pair4', 'pair4']));
it('compte les jours avant Noël', () => {
  expect(joursAvantNoel(new Date(2026, 11, 22, 23, 59))).toBe(3); expect(joursAvantNoel(new Date(2026, 11, 25))).toBe(0);
  expect(joursAvantNoel(new Date(2026, 11, 26))).toBeNull(); expect(joursAvantNoel(new Date(2027, 0, 3))).toBeNull();
});
it('compte les jours avant le Tết, puis les trois premiers', () => {
  expect(tetDe(new Date(2026, 11, 28))).toEqual({ an: 2027, jours: 40 }); expect(tetDe(new Date(2026, 11, 28, 23, 59))).toEqual({ an: 2027, jours: 40 });
  expect(tetDe(new Date(2027, 1, 5, 23, 59))).toEqual({ an: 2027, jours: 1 });      // la veille, jusqu'à minuit
  for (const mung of [1, 2, 3]) expect(tetDe(new Date(2027, 1, 5 + mung))).toEqual({ an: 2027, mung });
  expect(tetDe(new Date(2027, 1, 9))).toBeNull(); expect(tetDe(new Date(2027, 6, 14))).toBeNull();
  expect(tetDe(new Date(2026, 11, 8))).toEqual({ an: 2027, jours: 60 }); expect(tetDe(new Date(2026, 11, 7))).toBeNull();
  expect(tetDe(new Date(2028, 0, 26))).toEqual({ an: 2028, mung: 1 }); expect(tetDe(new Date(2030, 1, 2))).toEqual({ an: 2030, mung: 1 });      // 2030 : un jour avant la Chine
});
it('donne le nom lunaire de l’année', () => { expect([2024, 2026, 2027, 2028].map(canChi)).toEqual(['Giáp Thìn', 'Bính Ngọ', 'Đinh Mùi', 'Mậu Thân']); });
it('la table du Tết : une date par an, dans l’ordre, entre le 21 janvier et le 20 février', () => {
  expect(TET.map((j) => +j.slice(0, 4))).toEqual(TET.map((_, i) => 2027 + i)); for (const j of TET) { expect(j.slice(5) >= '01-21' && j.slice(5) <= '02-20', j).toBe(true); }
});
