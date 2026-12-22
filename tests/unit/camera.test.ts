import { expect, it } from 'vitest';
import { classer } from '@/features/capture/camera';

it.each([['NotAllowedError', 'refus'], ['NotFoundError', 'aucune'], ['NotReadableError', 'occupee'], ['SecurityError', 'indisponible'], ['', 'indisponible']])('%s : %s', (name, attendu) => {
  expect(classer(Object.assign(new Error('x'), { name }))).toBe(attendu);
});
it('supporte une valeur quelconque', () => expect(classer(null)).toBe('indisponible'));
