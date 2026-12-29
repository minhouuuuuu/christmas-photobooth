import { expect, it } from 'vitest';
import { classify } from '@/features/capture/camera';

it.each([['NotAllowedError', 'denied'], ['NotFoundError', 'none'], ['NotReadableError', 'busy'], ['SecurityError', 'unavailable'], ['', 'unavailable']])('%s : %s', (name, expected) => {
  expect(classify(Object.assign(new Error('x'), { name }))).toBe(expected);
});
it('copes with any value', () => expect(classify(null)).toBe('unavailable'));
