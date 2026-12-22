'use client';
import { Check } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Decor } from '@/components/Decor';
import { derniereVue, modifier, useDeco } from '@/lib/deco';
import { quandParti } from '@/lib/etapes';
import { garderFichiers, partageable } from '@/lib/garder';
import { dessinerVerso, enBlob, exporter } from '@/lib/scene/dessiner';
import { mettreEnPage } from '@/lib/scene/creer';
import { toile } from '@/lib/scene/disposition';
import { dateCourte } from '@/lib/scene/legende';
import { useLegende } from '@/lib/scene/useLegende';
import { preparer, ressources } from '@/lib/scene/ressources';
import { useStudio } from '@/lib/studio';
import { useRecommencer } from './Recommencer';
import { copierImage, Partager } from './Partager';

const Coulisses = dynamic(() => import('../about/Coulisses').then((m) => m.Coulisses));
const OMBRE = 'shadow-[0_2px_4px_rgb(38_40_29/.35),-8px_18px_38px_rgb(38_40_29/.4)]';
type Pret = { cle: unknown; url: string; fichiers: File[]; partageable: boolean };

export function Fin() {
  const { tampon } = useLegende();
  const t = useTranslations(), s = useDeco((d) => d.h?.present), photos = useStudio((x) => x.photos), [dos, setDos] = useState(() => !!s?.strips.some((b) => b.back.message));
  const [pret, setPret] = useState<Pret | null>(null), [etat, setEtat] = useState<'garde' | 'appui' | 'echec' | null>(null), [essai, setEssai] = useState(0);
  const [avis, setAvis] = useState(false), [partage, setPartage] = useState<'encours' | 'faite' | 'echec' | null>(null);

  // Les fichiers sont prêts AVANT le clic : Safari refuse le partage si le geste a expiré.
  useEffect(() => {
    if (!s) return; let vivant = true, url = '';
    (async () => {
      await preparer(s); await new Promise<void>((ok) => quandParti(ok)); await new Promise((ok) => setTimeout(ok, 30)); if (!vivant) return; const nom = `christmas-photobooth-${dateCourte(new Date())}`, transparent = s.canvas === 'alone';
      const image = await enBlob(exporter(s, ressources(photos)), transparent ? 'image/png' : 'image/jpeg', 0.93), fichiers = [new File([image], `${nom}.${transparent ? 'png' : 'jpg'}`, { type: image.type })];
      // un mot écrit sur une seule bande : on n'enregistre pas le dos vide de l'autre
      const ecrits = s.strips.some((b) => b.back.message);
      if (dos) for (const [i, b] of s.strips.entries()) { if (ecrits && !b.back.message) continue; const v = await enBlob(dessinerVerso(b, s.format, tampon, 1), 'image/jpeg', 0.9); fichiers.push(new File([v], `${nom}-${t('flip').toLowerCase().replaceAll(' ', '-')}-${i + 1}.jpg`, { type: v.type })); }
      if (!vivant) return; url = URL.createObjectURL(image); const i = new Image(); i.src = url; await i.decode().catch(() => {}); if (!vivant) return; setPret({ cle: s, url, fichiers, partageable: partageable(fichiers) });
    })().catch(() => { if (vivant) setEtat('echec'); });
    return () => { vivant = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
  }, [s, photos, dos, t, essai, tampon]);
  useEffect(() => { if (etat !== 'garde') return; const id = setTimeout(() => setEtat(null), 2500); return () => clearTimeout(id); }, [etat]);
  const { recommencer, demande } = useRecommencer(garder);
  // l'export prend parfois plus d'une seconde : d'ici là, la vue de l'atelier, dans la même boîte que l'image finale
  const montrer = useCallback((c: HTMLCanvasElement | null) => { const v = derniereVue.toile; if (c && v) c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height); }, []);
  if (!s) return null;
  const attente = !pret || pret.cle !== s;

  async function garder() {
    if (!pret || !(await garderFichiers(pret.fichiers))) return false; useStudio.setState({ sauvee: true }); setEtat('garde'); return true;
  }
  // téléphone : la feuille du système, image jointe. Ordinateur : elle ne propose presque aucun réseau, on copie l'image et on donne le choix
  function ouvrirPartage() {
    if (!pret) return; if (pret.partageable && matchMedia('(pointer: coarse)').matches) { void partager(); return; }
    setPartage('encours'); copierImage(pret.fichiers[0]).then(() => setPartage((p) => p && 'faite'), () => setPartage((p) => p && 'echec'));
  }
  async function partager() { if (!pret) return; try { await navigator.share({ files: pret.fichiers }); useStudio.setState({ sauvee: true }); } catch (e) { if ((e as Error).name !== 'AbortError') { await garder(); setEtat('appui'); } } }

  return (
    <Decor id="bg-1">
      <div className="fin">
        <div data-foyer className="fin-image">
          {!pret && derniereVue.scene === s && <canvas ref={montrer} aria-hidden width={toile(s)[0] / 2} height={toile(s)[1] / 2} className={s.canvas === 'alone' ? '' : OMBRE} />}
          {/* eslint-disable-next-line @next/next/no-img-element -- blob local, à garder d'un appui long */}
          {pret && <img src={pret.url} alt={t('composition')} className={`transition-opacity ${attente ? 'opacity-60' : ''} ${s.canvas === 'alone' ? '' : OMBRE}`} data-resultat />}
        </div>
        <div className="panneau panneau-fin">
          <div className="puces" role="group" aria-label={t('size')}>{([['9:16', 'sizeStory'], ['4:5', 'sizePost'], ['1:1', 'sizeSquare']] as const).map(([c, nom]) => <button key={c} type="button" className="puce" aria-pressed={s.canvas === c} onClick={() => modifier((x) => mettreEnPage(x, { canvas: c }))}>{t(nom)}</button>)}</div>
          <div className="grid w-full"><label className="bascule"><input type="checkbox" checked={s.signature} onChange={(e) => { const v = e.target.checked; modifier((x) => ({ ...x, signature: v })); }} />{t('signature')}</label><label className="bascule"><input type="checkbox" checked={dos} onChange={(e) => setDos(e.target.checked)} />{t('withBack')}</label></div>
          {(etat === 'echec' || etat === 'appui') && <p role="alert" className="text-center">{t(etat === 'echec' ? 'exportFailed' : 'holdToSave')}</p>}
          <div className="deux-boutons">
            {etat === 'echec' ? <Bouton onClick={() => { setEtat(null); setEssai((n) => n + 1); }}>{t('retry')}</Bouton> : <Bouton onClick={() => void garder()} occupe={attente}>{etat === 'garde' ? <><Check aria-hidden size={20} strokeWidth={2} />{t('saved')}</> : t('save')}</Bouton>}
            <Bouton variante="secondaire" onClick={ouvrirPartage} disabled={attente}>{t('share')}</Bouton>
          </div>
          <div className="flex items-center gap-3"><Bouton variante="discret" onClick={() => recommencer()}>{t('takeMore')}</Bouton><Bouton variante="discret" onClick={() => setAvis(true)}>{t('feedback')}</Bouton></div>
          <p role="status" className="sr-only">{etat === 'garde' ? t('saved') : attente ? t('preparing') : ''}</p>
        </div>
      </div>
      {demande}
      {avis && <Coulisses depart="feedback" surFermer={() => setAvis(false)} />}
      {partage && <Partager copie={partage} surGarder={() => void garder()} surAutre={pret?.partageable ? () => void partager() : undefined} surFermer={() => setPartage(null)} />}
    </Decor>
  );
}
