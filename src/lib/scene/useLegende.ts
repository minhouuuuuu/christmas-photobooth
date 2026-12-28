import { useTranslations } from 'next-intl';
import { SAISON } from '@/config';
import { dateCadeau, useCadeau } from '@/lib/cadeau';
import { canChi, dateCourte, joursAvantNoel, tetDe } from './legende';

/** Ce qui s'imprime tout seul : la légende de la bande et la date du tampon. Un cadeau daté passe avant le décompte. */
export function useLegende() {
  const t = useTranslations(), cadeau = useCadeau((s) => s.cadeau), jour = new Date(), date = dateCadeau(cadeau), noel = joursAvantNoel(jour), tet = tetDe(jour);
  const fete = SAISON === 'tet' ? tet && ('mung' in tet ? t('tetDay', { n: tet.mung, an: canChi(tet.an), annee: String(tet.an) }) : t('tetLeft', { n: tet.jours })) : noel && t('daysLeft', { n: noel });
  return { legende: cadeau && date ? `${cadeau.nom}, ${date}` : fete || dateCourte(jour), tampon: date ?? dateCourte(jour) };
}
