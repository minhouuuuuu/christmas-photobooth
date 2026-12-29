'use client';
import { Crop } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CENTER, type Placement } from '@/lib/crop';
import { removeBackground, turnBackground, useBackgrounds } from '@/lib/backgrounds';
import { CropSheet } from './CropSheet';
import { ImportBackground } from './ImportBackground';
import { Tile } from './Tile';

type Props = { active: string | null; show?: boolean; placement: Placement; ratio: number; onPick: (id: string, p: Placement) => void; onChange: (p: Placement) => void; onRemove: () => void };

/** The person's own images, after the import tile. They are framed right after import, then again by tapping the chosen tile. `show` false: the import tile alone. */
export function OwnBackgrounds({ active, show = true, placement, ratio, onPick, onChange, onRemove }: Props) {
  const t = useTranslations(), { list } = useBackgrounds(), [frame, setFrame] = useState(false), current = list.find((f) => f.id === active);
  return (
    <>
      <ImportBackground onImage={(f) => { onPick(f.id, CENTER); setFrame(true); }} />
      {show && list.map((f, i) => (
        <Tile key={f.id} name={f.id === active ? t('crop') : `${t('yourImages')} ${i + 1}`} active={f.id === active} onClick={() => (f.id === active ? setFrame(true) : onPick(f.id, CENTER))}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the person's own local image */}
          <img src={f.url} alt="" />{f.id === active && <i className="tile-corner"><Crop aria-hidden size={16} strokeWidth={2} /></i>}
        </Tile>
      ))}
      {frame && current && (
        <CropSheet title={t('crop')} url={current.url} ratio={ratio} placement={placement} onChange={onChange} onClose={() => setFrame(false)}
          onTurn={() => void turnBackground(current).then((f) => onPick(f.id, CENTER))} onRemove={() => { onRemove(); removeBackground(current.id); }} />
      )}
    </>
  );
}
