import { expect, it } from 'vitest';
import { putAway } from '@/lib/references';
import { reorder } from '@/lib/order';

const eight = [...'abcdefgh'];
it('within a strip, the other photos shift along', () => { expect(reorder(eight, 0, 2, 4).join('')).toBe('bcadefgh'); expect(reorder(eight, 7, 4, 4).join('')).toBe('abcdhefg'); });
it('from one strip to the other, the two photos swap', () => { expect(reorder(eight, 1, 6, 4).join('')).toBe('agcdefbh'); });
it('no photo gets lost, and an unknown place changes nothing', () => {
  for (let from = 0; from < 8; from++) for (let to = 0; to < 8; to++) { const l = reorder(eight, from, to, 4); expect([...l].sort()).toEqual(eight); expect(l[to]).toBe(eight[from]); }
  expect(reorder(eight, 2, 9, 4)).toEqual(eight); expect(eight.join('')).toBe('abcdefgh');
});
it('references fill the empty places, in order', () => {
  expect(putAway<string>([], ['a', 'b'], 4, null)).toEqual(['a', 'b', null, null]);
  expect(putAway(['a', null, 'c', null], ['x', 'y'], 4, null)).toEqual(['a', 'x', 'c', 'y']);
  expect(putAway(['a', null, 'c', null], ['x', 'y'], 4, 2)).toEqual(['a', null, 'x', 'y']);      // the rest goes into the following places first
  expect(putAway(['a', 'b', 'c'], ['x', 'y'], 3, null)).toEqual(['a', 'b', 'c']);
});
it('changing format does not lose the references already chosen', () => { expect(putAway(['a', 'b', 'c', 'd', 'e'], ['x'], 4, 0)).toEqual(['x', 'b', 'c', 'd', 'e']); });
