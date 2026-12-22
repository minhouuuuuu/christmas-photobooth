'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Feuille } from '@/components/Feuille';
import type { Photo } from '@/lib/film/film';
import { partageable } from '@/lib/garder';
import type { Scene } from '@/lib/scene/schema';
import { useStudio } from '@/lib/studio';
import { fabriquer, soeur, useImage } from './images';

// Adresses nues : ni photo, ni texte, ni lien cadeau dedans. C'est la personne qui colle l'image, une fois sur place.
/** Chaque usage a son format, et les endroits où il existe sur un ordinateur. `null` : le format choisi à l'écran. */
export const USAGES = [
  { id: 'story', nom: 'shareStory', canvas: '9:16', reseaux: [['Facebook', 'https://www.facebook.com/stories/create']] },
  { id: 'message', nom: 'shareMessage', canvas: null, reseaux: [['Instagram', 'https://www.instagram.com/direct/inbox/'], ['Messenger', 'https://www.facebook.com/messages/'], ['Zalo', 'https://chat.zalo.me/'], ['WhatsApp', 'https://web.whatsapp.com/']] },
  { id: 'post', nom: 'sharePost', canvas: '4:5', reseaux: [['Facebook', 'https://www.facebook.com/'], ['Threads', 'https://www.threads.com/'], ['X', 'https://x.com/intent/post']] },
] as const;
type Usage = (typeof USAGES)[number];

/** Copie l'image en PNG, seul format accepté partout, à la taille d'affichage des réseaux. À appeler dans le clic. */
export async function copierImage(image: Blob) {
  const png = async () => {
    const b = await createImageBitmap(image), e = Math.min(1, 1080 / b.width), c = document.createElement('canvas'); c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
    return new Promise<Blob>((ok, non) => c.toBlob((p) => (p ? ok(p) : non(new Error('toBlob'))), 'image/png'));
  };
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);      // la promesse passe telle quelle : attendre avant ferait expirer le geste
}

type Props = { scene: Scene; photos: (Photo | null)[]; /** Le dos des bandes, s'il est demandé. */ dos: File[]; surGarder: () => void; surEchec: () => void; surFermer: () => void };
/**
 * Story, message ou publication : un appui, et l'image part au bon format. Au téléphone, la feuille du système la reçoit, on y choisit l'application.
 * Un site ne peut pas ouvrir lui-même la story d'une application avec l'image dedans : seules les applications y ont droit.
 */
export function Partager({ scene: s, photos, dos, surGarder, surEchec, surFermer }: Props) {
  const t = useTranslations(), [cibles] = useState(() => USAGES.map((u) => ({ u: u as Usage, scene: soeur(s, u.canvas ?? s.canvas) }))), [choix, setChoix] = useState<Usage | null>(null);
  const [copie, setCopie] = useState<'encours' | 'faite' | 'echec' | null>(null), [garde, setGarde] = useState(false), [tactile] = useState(() => matchMedia('(pointer: coarse)').matches);
  useEffect(() => { void (async () => { for (const c of cibles) await fabriquer(c.scene, photos).catch(() => {}); })(); }, [cibles, photos]);

  async function envoyer(f: File[]) { try { await navigator.share({ files: f }); useStudio.setState({ sauvee: true }); } catch (e) { if ((e as Error).name !== 'AbortError') surEchec(); } }
  function choisir(u: Usage, image: File) {
    const fichiers = u.id === 'story' ? [image] : [image, ...dos]; if (tactile && partageable(fichiers)) { void envoyer(fichiers); return; }
    setChoix(u); setCopie('encours'); copierImage(image).then(() => setCopie('faite'), () => setCopie('echec'));
  }
  return (
    <Feuille titre={t('share')} surFermer={surFermer}>
      <div className="partage">{cibles.map(({ u, scene }) => <Tuile key={u.id} nom={t(u.nom)} scene={scene} photos={photos} actif={choix === u} surChoix={(f) => choisir(u, f)} />)}</div>
      {choix ? <div key={choix.id} className="partage-suite">
        <p role="status">{t(copie === 'encours' ? 'preparing' : copie === 'faite' ? 'shareReady' : 'shareFailed')}</p>
        {copie === 'echec' && <Bouton onClick={() => { surGarder(); setGarde(true); }}>{t(garde ? 'saved' : 'save')}</Bouton>}
        <div className="partage-reseaux">
          {choix.reseaux.map(([nom, url]) => <a key={nom} href={url} target="_blank" rel="noopener noreferrer" className="bouton bouton-secondaire">{nom}</a>)}
          {choix.id === 'post' && <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" onClick={surGarder} className="bouton bouton-secondaire">Instagram</a>}
        </div>
        {choix.id !== 'message' && <p className="note">{t(choix.id === 'post' ? 'shareInstagram' : 'shareStoryPhone')}</p>}
      </div> : <p className="partage-suite">{t(tactile ? 'sharePick' : 'shareChoose')}</p>}
    </Feuille>
  );
}

function Tuile({ nom, scene, photos, actif, surChoix }: { nom: string; scene: Scene; photos: (Photo | null)[]; actif: boolean; surChoix: (f: File) => void }) {
  const image = useImage(scene, photos);
  return (
    <button type="button" className="partage-tuile" aria-pressed={actif} disabled={!image} aria-busy={!image || undefined} onClick={() => image && surChoix(image.fichier)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- blob local */}
      <span className="partage-image">{image ? <img src={image.url} alt="" /> : <span className="attente" aria-hidden><i /></span>}</span>{nom}
    </button>
  );
}
