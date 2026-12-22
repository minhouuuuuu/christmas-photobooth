import { expect, it } from 'vitest';
import { ranger } from '@/lib/modeles';
import { reordonner } from '@/lib/ordre';

const huit = [...'abcdefgh'];
it('dans la même bande, les autres photos se poussent', () => { expect(reordonner(huit, 0, 2, 4).join('')).toBe('bcadefgh'); expect(reordonner(huit, 7, 4, 4).join('')).toBe('abcdhefg'); });
it('d’une bande à l’autre, les deux photos s’échangent', () => { expect(reordonner(huit, 1, 6, 4).join('')).toBe('agcdefbh'); });
it('aucune photo ne se perd, et une place inconnue ne change rien', () => {
  for (let de = 0; de < 8; de++) for (let vers = 0; vers < 8; vers++) { const l = reordonner(huit, de, vers, 4); expect([...l].sort()).toEqual(huit); expect(l[vers]).toBe(huit[de]); }
  expect(reordonner(huit, 2, 9, 4)).toEqual(huit); expect(huit.join('')).toBe('abcdefgh');
});
it('les modèles remplissent les places vides, dans l’ordre', () => {
  expect(ranger<string>([], ['a', 'b'], 4, null)).toEqual(['a', 'b', null, null]);
  expect(ranger(['a', null, 'c', null], ['x', 'y'], 4, null)).toEqual(['a', 'x', 'c', 'y']);
  expect(ranger(['a', null, 'c', null], ['x', 'y'], 4, 2)).toEqual(['a', null, 'x', 'y']);      // la suite va d'abord dans les places d'après
  expect(ranger(['a', 'b', 'c'], ['x', 'y'], 3, null)).toEqual(['a', 'b', 'c']);
});
it('changer de format ne perd pas les modèles déjà choisis', () => { expect(ranger(['a', 'b', 'c', 'd', 'e'], ['x'], 4, 0)).toEqual(['x', 'b', 'c', 'd', 'e']); });
