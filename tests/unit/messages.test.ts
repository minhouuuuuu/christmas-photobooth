import { expect, it } from 'vitest';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';
import vi from '@/messages/vi.json';

it('a les mêmes clés dans les trois langues, jamais vides', () => {
  const cles = Object.keys(vi).sort();
  for (const m of [fr, en]) expect(Object.keys(m).sort()).toEqual(cles);
  for (const m of [vi, fr, en]) for (const v of Object.values(m)) expect(v.trim()).not.toBe('');
});
