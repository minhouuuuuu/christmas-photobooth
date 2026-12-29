// Without any dependency: the proxy reads this file on the server, before the page.
export const LANGS = ['vi', 'fr', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (x: unknown): x is Lang => LANGS.includes(x as Lang);

/** Vietnamese in Vietnam, French in France, English everywhere else and when the country is unknown. */
export const langOfCountry = (country: string | null | undefined): Lang => (country === 'VN' ? 'vi' : country === 'FR' ? 'fr' : 'en');

/** Holds only `vi`, `fr` or `en`, never the country. Written by the proxy, read by the page. */
export const LANG_COOKIE = 'lang';
export function langOfCookies(cookies: string): Lang {
  const v = new RegExp(`(?:^|; )${LANG_COOKIE}=(\\w+)`).exec(cookies)?.[1];
  return isLang(v) ? v : 'en';
}
