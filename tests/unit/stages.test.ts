import { expect, it } from 'vitest';
import { STAGES, isStage, allowed } from '@/lib/stages';

it('follows the journey in order', () => {
  for (let i = 0; i < STAGES.length - 1; i++) expect(allowed(STAGES[i], STAGES[i + 1])).toBe(true);
});
it('refuses absurd shortcuts', () => {
  expect(allowed('home', 'finish')).toBe(false);
  expect(allowed('booth', 'decorate')).toBe(false);
});
it('does not trust an unknown history state', () => {
  expect(isStage('admin')).toBe(false);
  expect(isStage(undefined)).toBe(false);
});
