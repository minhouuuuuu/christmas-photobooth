'use client';
import { useLocale } from 'next-intl';
import { LIENS } from '@/config';
import auteur from '@/contenu/auteur.json';
import type { Langue } from '@/lib/preferences';

/** L'auteur, présenté comme une œuvre : un cartel de musée, trois réalisations, et de quoi le joindre. */
export function Auteur() {
  const langue = useLocale() as Langue, a = auteur[langue], lien = { target: '_blank', rel: 'noopener' } as const;
  return (
    <div className="auteur">
      <div className="auteur-cartel">
        <div><p className="auteur-nom">{a.nom}</p><p className="cartel"><i>{a.metier}</i>, {a.lieu}</p></div>
        <span className="tampon">Freelance</span>
      </div>
      <p>{a.intro}</p>
      <p>{a.ici}</p>
      <dl className="realisations">{a.projets.map((p) => <div key={p.nom}><dt className="cartel">{p.nom}</dt><dd>{p.fait}</dd></div>)}</dl>
      <p className="font-medium">{a.disponible}</p>
      <div className="flex flex-wrap gap-2">
        <a {...lien} href={LIENS.portfolio[langue]} className="bouton bouton-principal">{a.liens.portfolio}</a>
        <a {...lien} href={LIENS.linkedin} className="bouton bouton-secondaire">{a.liens.linkedin}</a>
        <a {...lien} href={LIENS.github} className="bouton bouton-discret">{a.liens.github}</a>
        <a {...lien} href={LIENS.instagram} className="bouton bouton-discret">{a.liens.instagram}</a>
      </div>
    </div>
  );
}
