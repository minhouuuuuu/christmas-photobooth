import { expect, it } from 'vitest';
import { emplacements, FORMATS, formatPour, type FormatId } from '@/lib/scene/formats';
import { joursAvantNoel } from '@/lib/scene/legende';

it.each(Object.keys(FORMATS) as FormatId[])('%s : les photos remplissent exactement la bande', (id) => {
  const f = FORMATS[id], l = emplacements(id), d = l[l.length - 1];
  expect(d.x + d.w + f.marge).toBe(f.w); expect(d.y + d.h + f.bas).toBe(f.h);
});
it('adapte le format au nombre de photos', () => expect([1, 3, 4, 6, 8, 12].map(formatPour)).toEqual(['strip4', 'strip3', 'strip4', 'sheet6', 'pair4', 'pair4']));
it('compte les jours avant Noël', () => {
  expect(joursAvantNoel(new Date(2026, 11, 22, 23, 59))).toBe(3); expect(joursAvantNoel(new Date(2026, 11, 25))).toBe(0);
  expect(joursAvantNoel(new Date(2026, 11, 26))).toBeNull(); expect(joursAvantNoel(new Date(2027, 0, 3))).toBeNull();
});
