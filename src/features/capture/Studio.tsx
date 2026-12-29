'use client';
import { ImageUp, Square, SwitchCamera } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { StartOver } from '@/components/StartOver';
import { audio, unlockAudio } from '@/lib/audio/engine';
import { ownTrack, mainTrack } from '@/lib/audio/tracks';
import { MUSIC } from '@/config';
import { loadLyrics, verseAt } from '@/lib/audio/lyrics';
import { cropStyle } from '@/lib/crop';
import { goTo } from '@/lib/stages';
import { printPhoto } from '@/lib/film/film';
import { completeHalf, useDuo } from '@/lib/distance/duo';
import { FILM_IDS, FILMS, setting, type FilmId } from '@/lib/film/presets';
import { FORMATS, count, type FormatId } from '@/lib/scene/formats';
import { LANGS, type Lang } from '@/lib/preferences';
import { allTaken, newPhoto, replace, useStudio, empty } from '@/lib/studio';
import { record } from '@/lib/timelapse/clips';
import type { Geometry } from '../booth/geometry';
import { Sketch } from './Sketch';
import { OtherHalf } from './OtherHalf';
import { References } from './References';
import { Shutter, type ShutterRef } from './Shutter';
import { otherPose, choosePoses, GUIDES, type Guide, type Pose } from './poses';
import { play, freePlan, musicPlan } from './session';

type Props = { geo: Geometry; ready: boolean; take: () => HTMLCanvasElement | null; /** The same image, small, for the timelapse. */ glimpse: () => HTMLCanvasElement | null; /** Switches to the next camera. False if there is only one. */ changeCamera: () => Promise<boolean> };
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

