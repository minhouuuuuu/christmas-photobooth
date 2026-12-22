'use client';
import { ChevronDown, Volume2, VolumeX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { LANGUES, usePreferences, type Langue } from '@/lib/preferences';

/** Langue et son, toujours visibles. */
export function Reglages() {
  const t = useTranslations();
  const { langue, muet, changer } = usePreferences();
  return (
    <div className="flex gap-2">
      <label className="etiquette etiquette-action relative !p-0">
        <span className="sr-only">{t('language')}</span>
        <select value={langue} onChange={(e) => changer({ langue: e.target.value as Langue })} className="h-11 appearance-none bg-transparent pl-3 pr-8 uppercase">
          {LANGUES.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
        </select>
        <ChevronDown aria-hidden size={16} strokeWidth={1.5} className="pointer-events-none absolute right-2.5" />
      </label>
      <button type="button" aria-pressed={muet} aria-label={t(muet ? 'unmute' : 'mute')} onClick={() => changer({ muet: !muet })} className="etiquette etiquette-action !p-0">
        {muet ? <VolumeX aria-hidden size={20} strokeWidth={1.5} /> : <Volume2 aria-hidden size={20} strokeWidth={1.5} />}
      </button>
    </div>
  );
}
