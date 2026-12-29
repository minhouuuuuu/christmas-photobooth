'use client';
import { ChevronDown, Volume2, VolumeX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { LANGS, type Lang } from '@/lib/i18n/langs';
import { usePreferences } from '@/lib/preferences';

/** Language and sound, always visible. */
export function Settings() {
  const t = useTranslations();
  const { lang, muted, change } = usePreferences();
  return (
    <div className="flex gap-2">
      <label className="tag tag-action relative !p-0">
        <span className="sr-only">{t('language')}</span>
        <select value={lang} onChange={(e) => change({ lang: e.target.value as Lang })} className="h-11 appearance-none bg-transparent pl-3 pr-8 uppercase">
          {LANGS.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
        </select>
        <ChevronDown aria-hidden size={16} strokeWidth={1.5} className="pointer-events-none absolute right-2.5" />
      </label>
      <button type="button" aria-pressed={muted} aria-label={t(muted ? 'unmute' : 'mute')} onClick={() => change({ muted: !muted })} className="tag tag-action !p-0">
        {muted ? <VolumeX aria-hidden size={20} strokeWidth={1.5} /> : <Volume2 aria-hidden size={20} strokeWidth={1.5} />}
      </button>
    </div>
  );
}
