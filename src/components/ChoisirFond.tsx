'use client';
import { useTranslations } from 'next-intl';
import { useEcran } from '@/lib/ecran';
import { fondAccueil, useFonds } from '@/lib/fonds';
import { mini, ORDRE, TABLEAUX } from '@/lib/paintings';
import { usePreferences } from '@/lib/preferences';
import { Feuille } from './Feuille';
import { FondsPerso } from './FondsPerso';
import { Tuile } from './Tuile';

/** « Đổi nền » : le décor derrière la cabine. Il change dès qu'on touche une case. */
export function ChoisirFond({ surFermer }: { surFermer: () => void }) {
  const t = useTranslations(), { tableau, changer } = usePreferences(), { placement } = useFonds(), { w, h } = useEcran(), perso = useFonds(fondAccueil), art = TABLEAUX[tableau];
  return (
    <Feuille titre={t('swapPainting')} surFermer={surFermer} claire>
      <div className="tuiles tuiles-image">
        <FondsPerso actif={perso?.id ?? null} placement={placement} ratio={w / h} surChoix={(accueil, p) => useFonds.setState({ accueil, placement: p })} surChange={(p) => useFonds.setState({ placement: p })} surRetirer={() => useFonds.setState({ accueil: null })} />
        {/* eslint-disable-next-line @next/next/no-img-element -- vignette déjà optimisée par scripts/tableaux.mjs */}
        {ORDRE.map((id) => <Tuile key={id} nom={`${TABLEAUX[id].artiste}, ${TABLEAUX[id].titre}`} actif={!perso && tableau === id} onClick={() => { useFonds.setState({ accueil: null }); changer({ tableau: id, choisi: true }); }}><img src={mini(id)} alt="" loading="lazy" /></Tuile>)}
      </div>
      {!perso && <p className="cartel mt-4">{art.artiste}, <i>{art.titre}</i>, {art.date}</p>}
    </Feuille>
  );
}
