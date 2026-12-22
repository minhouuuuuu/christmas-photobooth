'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Feuille } from '@/components/Feuille';

// Adresses nues : ni photo, ni texte, ni lien cadeau dedans. C'est la personne qui colle l'image, une fois sur place.
export const RESEAUX = [
  ['Facebook', 'https://www.facebook.com/'], ['Messenger', 'https://www.facebook.com/messages/'], ['Zalo', 'https://chat.zalo.me/'],
  ['Threads', 'https://www.threads.com/'], ['WhatsApp', 'https://web.whatsapp.com/'], ['X', 'https://x.com/intent/post'],
] as const;

/** Copie l'image en PNG, seul format accepté partout, à la taille d'affichage des réseaux. À appeler dans le clic. */
export async function copierImage(image: Blob) {
  const png = async () => {
    const b = await createImageBitmap(image), e = Math.min(1, 1080 / b.width), c = document.createElement('canvas'); c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
    return new Promise<Blob>((ok, non) => c.toBlob((p) => (p ? ok(p) : non(new Error('toBlob'))), 'image/png'));
  };
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);      // la promesse passe telle quelle : attendre avant ferait expirer le geste
}

type Props = { copie: 'encours' | 'faite' | 'echec'; surGarder: () => void; surAutre?: () => void; surFermer: () => void };
/** Sans feuille de partage du téléphone : l'image est déjà copiée, il reste à choisir où la coller. */
export function Partager({ copie, surGarder, surAutre, surFermer }: Props) {
  const t = useTranslations(), [garde, setGarde] = useState(false);
  const lien = 'bouton bouton-secondaire w-full !px-2';
  return (
    <Feuille titre={t('share')} surFermer={surFermer}>
      <p role="status" className="min-h-12">{t(copie === 'encours' ? 'preparing' : copie === 'faite' ? 'shareReady' : 'shareFailed')}</p>
      {copie === 'echec' && <Bouton className="mt-3 w-full" onClick={() => { surGarder(); setGarde(true); }}>{t(garde ? 'saved' : 'save')}</Bouton>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {RESEAUX.map(([nom, url]) => <a key={nom} href={url} target="_blank" rel="noopener noreferrer" className={lien}>{nom}</a>)}
      </div>
      <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" onClick={surGarder} className={`${lien} mt-4`}>Instagram</a>
      <p className="mt-1 text-[length:var(--t-13)]">{t('shareInstagram')}</p>
      {surAutre && <Bouton variante="discret" className="mt-2" onClick={surAutre}>{t('shareOther')}</Bouton>}
    </Feuille>
  );
}
