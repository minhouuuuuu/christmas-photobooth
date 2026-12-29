import type { Metadata } from 'next';
import { APP_NAME, SEASON } from '@/config';
import content from '@/content/previews.json';
import { LANGS, type Lang } from './i18n/langs';
import { pathOf, type Kind } from './links';

const LOCALE = { vi: 'vi_VN', fr: 'fr_FR', en: 'en_US' } as const;

/** Title, text and image shown when the link is sent. The images come from scripts/share-image.mjs. */
export function preview(kind: Kind, lang: Lang, path = pathOf(kind, lang)): Metadata {
  const c = kind === 'site' ? content.site[SEASON] : content[kind], n = LANGS.indexOf(lang), title = c.title?.[n] ?? APP_NAME, description = c.text[n];
  return {
    title, description,
    openGraph: { type: 'website', siteName: APP_NAME, title, description, locale: LOCALE[lang], url: path, images: [{ url: `/share/${kind === 'gift' ? `gift-${lang}` : kind}.jpg`, width: 1200, height: 630, alt: title }] },
    twitter: { card: 'summary_large_image' },
    // without the fragment, a gift or a photo for two is only the home page: no need for search engines to list it
    ...(kind === 'site' ? {} : { robots: { googleBot: { index: false } } }),
  };
}
