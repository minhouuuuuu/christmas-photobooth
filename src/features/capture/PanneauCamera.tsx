'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { copier } from '@/lib/copier';
import type { ErreurCamera } from './camera';

const MESSAGE = { refus: 'camDenied', aucune: 'camNone', occupee: 'camBusy', indisponible: 'inApp', coupee: 'camLost' } as const;

type Props = { erreur: ErreurCamera; /** Un nouvel essai a déjà échoué : l'import passe devant. */ insiste: boolean; surReessai: () => void; surFichiers: (f: File[]) => void; surFermer: () => void };

/** Aucune erreur caméra ne finit dans une impasse : il reste toujours un moyen d'avoir une photo. */
export function PanneauCamera({ erreur, insiste, surReessai, surFichiers, surFermer }: Props) {
  const t = useTranslations();
  const boite = useRef<HTMLDialogElement>(null), photo = useRef<HTMLInputElement>(null), import_ = useRef<HTMLInputElement>(null);
  const [copie, setCopie] = useState(false);
  const sansCamera = erreur === 'indisponible';
  useEffect(() => { const b = boite.current; if (b && !b.open) b.showModal(); }, []);

  const recevoir = (e: React.ChangeEvent<HTMLInputElement>) => { const f = [...(e.target.files ?? [])]; if (f.length) surFichiers(f); };

  return (
    <dialog ref={boite} onClose={surFermer} className="feuille feuille-simple">
      <p role="alert">{t(copie ? 'inAppNext' : MESSAGE[erreur])}</p>
      <div className="mt-6 flex flex-col gap-3">
        {sansCamera
          ? <Bouton onClick={() => void copier(location.href, boite.current!).then(() => setCopie(true))}>{t(copie ? 'copied' : 'copyLink')}</Bouton>
          : erreur === 'aucune' ? null : <Bouton variante={insiste ? 'secondaire' : 'principal'} onClick={surReessai}>{t('retry')}</Bouton>}
        {sansCamera && <Bouton variante="secondaire" onClick={() => photo.current?.click()}>{t('takeOne')}</Bouton>}
        <Bouton variante={erreur === 'aucune' || (insiste && !sansCamera) ? 'principal' : 'secondaire'} onClick={() => import_.current?.click()}>{t('upload')}</Bouton>
        <Bouton variante="discret" onClick={() => boite.current?.close()}>{t('close')}</Bouton>
      </div>
      <input ref={photo} type="file" accept="image/*" capture="user" hidden onChange={recevoir} />
      <input ref={import_} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={recevoir} />
    </dialog>
  );
}
