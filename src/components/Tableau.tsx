'use client';
import { flou, srcset, source, TABLEAUX, type TableauId } from '@/lib/paintings';

/** Le tableau, plein cadre. Jamais flouté ni voilé : c'est une peinture, pas un papier peint. */
export function Tableau({ id, mobile = false, className = '' }: { id: TableauId; mobile?: boolean; className?: string }) {
  const t = TABLEAUX[id];
  return (
    <picture className={`absolute inset-0 block overflow-hidden ${className}`}>
      <source type="image/avif" srcSet={srcset(id, 'avif')} sizes="100vw" />
      <source type="image/webp" srcSet={srcset(id, 'webp')} sizes="100vw" />
      <img
        src={source(id, 1600, 'webp')} alt={`${t.artiste}, ${t.titre}`} fetchPriority="high" decoding="async"
        className={`tableau h-full w-full object-cover ${mobile ? 'tableau-mobile' : ''}`}
        style={{ '--pos-mobile': t.mobile, '--pos-bureau': t.bureau, backgroundImage: `url(${flou(id)})`, backgroundSize: 'cover' } as React.CSSProperties}
      />
    </picture>
  );
}
