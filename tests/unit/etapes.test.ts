import { expect, it } from 'vitest';
import { ETAPES, estEtape, permis } from '@/lib/etapes';

it('suit le parcours dans l’ordre', () => {
  for (let i = 0; i < ETAPES.length - 1; i++) expect(permis(ETAPES[i], ETAPES[i + 1])).toBe(true);
});
it('refuse les raccourcis absurdes', () => {
  expect(permis('home', 'finish')).toBe(false);
  expect(permis('booth', 'decorate')).toBe(false);
});
it('ne croit pas un état d’historique inconnu', () => {
  expect(estEtape('admin')).toBe(false);
  expect(estEtape(undefined)).toBe(false);
});
