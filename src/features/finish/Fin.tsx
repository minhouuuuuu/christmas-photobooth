'use client';
import { Check } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { APP_NAME } from '@/config';
import { useEffect, useMemo, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Decor } from '@/components/Decor';
import { Pilules } from '@/components/Pilules';
import { enAvance } from '@/lib/avance';
import { modifier, useDeco } from '@/lib/deco';
import { garderFichiers, partageable } from '@/lib/garder';
import { useLegende } from '@/lib/scene/useLegende';
import { useStudio } from '@/lib/studio';
import { aUnClip } from '@/lib/timelapse/clips';
import { saitMonter } from '@/lib/timelapse/video';
import { ecran, fabriquer, fabriquerDos, FORMATS_FIN, soeur, useDos, useImage } from './images';
import { useRecommencer } from './Recommencer';
import { Partager } from './Partager';
import { useVideo } from './video';
import { Vue } from './Vue';

const Coulisses = dynamic(() => import('../about/Coulisses').then((m) => m.Coulisses));

export function Fin() {
  const { tampon } = useLegende();
  const t = useTranslations(), s = useDeco((d) => d.h?.present), photos = useStudio((x) => x.photos), [dos, setDos] = useState(() => !!s?.strips.some((b) => b.back.message));
  const [etat, setEtat] = useState<'garde' | 'appui' | 'echec' | null>(null), [essai, setEssai] = useState(0);
  const [avis, setAvis] = useState(false), [partage, setPartage] = useState(false);
  const [filmee] = useState(() => aUnClip(photos) && saitMonter()), [enVideo, setEnVideo] = useState(false), sceneVideo = useMemo(() => (enVideo && s ? (s.canvas === 'alone' ? soeur(s, '9:16') : s) : undefined), [enVideo, s]), { video, avance, echec } = useVideo(sceneVideo, photos, essai);
  const image = useImage(s, photos), versos = useDos(s, tampon), fichiers = image && (!dos || versos) ? [image.fichier, ...(dos ? versos! : [])] : null, attente = enVideo ? !video : !fichiers, faite = !!image;

  // Les fichiers sont prêts AVANT le clic : Safari refuse le partage si le geste a expiré.
  useEffect(() => { ecran.ouvert = true; return () => { ecran.ouvert = false; }; }, []);
  useEffect(() => { if (s) fabriquer(s, photos).catch(() => setEtat('echec')); }, [s, photos, essai]);
  useEffect(() => { if (s && dos) fabriquerDos(s, tampon, t('flip').toLowerCase().replaceAll(' ', '-')).catch(() => setEtat('echec')); }, [s, dos, tampon, t, essai]);
  // une fois l'image là, les deux autres formats se font pendant que rien ne bouge
  useEffect(() => { if (!s || !faite || s.canvas === 'alone') return; return enAvance(FORMATS_FIN.map(([c]) => () => fabriquer(soeur(s, c), photos)), 300); }, [s, photos, faite]);
  useEffect(() => { if (etat !== 'garde') return; const id = setTimeout(() => setEtat(null), 2500); return () => clearTimeout(id); }, [etat]);
  const { recommencer, demande } = useRecommencer(garder);
  if (!s) return null;

  async function garder() {
    const l = enVideo ? video && [video.fichier] : fichiers; if (!l || !(await garderFichiers(l))) return false; useStudio.setState({ sauvee: true }); setEtat('garde'); return true;
  }

  /** La vidéo n'a qu'un format : elle part tout droit dans le menu du téléphone. Ailleurs, on l'enregistre. */
  async function partager() {
    if (!enVideo) { setPartage(true); return; } if (!video) return;
    if (matchMedia('(pointer: coarse)').matches && partageable([video.fichier])) { try { await navigator.share({ files: [video.fichier] }); useStudio.setState({ sauvee: true }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    await garder();
  }
  const rate = etat === 'echec' || (enVideo && echec);

  return (
    <Decor id="bg-1">
      <div className="fin">
        {filmee && <Pilules className="segments choix-sortie" role="group" aria-label={t('output')}>{([[false, 'photo'], [true, 'video']] as const).map(([v, nom]) => <button key={nom} type="button" data-pilule={enVideo === v ? 'oui' : ''} aria-pressed={enVideo === v} onClick={() => { setEnVideo(v); setEtat(null); }}>{t(nom)}</button>)}</Pilules>}
        <Vue scene={s} image={image} video={enVideo ? video : null} />
        <div className="panneau panneau-fin">
          <Pilules className="segments" role="group" aria-label={t('size')}>{FORMATS_FIN.map(([c, nom]) => <button key={c} type="button" data-pilule={s.canvas === c ? 'oui' : ''} aria-pressed={s.canvas === c} onClick={() => modifier((x) => soeur(x, c))}>{t(nom)}</button>)}</Pilules>
          <div className="grid w-full"><label className="bascule"><input type="checkbox" checked={s.signature} onChange={(e) => { const v = e.target.checked; modifier((x) => soeur(x, x.canvas, v)); }} />{t('signature', { site: APP_NAME })}</label><label className="bascule" data-inerte={enVideo || undefined}><input type="checkbox" disabled={enVideo} checked={dos} onChange={(e) => setDos(e.target.checked)} />{t('withBack')}</label></div>
          {(rate || etat === 'appui') && <p role="alert" className="text-center">{t(enVideo && rate ? 'videoFailed' : rate ? 'exportFailed' : 'holdToSave')}</p>}
          <div className="deux-boutons">
            {rate ? <Bouton onClick={() => { setEtat(null); setEssai((n) => n + 1); }}>{t('retry')}</Bouton> : <Bouton className={enVideo && attente ? 'bouton-jauge bouton-montage' : ''} onClick={() => void garder()} occupe={attente}>{enVideo && attente ? <><i aria-hidden className="montage" style={{ transform: `scaleX(${avance})` }} />{t('videoMaking')}</> : etat === 'garde' ? <><Check aria-hidden size={20} strokeWidth={2} />{t(enVideo ? 'videoSaved' : 'saved')}</> : t(enVideo ? 'videoSave' : 'save')}</Bouton>}
            <Bouton variante="secondaire" onClick={() => void partager()} disabled={attente}>{t('share')}</Bouton>
          </div>
          <div className="flex items-center gap-3"><Bouton variante="discret" onClick={() => recommencer()}>{t('takeMore')}</Bouton><Bouton variante="discret" onClick={() => setAvis(true)}>{t('feedback')}</Bouton></div>
          <p role="status" className="sr-only">{etat === 'garde' ? t(enVideo ? 'videoSaved' : 'saved') : attente ? t('preparing') : ''}</p>
        </div>
      </div>
      {demande}
      {avis && <Coulisses depart="feedback" surFermer={() => setAvis(false)} />}
      {partage && <Partager scene={s} photos={photos} dos={(dos && versos) || []} surGarder={() => void garder()} surEchec={() => { setPartage(false); void garder().then(() => setEtat('appui')); }} surFermer={() => setPartage(false)} />}
    </Decor>
  );
}
