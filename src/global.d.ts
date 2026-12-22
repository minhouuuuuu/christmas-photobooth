import type vi from './messages/vi.json';

declare module 'next-intl' {
  interface AppConfig { Messages: typeof vi; Locale: 'vi' | 'fr' | 'en' }
}
