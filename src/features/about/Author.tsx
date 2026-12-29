'use client';
import { useLocale } from 'next-intl';
import { LINKS } from '@/config';
import author from '@/content/author.json';
import type { Lang } from '@/lib/preferences';

/** The author, presented like a work of art: a museum label, three pieces of work, and ways to get in touch. */
export function Author() {
  const lang = useLocale() as Lang, a = author[lang], link = { target: '_blank', rel: 'noopener' } as const;
  return (
    <div className="author">
      <div className="author-card">
        <div><p className="author-name">{a.name}</p><p><i>{a.role}</i>, {a.spot}</p></div>
        <span className="stamp">Freelance</span>
      </div>
      <p>{a.intro}</p>
      <p>{a.here}</p>
      <dl className="works">{a.projects.map((p) => <div key={p.name}><dt>{p.name}</dt><dd>{p.done}</dd></div>)}</dl>
      <p className="font-medium">{a.available}</p>
      <div className="flex flex-wrap gap-2">
        <a {...link} href={LINKS.portfolio[lang]} className="btn btn-primary">{a.links.portfolio}</a>
        <a {...link} href={LINKS.linkedin} className="btn btn-secondary">{a.links.linkedin}</a>
        <a {...link} href={LINKS.github} className="btn btn-quiet">{a.links.github}</a>
        <a {...link} href={LINKS.instagram} className="btn btn-quiet">{a.links.instagram}</a>
      </div>
    </div>
  );
}
