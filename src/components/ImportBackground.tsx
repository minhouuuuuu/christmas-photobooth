'use client';
import { ImagePlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { importBackground, type OwnBackground } from '@/lib/backgrounds';

/** “Import a background” tile. The image is read on the spot, it never leaves the device. */
export function ImportBackground({ onImage }: { onImage: (f: OwnBackground) => void }) {
  const t = useTranslations(), field = useRef<HTMLInputElement>(null), [state, setState] = useState<'occupe' | 'failed' | null>(null);
  async function read(f?: File) { if (!f) return; setState('occupe'); try { onImage(await importBackground(f)); setState(null); } catch { setState('failed'); } }
  return (
    <>
      <button type="button" aria-busy={state === 'occupe' || undefined} disabled={state === 'occupe'} onClick={() => field.current?.click()} className="tile tile-import">
        {state === 'occupe' ? <span className="spinner" aria-hidden><i /></span> : <ImagePlus aria-hidden size={20} strokeWidth={1.75} />}<span>{t(state === 'failed' ? 'imageFailed' : 'addImage')}</span>
      </button>
      <span role="status" className="sr-only">{state === 'failed' ? t('imageFailed') : ''}</span>
      <input ref={field} type="file" accept="image/*,.heic,.heif" hidden aria-label={t('addImage')} onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
    </>
  );
}
