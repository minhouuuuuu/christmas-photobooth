'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Reglages } from '@/components/Reglages';
import { Tableau } from '@/components/Tableau';
import { APP_NAME, SAISON } from '@/config';
import { Auteur } from './Auteur';
import { Avis } from './Avis';
import { Questions } from './Questions';

/** La même matière que la feuille, à une adresse qu'on peut partager. */
export function Presentation() {
  const t = useTranslations();
  return (
    <main className="presentation">
      <div className="presentation-tableau"><Tableau id={SAISON === 'tet' ? 'bg-13' : 'bg-5'} /><p className="enseigne-page">{APP_NAME}</p><div className="absolute right-3 top-3"><Reglages /></div></div>
      <div className="presentation-corps">
        <section aria-labelledby="t-auteur"><h1 id="t-auteur">{t('maker')}</h1><Auteur /></section>
        <section aria-labelledby="t-aide"><h2 id="t-aide">{t('help')}</h2><Questions /></section>
        <section aria-labelledby="t-avis"><h2 id="t-avis">{t('feedback')}</h2><Avis /></section>
        <p className="flex flex-wrap items-center gap-2"><Link href="/" className="bouton bouton-principal">{t('enter')}</Link><Link href="/credits" className="bouton bouton-discret">{t('credits')}</Link></p>
      </div>
    </main>
  );
}
