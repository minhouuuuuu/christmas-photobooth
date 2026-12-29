'use client';
import { ArrowLeft, CircleQuestionMark, Gift, Image as ImageIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { ChooseBackground } from '@/components/PickBackground';
import { Credit } from '@/components/Credit';
import { ImportedBackground } from '@/components/Backdrop';
import { Grain } from '@/components/Grain';
import { Petals } from '@/components/Petals';
import { alreadySeen, Prelude } from '@/components/Prelude';
import { Settings } from '@/components/Settings';
import { Painting } from '@/components/Painting';
import { APP_NAME } from '@/config';
import { unlockAudio } from '@/lib/audio/engine';
import { decode, useGift } from '@/lib/gift';
import { useSettled } from '@/lib/i18n/Languages';
import { awaitedLink, quit, useDuo } from '@/lib/distance/duo';
import { readLink, type Link } from '@/lib/distance/link';
import { goTo, connectHistory, useMachine } from '@/lib/stages';
import { homeBackground, useBackgrounds } from '@/lib/backgrounds';
import { PAINTINGS, type PaintingId } from '@/lib/paintings';
import { usePreferences } from '@/lib/preferences';
import { Booth, type BoothRef } from './booth/Booth';
import type { Geometry } from './booth/geometry';
import { nextCamera, classify, openCamera, type CaptureSource, type CameraError } from './capture/camera';
import { CameraPanel } from './capture/CameraPanel';
import { Studio } from './capture/Studio';
import { GiftSheet } from './dedication/GiftSheet';
import { ReturnNotice } from './distance/ReturnNotice';
import { Editor } from './decorate/Editor';
import { Finish } from './finish/Finish';
import { Machine } from './print/Machine';
import { importPhotos as putAwayPhotos } from './review/importPhotos';
import { Board } from './review/Board';
import { allTaken, useStudio, empty } from '@/lib/studio';

const Backstage = dynamic(() => import('./about/Backstage').then((m) => m.Backstage)), Distance = dynamic(() => import('./distance/Distance').then((m) => m.Distance));
type Layer = { key: string; url?: string };

export function Experience() {
  const t = useTranslations();
  const stage = useMachine((s) => s.stage);
  const painting = usePreferences((s) => s.painting), own = useBackgrounds(homeBackground);
  // the old backdrop stays underneath while the new one appears
  const decor: Layer = own ? { key: own.id, url: own.url } : { key: painting }, [layers, setLayers] = useState<Layer[]>([decor]);
  if (layers[layers.length - 1].key !== decor.key) setLayers([layers[layers.length - 1], decor]);
  // the preloader makes way once the displayed painting and the booth are painted
  const [painted, setPainted] = useState<string | null>(null), [boothReady, setBoothReady] = useState(false), [open, setOpen] = useState(alreadySeen), soft = open ? 'soft-in' : 'opacity-0';
  const boothPainted = useCallback(() => setBoothReady(true), []), raise = useCallback(() => setOpen(true), []), paintingPainted = useCallback(() => setPainted(decor.key), [decor.key]);
  const settled = useSettled();
  const [sheet, setSheet] = useState<'background' | 'help' | null>(null);
  const duo = useDuo((s) => s.duo), [distance, setDistance] = useState<Link | 'choice' | 'send' | null>(null), [expected, setExpected] = useState(false);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const [camera, setCamera] = useState<CaptureSource | null>(null);
  const [busy, setBusy] = useState<'camera' | 'photos' | null>(null), [refusals, setRefusals] = useState(0);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<CameraError | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const face = useStudio((s) => s.face), film = useStudio((s) => s.film);
  const booth = useRef<BoothRef>(null), source = useRef<CaptureSource | null>(null), importPhotos = useRef<HTMLInputElement>(null);
  const running = useRef(false), inside = useRef(false);
  const art = PAINTINGS[painting];
  const gift = useGift((s) => s.gift), [giving, setGiving] = useState(false), sign = gift ? t('giftSign', { name: gift.name }) : APP_NAME;

  const applyCamera = useCallback((s: CaptureSource | null) => { if (source.current !== s) source.current?.close(); source.current = s; setCamera(s); }, []);

  const startCamera = useCallback(async () => {
    applyCamera(null);                                     // some phones only open one camera at a time
    const { face, device } = useStudio.getState(); applyCamera(await openCamera(face, () => { applyCamera(null); setError('lost'); }, device));
  }, [applyCamera]);

  const enter = useCallback(async () => {
    if (running.current) return;
    running.current = true; setBusy('camera'); setError(null); setNote(null); unlockAudio();
    try {
      await startCamera();
      if (useMachine.getState().stage !== 'booth') goTo('booth');
      if (!inside.current) { inside.current = true; setMoving(true); await booth.current?.enter(); }
    } catch (e) {
      applyCamera(null); setError(classify(e)); setRefusals((n) => n + 1);
      if (useMachine.getState().stage === 'booth' && !inside.current) history.back();
    } finally { running.current = false; setBusy(null); setMoving(false); }
  }, [startCamera, applyCamera]);

  useEffect(() => connectHistory(), []);
  // the gift link: read on opening, and again if another one is pasted in the same tab
  useEffect(() => {
    const read = () => { const c = decode(location.hash); useGift.setState({ gift: c }); if (c) usePreferences.getState().change({ painting: c.painting, chosen: true }); };
    const startCamera = () => { read(); setDistance(readLink(location.hash)); setExpected(!!awaitedLink()); };
    startCamera(); addEventListener('hashchange', startCamera); return () => removeEventListener('hashchange', startCamera);
  }, []);
  useEffect(() => useMachine.subscribe(({ stage: e }) => {
    if (e === 'home' && inside.current) {
      inside.current = false; setError(null); setMoving(true);
      void booth.current?.leave().then(() => { if (!inside.current) { applyCamera(null); setMoving(false); } });
    } else if (e === 'booth' && !source.current) void enter();       // back, or the “next” button
    else if (e === 'print') applyCamera(null);
    if (e !== 'home' && e !== 'booth' && !allTaken(useStudio.getState().photos, useStudio.getState().format)) queueMicrotask(() => useMachine.getState().put('home'));
    // going back home only erases what is already saved
    if (e === 'home' && useStudio.getState().saved) { empty(); quit(); }
    if (e === 'home') setExpected(!!awaitedLink());
  }), [enter, applyCamera]);
  // front, rear or next camera: the stream is reopened without leaving the booth
  const changeCamera = useCallback(async () => {
    const s = source.current, { face, update } = useStudio.getState(); if (!s || running.current) return true;
    const x = await nextCamera(s.stream, face).catch(() => null); if (!x) return false;
    running.current = true; update(x); try { await startCamera(); } catch (e) { applyCamera(null); setError(classify(e)); } finally { running.current = false; } return true;
  }, [startCamera, applyCamera]);
  useEffect(() => () => source.current?.close(), []);

  async function receive(f: File[]) {
    if (!f.length) return;
    setBusy('photos'); unlockAudio(); quit();
    const { loaded, failed, kept } = await putAwayPhotos(f, stage !== 'home');
    setBusy(null); setNote([failed && t('importFailed', { n: failed }), loaded > kept && t('importExtra', { n: kept })].filter(Boolean).join('. ') || null);
    if (loaded) { setError(null); goTo('review'); }
  }
  // a distance session already under way is resumed; without photos, “enter” means alone
  const alone = () => { if (useDuo.getState().duo && !useStudio.getState().photos.some(Boolean)) { quit(); empty(); } void enter(); };
  const home = stage === 'home' && !moving;

  return (
    <main data-stage={stage} className="relative h-svh overflow-hidden bg-ink" style={{ '--accent': art.accent } as React.CSSProperties}>
      <h1 className="sr-only">{sign}</h1>
      {layers.map((c, i) => { const entering = i ? 'painting-fade' : ''; return c.url ? <ImportedBackground key={c.key} url={c.url} className={entering} /> : <Painting key={c.key} id={c.key as PaintingId} className={entering} onReady={c.key === decor.key ? paintingPainted : undefined} />; })}
      {(stage === 'home' || stage === 'booth') && <Petals plan="background" active={home && open} />}
      <Booth ref={booth} stream={camera?.stream ?? null} mirror={face === 'user'} half={duo && duo.role !== 'done' ? duo.side : null} film={film} sign={sign} active={stage === 'home' || stage === 'booth'} onGeometry={setGeo} onReady={boothPainted} />
      <Grain hole={stage === 'booth' && !moving && geo ? { x: geo.target.x + geo.target.e, y: geo.target.y + geo.target.e, w: geo.target.w - 2 * geo.target.e, h: geo.target.h - 2 * geo.target.e } : undefined} />

      {(stage === 'home' || stage === 'booth') && <Petals plan="front" active={home && open} />}
      {home && geo && (
        <div data-focus className={`absolute flex -translate-x-1/2 flex-col items-center gap-2 ${soft}`} style={{ left: geo.button.x, top: geo.button.y }}>
          <div className="grid gap-2"><Button variant="inverse" busy={busy !== null} onClick={alone}>{t('enter')}</Button><Button variant="paper" className="!px-5" onClick={() => setDistance('choice')}>{t(expected ? 'apartPending' : 'apart')}</Button></div>
          <Button variant="quiet" className="on-dark shaded-text" onClick={() => importPhotos.current?.click()}>{t('upload')}</Button>
          {busy === 'camera' && <p role="status" className="tag late">{t('camAsk')}</p>}
          {note && <p role="alert" className="tag">{note}</p>}
          {gift?.message && <p className="tag text-center">{t('giftHint')}</p>}
          <input ref={importPhotos} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={(e) => { void receive([...(e.target.files ?? [])]); e.target.value = ''; }} />
        </div>
      )}

      {stage === 'review' && <Board note={note} onSend={() => setDistance('send')} />}
      {stage === 'print' && <Machine />}
      {stage === 'decorate' && <Editor />}
      {stage === 'finish' && <Finish />}

      <div className={`fixed-settings absolute right-[max(12px,env(safe-area-inset-right))] top-[max(12px,env(safe-area-inset-top))] ${soft}`}><Settings /></div>

      {home && <button type="button" onClick={() => setGiving(true)} className={`tag tag-action absolute left-[max(12px,env(safe-area-inset-left))] top-[max(12px,env(safe-area-inset-top))] ${soft}`}><Gift aria-hidden size={16} strokeWidth={1.5} />{t('gift')}</button>}
      {giving && <GiftSheet painting={painting} onClose={() => setGiving(false)} />}

      {distance && open && <Distance key={typeof distance === 'string' ? distance : distance.id} initial={distance} onEnter={enter} onView={() => goTo('review')} onClose={() => { setDistance(null); setExpected(!!awaitedLink()); }} />}
      {stage !== 'home' && stage !== 'booth' && <ReturnNotice />}

      {sheet === 'background' && <ChooseBackground onClose={() => setSheet(null)} />}
      {sheet === 'help' && <Backstage initial="help" onClose={() => setSheet(null)} />}

      {home && (
        <footer className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:p-4 ${soft}`}>
          <div className="flex shrink-0 items-end gap-2 max-sm:w-full max-sm:items-center max-sm:justify-between">
            <Credit className="flex min-h-11 items-center gap-1 whitespace-nowrap" />
            <button type="button" onClick={() => setSheet('help')} aria-label={t('help')} title={t('help')} className="tag tag-action !px-0 sm:!px-4"><CircleQuestionMark aria-hidden size={18} strokeWidth={1.5} /><span className="max-sm:hidden">{t('help')}</span></button>
            <button type="button" onClick={() => setSheet('background')} className="tag tag-action whitespace-nowrap"><ImageIcon aria-hidden size={16} strokeWidth={1.5} />{t('swapPainting')}</button>
          </div>
          {!own && <p className="tag flex min-h-11 max-w-80 items-center lg:max-w-100 max-sm:hidden"><span>{art.artist}, <i>{art.title}</i>, {art.date}</span></p>}
        </footer>
      )}

      {stage !== 'home' && !moving && (
        <button type="button" aria-label={t('back')} onClick={() => history.back()} className="fixed-back tag tag-action absolute left-[max(12px,env(safe-area-inset-left))] top-[max(12px,env(safe-area-inset-top))] !p-0"><ArrowLeft aria-hidden size={20} strokeWidth={1.5} /></button>
      )}
      {stage === 'booth' && !moving && geo && (
        <>
          <Studio geo={geo} ready={camera !== null} take={() => booth.current?.shoot() ?? null} glimpse={() => booth.current?.glimpse() ?? null} changeCamera={changeCamera} />
        </>
      )}

      {error && <CameraPanel error={error} insist={refusals > 1} onRetry={enter} onFiles={receive} onClose={() => setError(null)} />}
      <Prelude ready={settled && boothReady && (own !== null || painted === decor.key)} onLeave={raise} />
    </main>
  );
}
