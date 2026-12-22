'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import type { ErreurCamera } from './camera';

const MESSAGE = { refus: 'camDenied', aucune: 'camNone', occupee: 'camBusy', indisponible: 'inApp', coupee: 'camLost' } as const;

type Props = { erreur: ErreurCamera; surReessai: () => void; surFichiers: (f: File[]) => void; surFermer: () => void };

/** Aucune erreur caméra ne finit dans une impasse : il reste toujours un moyen d'avoir une photo. */
export function PanneauCamera({ erreur, surReessai, surFichiers, surFermer }: Props) {
  const t = useTranslations();
  const boite = useRef<HTMLDialogElement>(null), photo = useRef<HTMLInputElement>(null), import_ = useRef<HTMLInputElement>(null);
  const [copie, setCopie] = useState(false);
  const sansCamera = erreur === 'indisponible';
  useEffect(() => { const b = boite.current; if (b && !b.open) b.showModal(); }, []);

  async function copier() {
    try { await navigator.clipboard.writeText(location.href); }
    catch {                                                   // navigateurs intégrés sans presse-papiers
      const z = document.createElement('textarea'); z.value = location.href; boite.current!.append(z); z.select(); document.execCommand('copy'); z.remove();
    }
    setCopie(true);
  }
  const recevoir = (e: React.ChangeEvent<HTMLInputElement>) => { const f = [...(e.target.files ?? [])]; if (f.length) surFichiers(f); };

  return (
    <dialog ref={boite} onClose={surFermer} className="m-auto w-[min(26rem,calc(100vw-2rem))] bg-papier p-6 text-encre shadow-[0_18px_50px_rgb(38_40_29/.5)] backdrop:bg-encre/50">
      <p role="alert">{t(MESSAGE[erreur])}</p>
      <div className="mt-6 flex flex-col gap-3">
        {sansCamera
          ? <Bouton onClick={copier}>{t(copie ? 'copied' : 'copyLink')}</Bouton>
          : erreur === 'aucune' ? null : <Bouton onClick={surReessai}>{t('retry')}</Bouton>}
        {sansCamera && <Bouton variante="secondaire" onClick={() => photo.current?.click()}>{t('takeOne')}</Bouton>}
        <Bouton variante={erreur === 'aucune' ? 'principal' : 'secondaire'} onClick={() => import_.current?.click()}>{t('upload')}</Bouton>
        <Bouton variante="discret" onClick={() => boite.current?.close()}>{t('close')}</Bouton>
      </div>
      <input ref={photo} type="file" accept="image/*" capture="user" hidden onChange={recevoir} />
      <input ref={import_} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={recevoir} />
    </dialog>
  );
}
