'use client';
import { ImagePlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { importerFond, type FondPerso } from '@/lib/fonds';

/** Case « importer un fond ». L'image est lue sur place, elle ne quitte pas l'appareil. */
export function ImporterFond({ surImage }: { surImage: (f: FondPerso) => void }) {
  const t = useTranslations(), champ = useRef<HTMLInputElement>(null), [etat, setEtat] = useState<'occupe' | 'echec' | null>(null);
  async function lire(f?: File) { if (!f) return; setEtat('occupe'); try { surImage(await importerFond(f)); setEtat(null); } catch { setEtat('echec'); } }
  return (
    <>
      <button type="button" aria-busy={etat === 'occupe' || undefined} disabled={etat === 'occupe'} onClick={() => champ.current?.click()} className="tuile tuile-import">
        {etat === 'occupe' ? <span className="attente" aria-hidden><i /></span> : <ImagePlus aria-hidden size={20} strokeWidth={1.75} />}<span>{t(etat === 'echec' ? 'imageFailed' : 'addImage')}</span>
      </button>
      <span role="status" className="sr-only">{etat === 'echec' ? t('imageFailed') : ''}</span>
      <input ref={champ} type="file" accept="image/*,.heic,.heif" hidden aria-label={t('addImage')} onChange={(e) => { void lire(e.target.files?.[0]); e.target.value = ''; }} />
    </>
  );
}
