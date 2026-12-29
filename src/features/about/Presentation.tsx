'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Settings } from '@/components/Settings';
import { Painting } from '@/components/Painting';
import { APP_NAME, SEASON } from '@/config';
import { Author } from './Author';
import { Feedback } from './Feedback';
import { Questions } from './Questions';

/** The same material as the sheet, at an address that can be shared. */
export function Presentation() {
  const t = useTranslations();
  return (
    <main className="presentation">
      <div className="presentation-painting"><Painting id={SEASON === 'tet' ? 'bg-13' : 'bg-5'} /><p className="page-sign">{APP_NAME}</p><div className="absolute right-3 top-3"><Settings /></div></div>
      <div className="presentation-body">
        <section aria-labelledby="t-author"><h1 id="t-author">{t('maker')}</h1><Author /></section>
        <section aria-labelledby="t-help"><h2 id="t-help">{t('help')}</h2><Questions /></section>
        <section aria-labelledby="t-feedback"><h2 id="t-feedback">{t('feedback')}</h2><Feedback /></section>
        <p className="flex flex-wrap items-center gap-2"><Link href="/" className="btn btn-primary">{t('enter')}</Link><Link href="/credits" className="btn btn-quiet">{t('credits')}</Link></p>
      </div>
    </main>
  );
}
