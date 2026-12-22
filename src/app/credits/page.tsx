'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Credit } from '@/components/Credit';
import { ORDRE, TABLEAUX } from '@/lib/paintings';

export default function Credits() {
  const t = useTranslations();
  return (
    <main className="min-h-svh bg-papier px-6 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-[length:var(--t-40)]">{t('credits')}</h1>
        <ul className="mt-6 space-y-3">
          {ORDRE.map((id) => { const x = TABLEAUX[id]; return <li key={id} className="font-titre text-[length:var(--t-20)]">{x.artiste}, <i>{x.titre}</i>, {x.date}</li>; })}
        </ul>
        <p className="mt-4">National Gallery of Art, Washington. CC0.</p>
        <Credit className="mt-10 !p-0 !text-[length:var(--t-16)] !shadow-none" />
        <Link href="/" className="bouton bouton-secondaire mt-6">{t('back')}</Link>
      </div>
    </main>
  );
}
