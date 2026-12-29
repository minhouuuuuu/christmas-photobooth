import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LANGS, langOfCookies, langOfCountry } from '@/lib/i18n/langs';
import { KINDS, localAddress, pathOf } from '@/lib/links';
import { preview } from '@/lib/previews';

describe('the language of the country', () => {
  it('Vietnam, France, and English for the rest', () => { expect(['VN', 'FR', 'US', 'BE', 'JP', '', null, undefined].map(langOfCountry)).toEqual(['vi', 'fr', 'en', 'en', 'en', 'en', 'en', 'en']); });
  it('is read back from the cookies', () => { expect(['lang=vi', 'a=1; lang=fr; b=2', 'xlang=vi', 'lang=de', ''].map(langOfCookies)).toEqual(['vi', 'fr', 'en', 'en', 'en']); });
});
describe('the address says which preview to show', () => {
  it('one per kind and per language', () => { expect(LANGS.flatMap((l) => KINDS.map((k) => pathOf(k, l)))).toEqual(['/vi', '/vi/gift', '/vi/duo', '/fr', '/fr/gift', '/fr/duo', '/en', '/en/gift', '/en/duo']); });
  it('the home address follows the language, a received link does not move', () => {
    expect([localAddress('/', 'vi'), localAddress('/', 'fr'), localAddress('/en', 'fr'), localAddress('/fr', 'vi'), localAddress('/fr', 'fr')]).toEqual([null, '/fr', '/fr', '/', null]);
    for (const p of ['/fr/gift', '/vi/duo', '/credits', '/gioi-thieu']) expect(localAddress(p, 'en')).toBeNull();
  });
  it('every preview has its image, its title and its text, all different from one language to the next', () => {
    for (const k of KINDS) {
      const all = LANGS.map((l) => preview(k, l)); expect(new Set(all.map((p) => p.description)).size).toBe(3); if (k !== 'site') expect(new Set(all.map((p) => p.title)).size).toBe(3);
      for (const p of all) { const [i] = p.openGraph!.images as { url: string }[]; expect(p.title).toBeTruthy(); expect(existsSync(`public${i.url}`), i.url).toBe(true); }
    }
  });
});
