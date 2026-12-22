import type { Metadata, Viewport } from 'next';
import { APP_NAME, CREDIT } from '@/config';
import { Langues } from '@/lib/i18n/Langues';
import { polices } from './polices';
import { policesTexte } from './polices-texte';
import './globals.css';

const DESCRIPTION = 'Một chiếc photobooth trong tranh Monet.';
export const metadata: Metadata = {
  // l'adresse publique du projet, fournie par Vercel : sans elle, l'image de partage pointerait vers localhost
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000'),
  title: APP_NAME,
  description: DESCRIPTION,
  openGraph: { type: 'website', siteName: APP_NAME, title: APP_NAME, description: DESCRIPTION, locale: 'vi_VN' },
  twitter: { card: 'summary_large_image' },
  authors: [{ name: CREDIT.nom, url: CREDIT.url }],
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#26281D' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${polices} ${policesTexte}`}>
      <body>
        <Langues>{children}</Langues>
      </body>
    </html>
  );
}
