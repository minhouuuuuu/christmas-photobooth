import { expect, it, vi } from 'vitest';

let saved = '';
vi.stubGlobal('window', { localStorage: { getItem: () => saved, setItem: (_: string, v: string) => { saved = v; }, removeItem: () => {} } });
const { usePreferences } = await import('@/lib/preferences');
const read = async (state: unknown) => { usePreferences.setState(usePreferences.getInitialState()); saved = JSON.stringify({ state, version: 0 }); await usePreferences.persist.rehydrate(); const { lang, muted } = usePreferences.getState(); return { lang, muted }; };

it('reads the language and the sound back, and ignores the rest', async () => {
  expect(await read({ lang: 'en', muted: true })).toEqual({ lang: 'en', muted: true }); expect(await read({ lang: 'de', muted: 'x' })).toEqual({ lang: 'vi', muted: false }); expect(await read(null)).toEqual({ lang: 'vi', muted: false });
});
it('keeps the choices saved under the former names', async () => { expect(await read({ langue: 'fr', muet: true })).toEqual({ lang: 'fr', muted: true }); expect(await read({ langue: 'fr', muet: true, lang: 'en', muted: false })).toEqual({ lang: 'en', muted: false }); });
