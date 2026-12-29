import { useTranslations } from 'next-intl';
import { SEASON } from '@/config';
import { giftDate, useGift } from '@/lib/gift';
import { canChi, shortDate, daysToChristmas, tetOf } from './caption';

/** What prints by itself: the strip caption and the stamp date. A dated gift goes before the countdown. */
export function useCaption() {
  const t = useTranslations(), gift = useGift((s) => s.gift), day = new Date(), date = giftDate(gift), christmas = daysToChristmas(day), tet = tetOf(day);
  const holiday = SEASON === 'tet' ? tet && ('mung' in tet ? t('tetDay', { n: tet.mung, lunarYear: canChi(tet.year), year: String(tet.year) }) : t('tetLeft', { n: tet.days })) : christmas && t('daysLeft', { n: christmas });
  return { caption: gift && date ? `${gift.name}, ${date}` : holiday || shortDate(day), stamp: date ?? shortDate(day) };
}
