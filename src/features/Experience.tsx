'use client';
import { ArrowLeft, Gift, Image as Peinture } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Credit } from '@/components/Credit';
import { Grain } from '@/components/Grain';
import { Reglages } from '@/components/Reglages';
import { Tableau } from '@/components/Tableau';
import { APP_NAME } from '@/config';
import { debloquerAudio } from '@/lib/audio/moteur';
import { decoder, useCadeau } from '@/lib/cadeau';
import { aller, brancherHistorique, useMachine } from '@/lib/etapes';
import { suivant, TABLEAUX, type TableauId } from '@/lib/paintings';
import { usePreferences } from '@/lib/preferences';
import { Cabine, type CabineRef } from './booth/Cabine';
import type { Geometrie } from './booth/geometrie';
import { classer, ouvrirCamera, type CaptureSource, type ErreurCamera } from './capture/camera';
import { PanneauCamera } from './capture/PanneauCamera';
import { Studio } from './capture/Studio';
import { Offrir } from './dedication/Offrir';
import { Atelier } from './decorate/Atelier';
import { Fin } from './finish/Fin';
import { Machine } from './print/Machine';
import { importer as rangerPhotos } from './review/importer';
import { Planche } from './review/Planche';
import { completes, useStudio, vider } from '@/lib/studio';

