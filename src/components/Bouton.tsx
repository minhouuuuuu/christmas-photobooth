import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'principal' | 'secondaire' | 'discret' | 'inverse' | 'papier';      // papier : secondaire posé sur une image
  occupe?: boolean; 'data-fermer'?: boolean;
  etat?: 'survol' | 'focus' | 'appuye';      // pour la page de contrôle
};

export function Bouton({ variante = 'principal', occupe = false, etat, className = '', children, disabled, ...reste }: Props) {
  return (
    <button type="button" {...reste} disabled={disabled || occupe} aria-busy={occupe || undefined} data-etat={etat} className={`bouton bouton-${variante} ${className}`}>
      <span className="libelle inline-flex items-center gap-2">{children}</span>
      {occupe && <span className="attente" aria-hidden><i /></span>}
    </button>
  );
}
