'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { copy } from '@/lib/copy';
import type { CameraError } from './camera';

const MESSAGE = { denied: 'camDenied', none: 'camNone', busy: 'camBusy', unavailable: 'inApp', lost: 'camLost' } as const;

type Props = { error: CameraError; /** Another attempt has already failed: importing comes first. */ insist: boolean; onRetry: () => void; onFiles: (f: File[]) => void; onClose: () => void };

/** No camera error ends in a dead end: there is always a way to get a photo. */
export function CameraPanel({ error, insist, onRetry, onFiles, onClose }: Props) {
  const t = useTranslations();
  const box = useRef<HTMLDialogElement>(null), photo = useRef<HTMLInputElement>(null), import_ = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const noCamera = error === 'unavailable';
  useEffect(() => { const b = box.current; if (b && !b.open) b.showModal(); }, []);

  const receive = (e: React.ChangeEvent<HTMLInputElement>) => { const f = [...(e.target.files ?? [])]; if (f.length) onFiles(f); };

  return (
    <dialog ref={box} onClose={onClose} className="sheet sheet-plain">
      <p role="alert">{t(copied ? 'inAppNext' : MESSAGE[error])}</p>
      <div className="mt-6 flex flex-col gap-3">
        {noCamera
          ? <Button onClick={() => void copy(location.href, box.current!).then(() => setCopied(true))}>{t(copied ? 'copied' : 'copyLink')}</Button>
          : error === 'none' ? null : <Button variant={insist ? 'secondary' : 'primary'} onClick={onRetry}>{t('retry')}</Button>}
        {noCamera && <Button variant="secondary" onClick={() => photo.current?.click()}>{t('takeOne')}</Button>}
        <Button variant={error === 'none' || (insist && !noCamera) ? 'primary' : 'secondary'} onClick={() => import_.current?.click()}>{t('upload')}</Button>
        <Button variant="quiet" onClick={() => box.current?.close()}>{t('close')}</Button>
      </div>
      <input ref={photo} type="file" accept="image/*" capture="user" hidden onChange={receive} />
      <input ref={import_} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={receive} />
    </dialog>
  );
}
