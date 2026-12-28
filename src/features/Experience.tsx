'use client';
import { ArrowLeft, CircleQuestionMark, Gift, Image as Peinture } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { ChoisirFond } from '@/components/ChoisirFond';
import { Credit } from '@/components/Credit';
import { FondImporte } from '@/components/Decor';
import { Grain } from '@/components/Grain';
import { Petales } from '@/components/Petales';
import { dejaVu, Prelude } from '@/components/Prelude';
import { Reglages } from '@/components/Reglages';
import { Tableau } from '@/components/Tableau';
import { APP_NAME } from '@/config';
import { debloquerAudio } from '@/lib/audio/moteur';
import { decoder, useCadeau } from '@/lib/cadeau';
import { lienAttendu, quitter, useDuo } from '@/lib/distance/duo';
import { lireLien, type Lien } from '@/lib/distance/lien';
import { aller, brancherHistorique, useMachine } from '@/lib/etapes';
import { fondAccueil, useFonds } from '@/lib/fonds';
import { TABLEAUX, type TableauId } from '@/lib/paintings';
import { usePreferences } from '@/lib/preferences';
import { Cabine, type CabineRef } from './booth/Cabine';
import type { Geometrie } from './booth/geometrie';
import { cameraSuivante, classer, ouvrirCamera, type CaptureSource, type ErreurCamera } from './capture/camera';
import { PanneauCamera } from './capture/PanneauCamera';
import { Studio } from './capture/Studio';
import { Offrir } from './dedication/Offrir';
import { Retour } from './distance/Retour';
import { Atelier } from './decorate/Atelier';
import { Fin } from './finish/Fin';
import { Machine } from './print/Machine';
import { importer as rangerPhotos } from './review/importer';
import { Planche } from './review/Planche';
import { completes, useStudio, vider } from '@/lib/studio';

const Coulisses = dynamic(() => import('./about/Coulisses').then((m) => m.Coulisses)), Distance = dynamic(() => import('./distance/Distance').then((m) => m.Distance));
type Couche = { cle: string; url?: string };

