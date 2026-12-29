import type { Metadata, Viewport } from 'next';
import { APP_NAME, CREDIT, SEASON } from '@/config';
import { Languages } from '@/lib/i18n/Languages';
import './globals.css';

const DESCRIPTION = { tet: 'Chụp ảnh Tết giữa vườn hoa trong tranh Pissarro.', christmas: 'Một chiếc photobooth trong tranh Monet.' }[SEASON];
export const metadata: Metadata = {
  // the project's public address, given by Vercel: without it, the share image would point to localhost
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000'),
  title: APP_NAME,
  description: DESCRIPTION,
  openGraph: { type: 'website', siteName: APP_NAME, title: APP_NAME, description: DESCRIPTION, locale: 'vi_VN' },
  twitter: { card: 'summary_large_image' },
  authors: [{ name: CREDIT.name, url: CREDIT.url }],
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#26281D' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" data-season={SEASON}>
      <body>
        <Languages>{children}</Languages>
      </body>
    </html>
  );
}
