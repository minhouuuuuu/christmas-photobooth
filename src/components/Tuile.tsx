/** Case arrondie d'une grille de choix. Pas de libellé visible : le dessin suffit, le nom reste pour les lecteurs d'écran et l'infobulle. */
export function Tuile({ nom, actif, onClick, sombre = false, children }: { nom: string; actif?: boolean; onClick: () => void; sombre?: boolean; children: React.ReactNode }) {
  return <button type="button" aria-label={nom} title={nom} aria-pressed={actif} onClick={onClick} className={`tuile ${sombre ? 'tuile-sombre' : ''}`}>{children}</button>;
}
