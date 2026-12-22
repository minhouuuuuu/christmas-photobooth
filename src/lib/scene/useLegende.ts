import { useTranslations } from 'next-intl';
import { dateCadeau, useCadeau } from '@/lib/cadeau';
import { dateCourte, joursAvantNoel } from './legende';

/** Ce qui s'imprime tout seul : la légende de la bande et la date du tampon. Un cadeau daté passe avant le décompte. */
export function useLegende() {
  const t = useTranslations(), cadeau = useCadeau((s) => s.cadeau), jour = new Date(), date = dateCadeau(cadeau), j = joursAvantNoel(jour);
  return { legende: cadeau && date ? `${cadeau.nom}, ${date}` : j ? t('daysLeft', { n: j }) : dateCourte(jour), tampon: date ?? dateCourte(jour) };
}