export function Studio({ geo, ready, take, glimpse, changeCamera }: Props) {
  const t = useTranslations(), lang = useLocale();
  const s = useStudio();
  const [state, setState] = useState<'idle' | 'loading' | 'session'>('idle');
  const [poses, setPoses] = useState<(Pose | null)[]>([]);
  const [slots, setSlots] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const [digit, setDigit] = useState(0);
  const duo = useDuo((d) => d.duo);
  const [musicError, setMusicError] = useState(false);
  const [verse, setVerse] = useState<string | null>(null);      // null: no lyrics for this session
  const [references, setReferences] = useState(false), [single, setSingle] = useState(false);      // alone: this device only has one camera
  const flower = useRef<ShutterRef>(null), segments = useRef<HTMLDivElement>(null), flash = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLCanvasElement>(null), file = useRef<HTMLInputElement>(null), stopRef = useRef<(() => void) | null>(null);
  const v = geo.target, glass = { left: v.x + v.e, top: v.y + v.e, width: v.w - 2 * v.e, height: v.h - 2 * v.e };
  const square = FORMATS[s.format].photo[0] === FORMATS[s.format].photo[1];
  const taken = s.photos.filter(Boolean).length, underway = s.targets === null && taken > 0 && taken < count(s.format);
  const kept = s.targets === null && allTaken(s.photos, s.format);      // we came back: the photos are waiting
  const resuming = s.targets !== null, choice = s.mode === 'free' ? 'free' : s.track ? 'own' : 'music';

  // right after “stop”, the same place changes role: a double tap used to open something else
  const stoppedAt = useRef(-Infinity);
  function stop() {
    stoppedAt.current = performance.now();
    stopRef.current?.(); stopRef.current = null; setState('idle'); setDigit(0); flower.current?.close(0);
    if (preview.current) preview.current.style.opacity = '0';
    if (flash.current) flash.current.style.opacity = '0';
  }
  useEffect(() => () => stopRef.current?.(), []);
  useEffect(() => { if (!single) return; const id = setTimeout(() => setSingle(false), 2600); return () => clearTimeout(id); }, [single]);
  // camera lost mid-session: we stop, the poses already taken stay
  useEffect(() => { if (!ready && stopRef.current) queueMicrotask(stop); });

  async function startUp() {
    if (state !== 'idle' || !ready) return;
    setState('loading'); setMusicError(false); unlockAudio();
    const { mode, format, targets, photos, guide, delay, track } = useStudio.getState(), n = count(format);
    const missing = photos.length === n && photos.some(Boolean) ? photos.flatMap((p, k) => (p ? [] : [k])) : [];
    const todo = targets ?? (missing.length ? missing : Array.from({ length: n }, (_, k) => k));
    if (!targets && !missing.length) { empty(); s.update({ photos: Array(n).fill(null), lags: [] }); }
    const a = audio(), withMusic = mode === 'music' && !targets;
    const song = withMusic && a ? (track ?? (await Promise.race([mainTrack(a.ctx), pause(6000).then(() => null)]))) : null;
    const lyrics = song?.id === 'main' ? await Promise.race([loadLyrics(), pause(1500).then(() => [])]) : []; let sung = '';
    setVerse(lyrics.length ? '' : null);
    for (let k = 0; a && a.ctx.state !== 'running' && k < 8; k++) await pause(50);
    const emergency = { id: 'main' as const, buffer: null, offset: 0, tempoMap: { bpm: 107.8, beatsPerBar: 4, firstBeat: 0, start: 0 }, rightsConfirmed: false };
    const plan = withMusic ? musicPlan(song ?? emergency, todo.length) : freePlan(delay, todo.length);
    const verse = song ? lyrics.filter((p) => p.t - song.tempoMap.start < plan.end - 1.5) : [];      // a verse starting just before the end would not have time to be read
    const list = duo?.role === 'second' ? Array<null>(n).fill(null) : choosePoses(guide, n);      // the second person answers the other's photo, with no other instruction
    setPoses(list); setSlots(todo); setI(0); setState('session');
    const film = duo ? null : record(glimpse);      // from afar, the two halves did not move together
    const duration = 1; let previewEnd = -Infinity, lastI = 0, lastC = 0;

    stopRef.current = play({
      plan, track: withMusic ? (song ?? emergency) : null,
      onImage(x, time) {
        flower.current?.close(x.progress); if (time >= 0 && x.untilPhoto > 0.12) film?.image(time);
        const seg = segments.current?.children[x.i]?.firstElementChild as HTMLElement | undefined; if (seg) seg.style.transform = `scaleX(${x.progress})`;
        if (x.i !== lastI) { lastI = x.i; setI(x.i); }
        const c = x.untilPhoto > 0 && x.remaining <= 3 && time >= plan.starts[x.i] ? x.remaining : 0; if (c !== lastC) { lastC = c; setDigit(c); }
        if (verse.length) { const l = verseAt(verse, time + song!.tempoMap.start); if (l !== sung) { sung = l; setVerse(l); } }
        if (preview.current) preview.current.style.opacity = time < previewEnd ? '1' : '0';
        // the shutter flash
        const since = x.i ? time - plan.photos[x.i - 1] : Infinity, end = time - plan.photos[plan.photos.length - 1], after = end >= 0 ? end : since;
        flash.current!.style.opacity = String(Math.max(0, 1 - after / 0.22) * 0.6);
      },
      onPhoto(k, lag) {
        const image = take(); if (!image) return;
        const photo = newPhoto(duo ? completeHalf(image, todo[k]) : image); replace(todo[k], photo); film?.putAway(photo, useStudio.getState().photos);
        useStudio.setState((e) => ({ lags: [...e.lags, lag] }));
        const [w, h] = FORMATS[format].photo;
        if (preview.current) printPhoto(photo, setting(useStudio.getState().film), w / 2, h / 2, preview.current);
        previewEnd = plan.photos[k] + duration;
      },
      onEnd() {
        stopRef.current = null; const putAway = () => { setState('idle'); setDigit(0); };
        if (useStudio.getState().photos.some((p) => !p)) { putAway(); return; }                // one image never came: it can be completed
        goTo('review', { onSwap: () => { putAway(); s.update({ targets: null, auto: withMusic && !duo }); } });
      },
    });
  }

  function chooseMode(m: string) {
    setMusicError(false);
    if (m === 'free') s.update({ mode: 'free', format: s.format === 'pair4' && !duo ? 'strip4' : s.format, photos: [] });
    else { s.update({ mode: 'music', format: 'pair4', track: m === 'own' ? s.track : null, photos: [] }); if (m === 'own') file.current?.click(); }
  }
  async function receiveMusic(f?: File) {
    if (!f) return; const a = unlockAudio(); if (!a) return;
    try { s.update({ track: await ownTrack(a.ctx, f), mode: 'music', format: 'pair4', photos: [] }); setMusicError(false); } catch { setMusicError(true); }
  }

  const name = (p: Pose | null | undefined) => p?.name[lang] ?? '';
  const current = poses[slots[i]], next = i + 1 < slots.length ? poses[slots[i + 1]] : null;
  // the reference of the current pose; before starting, that of the first
  const upcoming = state === 'session' ? slots[i] : (s.targets?.[0] ?? Math.max(0, s.photos.findIndex((p) => !p))), reference = duo ? null : (s.references[upcoming] ?? null), total = count(s.format), given = s.references.slice(0, total).filter(Boolean).length;

  return (
    <div data-session={state} data-lag-max={s.lags.length ? Math.max(...s.lags).toFixed(1) : undefined}>
      <div data-focus className="pointer-events-none absolute overflow-hidden" style={glass}>
        {duo && <OtherHalf duo={duo} k={upcoming} film={s.film} named={state !== 'session'} />}
        {square && <><i className="absolute inset-y-0 left-0 w-[12.5%] bg-ink/70" /><i className="absolute inset-y-0 right-0 w-[12.5%] bg-ink/70" /></>}
        {/* eslint-disable-next-line @next/next/no-img-element -- the person's own local image */}
        {reference && <div className={`absolute inset-y-0 overflow-hidden ${square ? 'inset-x-[12.5%]' : 'inset-x-0'} transition-opacity duration-200`} style={{ opacity: digit ? s.veil * 0.4 : s.veil }}><img key={reference.id} src={reference.url} alt="" data-reference className="h-full w-full object-cover" style={cropStyle(reference.placement)} /></div>}
        <canvas ref={preview} aria-hidden className="absolute left-1/2 top-1/2 h-[64%] w-auto -translate-1/2 border-[6px] border-paper opacity-0 shadow-[0_8px_30px_rgb(38_40_29/.6)] transition-opacity duration-100" />
        {state === 'session' && (reference || current) && (
          <div className={`absolute bottom-2 w-[24%] max-w-36 -rotate-2 ${duo?.side === 'left' ? 'right-2' : 'left-2'} bg-paper p-1 shadow-[0_2px_6px_rgb(38_40_29/.4)]`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the same image, sharp, to follow it while the veil fades away */}
            {reference ? <span className="block overflow-hidden" style={{ aspectRatio: FORMATS[s.format].photo.join(' / ') }}><img src={reference.url} alt="" className="h-full w-full object-cover" style={cropStyle(reference.placement)} /></span> : <Sketch pose={current!} className="block w-full" />}
          </div>
        )}
        {digit > 0 && !geo.mob && <span key={digit} className="digit">{digit}</span>}
      </div>

      {/* phone: the digit sits on the wood, near the lens, so as not to cover any face */}
      {digit > 0 && geo.mob && <span key={digit} className="digit digit-top" style={{ top: v.y / 2 + 2, width: Math.min(92, v.y - 18), fontSize: Math.min(92, v.y - 18) * 0.6 }}>{digit}</span>}

      <div className="soft-in on-dark absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-[max(14px,env(safe-area-inset-bottom))]" style={{ top: v.y + v.h + 10 }}>
        {state === 'session' ? (
          <>
            <button type="button" title={t('otherPose')} onClick={() => setPoses((l) => l.map((p, k) => (k === slots[i] ? otherPose(s.guide, l) : p)))} className="pose-title" disabled={!current || !!reference}>{reference ? t('photoN', { n: upcoming + 1 }) : name(current) || t('look')}</button>
            <div ref={segments} aria-hidden className="mt-2 flex w-full max-w-md gap-1">
              {slots.map((k, n) => <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-paper/35"><i className="block h-full origin-left bg-paper" style={{ transform: `scaleX(${n < i ? 1 : 0})` }} /></span>)}
            </div>
            {verse === null ? <p className="mt-1.5 h-6 text-center text-cloud">{next && !s.references[slots[i + 1]] ? t('next', { pose: name(next) }) : ''}</p> : <p key={verse} data-lyrics className="lyrics">{verse}</p>}
          </>
        ) : resuming ? <p className="pose-title">{t('retakeOne')}</p> : underway ? (
          <>
            <p className="pose-title">{t('sessionLeft', { n: count(s.format) - taken })}</p>
            <StartOver variant="quiet" className="on-dark" />
          </>
        ) : kept ? (
          <>
            <p className="pose-title">{t('photosKept')}</p>
            <div className="mt-2 flex items-center gap-2"><Button variant="paper" onClick={() => goTo('review')}>{t('seePhotos')}</Button><StartOver variant="quiet" className="on-dark" /></div>
          </>
        ) : (
          <div className="options">
            {MUSIC && <Choice label={t('mode')} value={choice} change={chooseMode} options={[['music', t('withMusic')], ['own', t('myMusic')], ['free', t('ownPace')]]} />}
            {s.mode === 'free' && !duo && <Choice label={t('format')} value={s.format} change={(f) => s.update({ format: f as FormatId, photos: [] })} options={[...(MUSIC ? [] : [['pair4', t('format8')] as [string, string]]), ['strip4', t('format4')], ['strip3', t('format3')], ['sheet6', t('format6')]]} />}
            {s.mode === 'free' && <Choice label={t('timer')} value={String(s.delay)} change={(d) => s.update({ delay: Number(d) as 3 | 5 | 10 })} options={[3, 5, 10].map((n) => [String(n), t('seconds', { n })])} />}
            {duo?.role !== 'second' && <Choice label={t('who')} value={s.guide} change={(g) => s.update({ guide: g as Guide })} options={GUIDES.map((g) => [g, t(g)])} />}
            <Choice label={t('film')} value={s.film} change={(f) => s.update({ film: f as FilmId })} options={FILM_IDS.map((f) => [f, FILMS[f].name[LANGS.indexOf(lang as Lang)]])} />
          </div>
        )}
        {underway && state === 'idle' && <p aria-hidden className="mt-auto pb-2 font-semibold">{t('shootRest')}</p>}
        <div className={`flex items-center gap-8 ${underway && state === 'idle' ? '' : 'mt-auto'}`}>
          <button type="button" className="round-btn" aria-label={t('flipCamera')} disabled={state !== 'idle'} onClick={() => void changeCamera().then((ok) => setSingle(!ok))}><SwitchCamera aria-hidden size={22} strokeWidth={1.5} /><span aria-hidden>{t('flipShort')}</span></button>
          <Shutter ref={flower} label={t(underway ? 'shootRest' : 'shoot')} onClick={startUp} disabled={!ready || state !== 'idle'} />
          {state === 'session'
            ? <button type="button" className="round-btn" aria-label={t('stop')} onClick={stop}><Square aria-hidden size={20} strokeWidth={1.5} /><span aria-hidden>{t('stop')}</span></button>
            : duo ? <span aria-hidden className="size-12" /> : <button type="button" className="round-btn" disabled={state !== 'idle'} onClick={() => { if (performance.now() - stoppedAt.current > 600) setReferences(true); }}><ImageUp aria-hidden size={22} strokeWidth={1.5} /><span>{t('refs')}{given > 0 && ` ${given}/${total}`}</span></button>}
        </div>
      </div>
      <p role="status" className="sr-only">{state === 'session' ? `${name(current)} ${digit || ''}` : ''}</p>
      {single && <p role="status" className="tag absolute left-1/2 top-16 -translate-x-1/2">{t('oneCamera')}</p>}
      {references && <References onClose={() => setReferences(false)} />}
      {musicError && <p role="alert" className="tag absolute left-1/2 top-16 -translate-x-1/2">{t('badMusic')}</p>}
      {MUSIC && <input ref={file} type="file" accept="audio/*" hidden onChange={(e) => { void receiveMusic(e.target.files?.[0]); e.target.value = ''; }} />}
      <div ref={flash} aria-hidden className="pointer-events-none fixed inset-0 z-50 bg-[#fff6e6] opacity-0" />
    </div>
  );
}

function Choice({ label, value, change, options }: { label: string; value: string; change: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="choice-named"><span>{label}</span><select value={value} onChange={(e) => change(e.target.value)} onPointerDown={(e) => { e.currentTarget.dataset.mouse = ""; }} onKeyDown={(e) => { delete e.currentTarget.dataset.mouse; }} onBlur={(e) => { delete e.currentTarget.dataset.mouse; }} className="choice">
      {options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select></label>
  );
}
