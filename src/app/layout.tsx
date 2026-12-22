import type { Metadata, Viewport } from 'next';
import { APP_NAME, CREDIT } from '@/config';
import { Langues } from '@/lib/i18n/Langues';
import { polices } from './polices';
import { policesTexte } from './polices-texte';
import './globals.css';

export const metadata: Metadata = {
  title: APP_NAME,
  description: 'Một chiếc photobooth trong tranh Monet. Tám kiểu, một bài hát, hai dải ảnh.',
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
