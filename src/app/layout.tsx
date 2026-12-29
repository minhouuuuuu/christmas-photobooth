import type { Metadata, Viewport } from 'next';
import { CREDIT, SEASON } from '@/config';
import { Languages } from '@/lib/i18n/Languages';
import { preview } from '@/lib/previews';
import './globals.css';

export const metadata: Metadata = {
  // the project's public address, given by Vercel: without it, the share image would point to localhost
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000'),
  ...preview('site', 'vi', '/'),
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
