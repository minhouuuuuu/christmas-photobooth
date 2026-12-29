'use client';
import { useTranslations } from 'next-intl';
import { useScreen } from '@/lib/screen';
import { homeBackground, useBackgrounds } from '@/lib/backgrounds';
import { thumb, ORDER, PAINTINGS } from '@/lib/paintings';
import { usePreferences } from '@/lib/preferences';
import { Sheet } from './Sheet';
import { OwnBackgrounds } from './OwnBackgrounds';
import { Tile } from './Tile';

/** “Đổi nền”: the backdrop behind the booth. It changes as soon as a tile is tapped. */
export function ChooseBackground({ onClose }: { onClose: () => void }) {
  const t = useTranslations(), { painting, change } = usePreferences(), { placement } = useBackgrounds(), { w, h } = useScreen(), own = useBackgrounds(homeBackground), art = PAINTINGS[painting];
  return (
    <Sheet title={t('swapPainting')} onClose={onClose} clear>
      <div className="tiles tiles-image">
        <OwnBackgrounds active={own?.id ?? null} placement={placement} ratio={w / h} onPick={(home, p) => useBackgrounds.setState({ home, placement: p })} onChange={(p) => useBackgrounds.setState({ placement: p })} onRemove={() => useBackgrounds.setState({ home: null })} />
        {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail already optimised by scripts/paintings.mjs */}
        {ORDER.map((id) => <Tile key={id} name={`${PAINTINGS[id].artist}, ${PAINTINGS[id].title}`} active={!own && painting === id} onClick={() => { useBackgrounds.setState({ home: null }); change({ painting: id, chosen: true }); }}><img src={thumb(id)} alt="" loading="lazy" /></Tile>)}
      </div>
      {!own && <p className="mt-4">{art.artist}, <i>{art.title}</i>, {art.date}</p>}
    </Sheet>
  );
}
