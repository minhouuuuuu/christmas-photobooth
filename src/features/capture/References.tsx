'use client';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { CropSheet } from '@/components/CropSheet';
import { Sheet } from '@/components/Sheet';
import { Dial } from '@/components/Dial';
import { cropStyle } from '@/lib/crop';
import { importModels, placeReference, removeReferences, turnModel } from '@/lib/references';
import { FORMATS, count } from '@/lib/scene/formats';
import { useStudio, VEIL } from '@/lib/studio';

/** The photos to reproduce: one place per pose of the session. */
export function References({ onClose }: { onClose: () => void }) {
  const t = useTranslations(), { references, veil, format, update } = useStudio(), n = count(format), [pw, ph] = FORMATS[format].photo;
  const field = useRef<HTMLInputElement>(null), since = useRef<number | null>(null), [busy, setBusy] = useState(false), [failed, setFailed] = useState(0), [frame, setFrame] = useState<string | null>(null);
  const list = Array.from({ length: n }, (_, k) => references[k] ?? null), empties = list.filter((m) => !m).length, current = list.find((m) => m?.id === frame);
  const choose = (k: number | null) => { since.current = k; field.current?.click(); };
  async function receive(f: File[]) { if (!f.length) return; setBusy(true); setFailed(await importModels(f, n, since.current)); setBusy(false); }
  return (
    <Sheet title={t('refs')} onClose={onClose} clear>
        <div className="flex flex-col gap-3">
          <ol className="references" style={{ gridTemplateColumns: `repeat(${n % 3 ? 4 : 3}, 1fr)` }}>
            {list.map((m, k) => (
              <li key={k}>
                <button type="button" aria-label={t(m ? 'refEdit' : 'refAdd', { n: k + 1 })} disabled={busy} onClick={() => (m ? setFrame(m.id) : choose(k))} className={`reference ${m ? '' : 'reference-empty'}`} style={{ aspectRatio: pw / ph }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- the person's own local image */}
                  {m ? <img src={m.url} alt="" style={cropStyle(m.placement)} /> : <Plus aria-hidden size={20} strokeWidth={1.75} />}<b aria-hidden>{k + 1}</b>
                </button>
              </li>
            ))}
          </ol>
          {failed > 0 && <p role="alert">{t('importFailed', { n: failed })}</p>}
          {empties < n && <div className="slider-row"><span aria-hidden>{t('refOpacity')}</span><Dial name={t('refOpacity')} min={0.1} max={0.7} stroke={0.025} origin={VEIL} value={veil} onChange={(x) => update({ veil: x })} /></div>}
          <div className="two-buttons">
            {empties ? <Button variant={empties < n ? 'secondary' : 'primary'} busy={busy} onClick={() => choose(null)}>{t('refUpload', { n: empties })}</Button> : <Button variant="secondary" onClick={() => removeReferences()}>{t('refClear')}</Button>}
            {empties < n && <Button data-close>{t('done')}</Button>}
          </div>
          <input ref={field} type="file" accept="image/*,.heic,.heif" multiple hidden aria-label={t('refs')} onChange={(e) => { void receive([...(e.target.files ?? [])]); e.target.value = ''; }} />
          {current && <CropSheet title={t('crop')} url={current.url} ratio={pw / ph} placement={current.placement} onChange={(p) => placeReference(current.id, p)} onTurn={() => void turnModel(current)} onRemove={() => removeReferences(current.id)} onClose={() => setFrame(null)} />}
        </div>
    </Sheet>
  );
}
