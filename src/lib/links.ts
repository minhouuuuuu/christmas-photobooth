import { LANGS, type Lang } from './i18n/langs';

// What a messaging app shows of a link depends on its address alone: it never sees the fragment, where the name, the message and the key are.
// So the address says which preview to show, in the sender's language. Once open, the site follows the language of whoever reads it.
export const KINDS = ['site', 'gift', 'duo'] as const;
export type Kind = (typeof KINDS)[number];

export const pathOf = (kind: Kind, lang: Lang) => `/${lang}${kind === 'site' ? '' : `/${kind}`}`;
/** The full address to send. `fragment` starts with `#`. */
export const linkTo = (kind: Kind, lang: Lang, fragment = '') => `${location.origin}${pathOf(kind, lang)}${fragment}`;

/** The home address in the displayed language, for whoever copies the address bar. `null` on every other page: a link received stays as it is. */
export function localAddress(path: string, lang: Lang) {
  const home = path === '/' || LANGS.some((l) => path === pathOf('site', l)), to = lang === 'vi' ? '/' : pathOf('site', lang);
  return home && path !== to ? to : null;
}
