'use client';
import { Check } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Decor } from '@/components/Decor';
import { Pilules } from '@/components/Pilules';
import { enAvance } from '@/lib/avance';
import { modifier, useDeco } from '@/lib/deco';
import { garderFichiers } from '@/lib/garder';
import { useLegende } from '@/lib/scene/useLegende';
import { useStudio } from '@/lib/studio';
import { ecran, fabriquer, fabriquerDos, FORMATS_FIN, soeur, useDos, useImage } from './images';
import { useRecommencer } from './Recommencer';
import { Partager } from './Partager';
import { Vue } from './Vue';

const Coulisses = dynamic(() => import('../about/Coulisses').then((m) => m.Coulisses));

export function Fin() {
  const { tampon } = useLegende();
  const t = useTranslations(), s = useDeco((d) => d.h?.present), photos = useStudio((x) => x.photos), [dos, setDos] = useState(() => !!s?.strips.some((b) => b.back.message));
  const [etat, setEtat] = useState<'garde' | 'appui' | 'echec' | null>(null), [essai, setEssai] = useState(0);
  const [avis, setAvis] = useState(false), [partage, setPartage] = useState(false);
  const image = useImage(s, photos), versos = useDos(s, tampon), fichiers = image && (!dos || versos) ? [image.fichier, ...(dos ? versos! : [])] : null, attente = !fichiers, faite = !!image;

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
    if (!fichiers || !(await garderFichiers(fichiers))) return false; useStudio.setState({ sauvee: true }); setEtat('garde'); return true;
  }

  return (
    <Decor id="bg-1">
      <div className="fin">
        <Vue scene={s} image={image} />
        <div className="panneau panneau-fin">
          <Pilules className="segments" role="group" aria-label={t('size')}>{FORMATS_FIN.map(([c, nom]) => <button key={c} type="button" data-pilule={s.canvas === c ? 'oui' : ''} aria-pressed={s.canvas === c} onClick={() => modifier((x) => soeur(x, c))}>{t(nom)}</button>)}</Pilules>
          <div className="grid w-full"><label className="bascule"><input type="checkbox" checked={s.signature} onChange={(e) => { const v = e.target.checked; modifier((x) => soeur(x, x.canvas, v)); }} />{t('signature')}</label><label className="bascule"><input type="checkbox" checked={dos} onChange={(e) => setDos(e.target.checked)} />{t('withBack')}</label></div>
          {(etat === 'echec' || etat === 'appui') && <p role="alert" className="text-center">{t(etat === 'echec' ? 'exportFailed' : 'holdToSave')}</p>}
          <div className="deux-boutons">
            {etat === 'echec' ? <Bouton onClick={() => { setEtat(null); setEssai((n) => n + 1); }}>{t('retry')}</Bouton> : <Bouton onClick={() => void garder()} occupe={attente}>{etat === 'garde' ? <><Check aria-hidden size={20} strokeWidth={2} />{t('saved')}</> : t('save')}</Bouton>}
            <Bouton variante="secondaire" onClick={() => setPartage(true)} disabled={attente}>{t('share')}</Bouton>
          </div>
          <div className="flex items-center gap-3"><Bouton variante="discret" onClick={() => recommencer()}>{t('takeMore')}</Bouton><Bouton variante="discret" onClick={() => setAvis(true)}>{t('feedback')}</Bouton></div>
          <p role="status" className="sr-only">{etat === 'garde' ? t('saved') : attente ? t('preparing') : ''}</p>
        </div>
      </div>
      {demande}
      {avis && <Coulisses depart="feedback" surFermer={() => setAvis(false)} />}
      {partage && <Partager scene={s} photos={photos} dos={(dos && versos) || []} surGarder={() => void garder()} surEchec={() => { setPartage(false); void garder().then(() => setEtat('appui')); }} surFermer={() => setPartage(false)} />}
    </Decor>
  );
}