export function Experience() {
  const t = useTranslations();
  const etape = useMachine((s) => s.etape);
  const { tableau, changer } = usePreferences();
  const [precedent, setPrecedent] = useState<TableauId | null>(null);
  const [geo, setGeo] = useState<Geometrie | null>(null);
  const [camera, setCamera] = useState<CaptureSource | null>(null);
  const [occupe, setOccupe] = useState(false);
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
    poserCamera(await ouvrirCamera(useStudio.getState().face, () => { poserCamera(null); setErreur('coupee'); }));
  }, [poserCamera]);

  const entrer = useCallback(async () => {
    if (enCours.current) return;
    enCours.current = true; setOccupe(true); setErreur(null); setNote(null); debloquerAudio();
    try {
      await ouvrir();
      if (useMachine.getState().etape !== 'booth') aller('booth');
      if (!dedans.current) { dedans.current = true; setEnMouvement(true); await cabine.current?.entrer(); }
    } catch (e) {
      poserCamera(null); setErreur(classer(e));
      if (useMachine.getState().etape === 'booth' && !dedans.current) history.back();
    } finally { enCours.current = false; setOccupe(false); setEnMouvement(false); }
  }, [ouvrir, poserCamera]);

  useEffect(() => brancherHistorique(), []);
  // le lien cadeau : lu à l'ouverture, et si on en colle un autre dans le même onglet
  useEffect(() => {
    const lire = () => { const c = decoder(location.hash); useCadeau.setState({ cadeau: c }); if (c) usePreferences.getState().changer({ tableau: c.tableau }); };
    lire(); addEventListener('hashchange', lire); return () => removeEventListener('hashchange', lire);
  }, []);
  useEffect(() => useMachine.subscribe(({ etape: e }) => {
    if (e === 'home' && dedans.current) {
      dedans.current = false; setErreur(null); setEnMouvement(true);
      void cabine.current?.sortir().then(() => { if (!dedans.current) { poserCamera(null); setEnMouvement(false); } });
    } else if (e === 'booth' && !source.current) void entrer();       // retour, ou bouton « suivant »
    else if (e === 'print') poserCamera(null);
    if (e !== 'home' && e !== 'booth' && !completes(useStudio.getState().photos, useStudio.getState().format)) queueMicrotask(() => useMachine.getState().poser('home'));
    if (e === 'home') vider();
  }), [entrer, poserCamera]);
  // caméra avant ou arrière : on rouvre le flux sans quitter la cabine
  const faceOuverte = useRef(face);
  useEffect(() => {
    if (faceOuverte.current === face) return; faceOuverte.current = face;
    if (source.current) ouvrir().catch((e) => { poserCamera(null); setErreur(classer(e)); });
  }, [face, ouvrir, poserCamera]);
  useEffect(() => () => source.current?.fermer(), []);

  function changerTableau() {
    setPrecedent(tableau); changer({ tableau: suivant(tableau) });
  }
  async function recevoir(f: File[]) {
    if (!f.length) return;
    setOccupe(true); debloquerAudio();
    const { lues, ratees, gardees } = await rangerPhotos(f);
    setOccupe(false); setNote([ratees && t('importFailed', { n: ratees }), lues > gardees && t('importExtra', { n: gardees })].filter(Boolean).join('. ') || null);
    if (lues) { setErreur(null); aller('review'); }
  }
  const accueil = etape === 'home' && !enMouvement;

  return (
    <main data-etape={etape} className="relative h-svh overflow-hidden bg-encre" style={{ '--accent': art.accent } as React.CSSProperties}>
      <h1 className="sr-only">{enseigne}</h1>
      {precedent && <Tableau key={`${precedent}-avant`} id={precedent} />}
      <Tableau key={tableau} id={tableau} className={precedent ? 'fondu-tableau' : ''} />
      <Cabine ref={cabine} flux={camera?.flux ?? null} miroir={face === 'user'} film={film} enseigne={enseigne} actif={etape === 'home' || etape === 'booth'} surGeometrie={setGeo} />
      <Grain trou={etape === 'booth' && !enMouvement && geo ? { x: geo.cible.x + geo.cible.e, y: geo.cible.y + geo.cible.e, w: geo.cible.w - 2 * geo.cible.e, h: geo.cible.h - 2 * geo.cible.e } : undefined} />

      {accueil && geo && (
        <div className="absolute flex -translate-x-1/2 flex-col items-center gap-2" style={{ left: geo.bouton.x, top: geo.bouton.y }}>
          <Bouton variante="inverse" occupe={occupe} onClick={entrer}>{t('enter')}</Bouton>
          <Bouton variante="discret" className="sur-sombre ombre-texte" onClick={() => importer.current?.click()}>{t('upload')}</Bouton>
          {note && <p role="alert" className="etiquette">{note}</p>}
          <input ref={importer} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={(e) => { void recevoir([...(e.target.files ?? [])]); e.target.value = ''; }} />
        </div>
      )}

      {etape === 'review' && <Planche note={note} />}
      {etape === 'print' && <Machine />}
      {etape === 'decorate' && <Atelier />}
      {etape === 'finish' && <Fin />}

      <div className="absolute right-[max(12px,env(safe-area-inset-right))] top-[max(12px,env(safe-area-inset-top))]"><Reglages /></div>

      {accueil && <button type="button" onClick={() => setOffrir(true)} className="etiquette etiquette-action absolute left-[max(12px,env(safe-area-inset-left))] top-[max(12px,env(safe-area-inset-top))]"><Gift aria-hidden size={16} strokeWidth={1.5} />{t('gift')}</button>}
      {offrir && <Offrir tableau={tableau} surFermer={() => setOffrir(false)} />}

      {accueil && (
        <footer className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:p-4">
          <div className="flex items-end gap-2 max-sm:w-full max-sm:items-center max-sm:justify-between">
            <Credit className="flex min-h-11 items-center gap-1" />
            <button type="button" onClick={changerTableau} className="etiquette etiquette-action"><Peinture aria-hidden size={16} strokeWidth={1.5} />{t('swapPainting')}</button>
          </div>
          <p className="cartel etiquette flex min-h-11 max-w-88 items-center max-sm:hidden"><span>{art.artiste}, <i>{art.titre}</i>, {art.date}</span></p>
        </footer>
      )}

      {etape !== 'home' && !enMouvement && (
        <button type="button" aria-label={t('back')} onClick={() => history.back()} className="etiquette etiquette-action absolute left-[max(12px,env(safe-area-inset-left))] top-[max(12px,env(safe-area-inset-top))] !p-0"><ArrowLeft aria-hidden size={20} strokeWidth={1.5} /></button>
      )}
      {etape === 'booth' && !enMouvement && geo && (
        <>
          <Studio geo={geo} pret={camera !== null} prendre={() => cabine.current?.photographier() ?? null} />
        </>
      )}

      {erreur && <PanneauCamera erreur={erreur} surReessai={entrer} surFichiers={recevoir} surFermer={() => setErreur(null)} />}
    </main>
  );
}
