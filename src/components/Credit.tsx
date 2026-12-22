'use client';
import { useTranslations } from 'next-intl';
import { CREDIT } from '@/config';

export function Credit({ className = '' }: { className?: string }) {
  const t = useTranslations();
  return (
    <p className={`etiquette !rounded-full ${className}`}>
      {t.rich('credit', { lien: (nom) => <a href={CREDIT.url} target="_blank" rel="noopener">{nom}</a> })}
    </p>
  );
}
