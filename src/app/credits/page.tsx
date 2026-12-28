'use client';
import Link from 'next/link';
import { SAISON } from '@/config';
import { useTranslations } from 'next-intl';
import { Credit } from '@/components/Credit';
import { MUSEES, ORDRE, PRELUDE, TABLEAUX } from '@/lib/paintings';

export default function Credits() {
  const t = useTranslations();
  return (
    <main className="min-h-svh bg-papier px-6 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-[length:var(--t-40)]">{t('credits')}</h1>
        <ul className="mt-6 space-y-3">
          {ORDRE.map((id) => { const x = TABLEAUX[id]; return <li key={id}><span className="text-[17px]">{x.artiste}, <i>{x.titre}</i>, {x.date}</span><br />{MUSEES[x.musee]}</li>; })}
          {PRELUDE.slice(SAISON === 'tet' ? 1 : 0).map(([artiste, titre, date]) => <li key={titre}><span className="text-[17px]">{artiste}, <i>{titre}</i>, {date}</span><br />{MUSEES.nga}</li>)}
        </ul>
        <p className="mt-4">CC0 1.0</p>
        <Credit className="mt-10 !p-0 !text-[length:var(--t-16)] !shadow-none" />
        <Link href="/" className="bouton bouton-secondaire mt-6">{t('back')}</Link>
      </div>
    </main>
  );
}
