'use client';
import Link from 'next/link';
import { SEASON } from '@/config';
import { useTranslations } from 'next-intl';
import { Credit } from '@/components/Credit';
import { MUSEUMS, ORDER, PRELUDE, PAINTINGS } from '@/lib/paintings';

export default function Credits() {
  const t = useTranslations();
  return (
    <main className="min-h-svh bg-paper px-6 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-[length:var(--t-40)]">{t('credits')}</h1>
        <ul className="mt-6 space-y-3">
          {ORDER.map((id) => { const x = PAINTINGS[id]; return <li key={id}><span className="text-[17px]">{x.artist}, <i>{x.title}</i>, {x.date}</span><br />{MUSEUMS[x.museum]}</li>; })}
          {PRELUDE.slice(SEASON === 'tet' ? 1 : 0).map(([artist, title, date]) => <li key={title}><span className="text-[17px]">{artist}, <i>{title}</i>, {date}</span><br />{MUSEUMS.nga}</li>)}
        </ul>
        <p className="mt-4">CC0 1.0</p>
        <Credit className="mt-10 !p-0 !text-[length:var(--t-16)] !shadow-none" />
        <Link href="/" className="btn btn-secondary mt-6">{t('back')}</Link>
      </div>
    </main>
  );
}