export function Experience() {
  const t = useTranslations();
  const etape = useMachine((s) => s.etape);
  const tableau = usePreferences((s) => s.tableau), perso = useFonds(fondAccueil);
  // l'ancien décor reste dessous pendant que le nouveau apparaît
  const decor: Couche = perso ? { cle: perso.id, url: perso.url } : { cle: tableau }, [couches, setCouches] = useState<Couche[]>([decor]);
  if (couches[couches.length - 1].cle !== decor.cle) setCouches([couches[couches.length - 1], decor]);
  // le préchargement laisse la place quand le tableau affiché et la cabine sont peints
  const [peint, setPeint] = useState<string | null>(null), [cabinePrete, setCabinePrete] = useState(false), [ouvert, setOuvert] = useState(dejaVu), douce = ouvert ? 'entree-douce' : 'opacity-0';
  const cabinePeinte = useCallback(() => setCabinePrete(true), []), lever = useCallback(() => setOuvert(true), []), tableauPeint = useCallback(() => setPeint(decor.cle), [decor.cle]);
  const [feuille, setFeuille] = useState<'fond' | 'aide' | null>(null);
  const duo = useDuo((s) => s.duo), [distance, setDistance] = useState<Lien | 'choix' | 'envoi' | null>(null), [attendu, setAttendu] = useState(false);
  const [geo, setGeo] = useState<Geometrie | null>(null);
  const [camera, setCamera] = useState<CaptureSource | null>(null);
  const [occupe, setOccupe] = useState<'camera' | 'photos' | null>(null), [refus, setRefus] = useState(0);
  const [enMouvement, setEnMouvement] = useState(false);
  const [erreur, setErreur] = useState<ErreurCamera | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const face = useStudio((s) => s.face), film = useStudio((s) => s.film);
  const cabine = useRef<CabineRef>(null), source = useRef<CaptureSource | null>(null), importer = useRef<HTMLInputElement>(null);
  const enCours = useRef(false), dedans = useRef(false);
  const art = TABLEAUX[tableau];
  const cadeau = useCadeau((s) => s.cadeau), [offrir, setOffrir] = useState(false), enseigne = cadeau ? t('giftSign', { nom: cadeau.nom }) : APP_NAME;

  const poserCamera = useCallback((s: CaptureSource | null) => { if (source.current !== s) source.current?.fermer(); source.current = s; setCamera(s); }, []);

  const ouvrir = useCallback(async () => {
    poserCamera(null);                                     // certains téléphones n'ouvrent qu'une caméra à la fois
    const { face, appareil } = useStudio.getState(); poserCamera(await ouvrirCamera(face, () => { poserCamera(null); setErreur('coupee'); }, appareil));
  }, [poserCamera]);

  const entrer = useCallback(async () => {
    if (enCours.current) return;
    enCours.current = true; setOccupe('camera'); setErreur(null); setNote(null); debloquerAudio();
    try {
      await ouvrir();
      if (useMachine.getState().etape !== 'booth') aller('booth');
      if (!dedans.current) { dedans.current = true; setEnMouvement(true); await cabine.current?.entrer(); }
    } catch (e) {
      poserCamera(null); setErreur(classer(e)); setRefus((n) => n + 1);
      if (useMachine.getState().etape === 'booth' && !dedans.current) history.back();
    } finally { enCours.current = false; setOccupe(null); setEnMouvement(false); }
  }, [ouvrir, poserCamera]);

  useEffect(() => brancherHistorique(), []);
  // le lien cadeau : lu à l'ouverture, et si on en colle un autre dans le même onglet
  useEffect(() => {
    const lire = () => { const c = decoder(location.hash); useCadeau.setState({ cadeau: c }); if (c) usePreferences.getState().changer({ tableau: c.tableau, choisi: true }); };
    const ouvrir = () => { lire(); setDistance(lireLien(location.hash)); setAttendu(!!lienAttendu()); };
    ouvrir(); addEventListener('hashchange', ouvrir); return () => removeEventListener('hashchange', ouvrir);
  }, []);
  useEffect(() => useMachine.subscribe(({ etape: e }) => {
    if (e === 'home' && dedans.current) {
      dedans.current = false; setErreur(null); setEnMouvement(true);
      void cabine.current?.sortir().then(() => { if (!dedans.current) { poserCamera(null); setEnMouvement(false); } });
    } else if (e === 'booth' && !source.current) void entrer();       // retour, ou bouton « suivant »
    else if (e === 'print') poserCamera(null);
    if (e !== 'home' && e !== 'booth' && !completes(useStudio.getState().photos, useStudio.getState().format)) queueMicrotask(() => useMachine.getState().poser('home'));
    // revenir à l'accueil n'efface que ce qui est déjà enregistré
    if (e === 'home' && useStudio.getState().sauvee) { vider(); quitter(); }
    if (e === 'home') setAttendu(!!lienAttendu());
  }), [entrer, poserCamera]);
  // caméra avant, arrière ou suivante : on rouvre le flux sans quitter la cabine
  const changerCamera = useCallback(async () => {
    const s = source.current, { face, regler } = useStudio.getState(); if (!s || enCours.current) return true;
    const x = await cameraSuivante(s.flux, face).catch(() => null); if (!x) return false;
    enCours.current = true; regler(x); try { await ouvrir(); } catch (e) { poserCamera(null); setErreur(classer(e)); } finally { enCours.current = false; } return true;
  }, [ouvrir, poserCamera]);
  useEffect(() => () => source.current?.fermer(), []);

  async function recevoir(f: File[]) {
    if (!f.length) return;
    setOccupe('photos'); debloquerAudio(); quitter();
    const { lues, ratees, gardees } = await rangerPhotos(f, etape !== 'home');
    setOccupe(null); setNote([ratees && t('importFailed', { n: ratees }), lues > gardees && t('importExtra', { n: gardees })].filter(Boolean).join('. ') || null);
    if (lues) { setErreur(null); aller('review'); }
  }
  // une séance à distance déjà commencée se reprend ; sans photo, « entrer » veut dire seul
  const seul = () => { if (useDuo.getState().duo && !useStudio.getState().photos.some(Boolean)) { quitter(); vider(); } void entrer(); };
  const accueil = etape === 'home' && !enMouvement;

  return (
    <main data-etape={etape} className="relative h-svh overflow-hidden bg-encre" style={{ '--accent': art.accent } as React.CSSProperties}>
      <h1 className="sr-only">{enseigne}</h1>
      {couches.map((c, i) => { const entre = i ? 'fondu-tableau' : ''; return c.url ? <FondImporte key={c.cle} url={c.url} className={entre} /> : <Tableau key={c.cle} id={c.cle as TableauId} className={entre} surPret={c.cle === decor.cle ? tableauPeint : undefined} />; })}
      {(etape === 'home' || etape === 'booth') && <Petales plan="fond" actif={accueil && ouvert} />}
      <Cabine ref={cabine} flux={camera?.flux ?? null} miroir={face === 'user'} moitie={duo && duo.role !== 'fini' ? duo.cote : null} film={film} enseigne={enseigne} actif={etape === 'home' || etape === 'booth'} surGeometrie={setGeo} surPret={cabinePeinte} />
      <Grain trou={etape === 'booth' && !enMouvement && geo ? { x: geo.cible.x + geo.cible.e, y: geo.cible.y + geo.cible.e, w: geo.cible.w - 2 * geo.cible.e, h: geo.cible.h - 2 * geo.cible.e } : undefined} />

      {(etape === 'home' || etape === 'booth') && <Petales plan="devant" actif={accueil && ouvert} />}
      {accueil && geo && (
        <div data-foyer className={`absolute flex -translate-x-1/2 flex-col items-center gap-2 ${douce}`} style={{ left: geo.bouton.x, top: geo.bouton.y }}>
          <div className="grid gap-2"><Bouton variante="inverse" occupe={occupe !== null} onClick={seul}>{t('enter')}</Bouton><Bouton variante="papier" className="!px-5" onClick={() => setDistance('choix')}>{t(attendu ? 'apartPending' : 'apart')}</Bouton></div>
          <Bouton variante="discret" className="sur-sombre ombre-texte" onClick={() => importer.current?.click()}>{t('upload')}</Bouton>
          {occupe === 'camera' && <p role="status" className="etiquette tarde">{t('camAsk')}</p>}
          {note && <p role="alert" className="etiquette">{note}</p>}
          {cadeau?.message && <p className="etiquette text-center">{t('giftHint')}</p>}
          <input ref={importer} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={(e) => { void recevoir([...(e.target.files ?? [])]); e.target.value = ''; }} />
        </div>
      )}

      {etape === 'review' && <Planche note={note} surEnvoyer={() => setDistance('envoi')} />}
      {etape === 'print' && <Machine />}
      {etape === 'decorate' && <Atelier />}
      {etape === 'finish' && <Fin />}

      <div className={`fixe-reglages absolute right-[max(12px,env(safe-area-inset-right))] top-[max(12px,env(safe-area-inset-top))] ${douce}`}><Reglages /></div>

      {accueil && <button type="button" onClick={() => setOffrir(true)} className={`etiquette etiquette-action absolute left-[max(12px,env(safe-area-inset-left))] top-[max(12px,env(safe-area-inset-top))] ${douce}`}><Gift aria-hidden size={16} strokeWidth={1.5} />{t('gift')}</button>}
      {offrir && <Offrir tableau={tableau} surFermer={() => setOffrir(false)} />}

      {distance && ouvert && <Distance key={typeof distance === 'string' ? distance : distance.id} depart={distance} surEntrer={entrer} surVoir={() => aller('review')} surFermer={() => { setDistance(null); setAttendu(!!lienAttendu()); }} />}
      {etape !== 'home' && etape !== 'booth' && <Retour />}

      {feuille === 'fond' && <ChoisirFond surFermer={() => setFeuille(null)} />}
      {feuille === 'aide' && <Coulisses depart="help" surFermer={() => setFeuille(null)} />}

      {accueil && (
        <footer className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:p-4 ${douce}`}>
          <div className="flex shrink-0 items-end gap-2 max-sm:w-full max-sm:items-center max-sm:justify-between">
            <Credit className="flex min-h-11 items-center gap-1 whitespace-nowrap" />
            <button type="button" onClick={() => setFeuille('aide')} aria-label={t('help')} title={t('help')} className="etiquette etiquette-action !px-0 sm:!px-4"><CircleQuestionMark aria-hidden size={18} strokeWidth={1.5} /><span className="max-sm:hidden">{t('help')}</span></button>
            <button type="button" onClick={() => setFeuille('fond')} className="etiquette etiquette-action whitespace-nowrap"><Peinture aria-hidden size={16} strokeWidth={1.5} />{t('swapPainting')}</button>
          </div>
          {!perso && <p className="etiquette flex min-h-11 max-w-80 items-center lg:max-w-100 max-sm:hidden"><span>{art.artiste}, <i>{art.titre}</i>, {art.date}</span></p>}
        </footer>
      )}

      {etape !== 'home' && !enMouvement && (
        <button type="button" aria-label={t('back')} onClick={() => history.back()} className="fixe-retour etiquette etiquette-action absolute left-[max(12px,env(safe-area-inset-left))] top-[max(12px,env(safe-area-inset-top))] !p-0"><ArrowLeft aria-hidden size={20} strokeWidth={1.5} /></button>
      )}
      {etape === 'booth' && !enMouvement && geo && (
        <>
          <Studio geo={geo} pret={camera !== null} prendre={() => cabine.current?.photographier() ?? null} apercevoir={() => cabine.current?.apercevoir() ?? null} changerCamera={changerCamera} />
        </>
      )}

      {erreur && <PanneauCamera erreur={erreur} insiste={refus > 1} surReessai={entrer} surFichiers={recevoir} surFermer={() => setErreur(null)} />}
      <Prelude pret={cabinePrete && (perso !== null || peint === decor.cle)} surDepart={lever} />
    </main>
  );
}
