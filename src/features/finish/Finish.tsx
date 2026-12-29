'use client';
import { Check } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { APP_NAME } from '@/config';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Backdrop } from '@/components/Backdrop';
import { Pills } from '@/components/Pills';
import { runAhead } from '@/lib/ahead';
import { edit, useDeco } from '@/lib/deco';
import { saveFiles, shareable } from '@/lib/save';
import { useCaption } from '@/lib/scene/useCaption';
import { useStudio } from '@/lib/studio';
import { hasClip } from '@/lib/timelapse/clips';
import { canMakeVideo } from '@/lib/timelapse/video';
import { screen, build, buildBack, FINISH_FORMATS, sibling, useBacks, useImage } from './images';
import { useStartAgain } from './NewSession';
import { Share } from './Share';
import { useVideo } from './video';
import { Preview } from './Preview';

const Backstage = dynamic(() => import('../about/Backstage').then((m) => m.Backstage));

export function Finish() {
  const { stamp } = useCaption();
  const t = useTranslations(), s = useDeco((d) => d.h?.present), photos = useStudio((x) => x.photos), [back, setBack] = useState(() => !!s?.strips.some((b) => b.back.message));
  const [state, setState] = useState<'saved' | 'press' | 'failed' | null>(null), [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState(false), [sharing, setSharing] = useState(false);
  const [filmed] = useState(() => hasClip(photos) && canMakeVideo()), [toVideo, setToVideo] = useState(false), videoScene = useMemo(() => (toVideo && s ? (s.canvas === 'alone' ? sibling(s, '9:16') : s) : undefined), [toVideo, s]), { video, progress, failure } = useVideo(videoScene, photos, attempt);
  const image = useImage(s, photos), backSides = useBacks(s, stamp), files = image && (!back || backSides) ? [image.file, ...(back ? backSides! : [])] : null, waiting = toVideo ? !video : !files, done = !!image;

  // The files are ready BEFORE the click: Safari refuses to share once the gesture has expired.
  useEffect(() => { screen.open = true; return () => { screen.open = false; }; }, []);
  useEffect(() => { if (s) build(s, photos).catch(() => setState('failed')); }, [s, photos, attempt]);
  useEffect(() => { if (s && back) buildBack(s, stamp, t('flip').toLowerCase().replaceAll(' ', '-')).catch(() => setState('failed')); }, [s, back, stamp, t, attempt]);
  // once the image is there, the two other formats are made while nothing moves
  useEffect(() => { if (!s || !done || s.canvas === 'alone') return; return runAhead(FINISH_FORMATS.map(([c]) => () => build(sibling(s, c), photos)), 300); }, [s, photos, done]);
  useEffect(() => { if (state !== 'saved') return; const id = setTimeout(() => setState(null), 2500); return () => clearTimeout(id); }, [state]);
  const { startAgain, prompt } = useStartAgain(save);
  if (!s) return null;

  async function save() {
    const l = toVideo ? video && [video.file] : files; if (!l || !(await saveFiles(l))) return false; useStudio.setState({ saved: true }); setState('saved'); return true;
  }

  /** The video has a single format: it goes straight to the phone's menu. Elsewhere, it is saved. */
  async function share() {
    if (!toVideo) { setSharing(true); return; } if (!video) return;
    if (matchMedia('(pointer: coarse)').matches && shareable([video.file])) { try { await navigator.share({ files: [video.file] }); useStudio.setState({ saved: true }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    await save();
  }
  const failed = state === 'failed' || (toVideo && failure);

  return (
    <Backdrop id="bg-1">
      <div className="finish">
        {filmed && <Pills className="segments output-choice" role="group" aria-label={t('output')}>{([[false, 'photo'], [true, 'video']] as const).map(([v, name]) => <button key={name} type="button" data-pill={toVideo === v ? 'yes' : ''} aria-pressed={toVideo === v} onClick={() => { setToVideo(v); setState(null); }}>{t(name)}</button>)}</Pills>}
        <Preview scene={s} image={image} video={toVideo ? video : null} />
        <div className="panel panel-finish">
          <Pills className="segments" role="group" aria-label={t('size')}>{FINISH_FORMATS.map(([c, name]) => <button key={c} type="button" data-pill={s.canvas === c ? 'yes' : ''} aria-pressed={s.canvas === c} onClick={() => edit((x) => sibling(x, c))}>{t(name)}</button>)}</Pills>
          <div className="grid w-full"><label className="switch"><input type="checkbox" checked={s.signature} onChange={(e) => { const v = e.target.checked; edit((x) => sibling(x, x.canvas, v)); }} />{t('signature', { site: APP_NAME })}</label><label className="switch" data-inert={toVideo || undefined}><input type="checkbox" disabled={toVideo} checked={back} onChange={(e) => setBack(e.target.checked)} />{t('withBack')}</label></div>
          {(failed || state === 'press') && <p role="alert" className="text-center">{t(toVideo && failed ? 'videoFailed' : failed ? 'exportFailed' : 'holdToSave')}</p>}
          <div className="two-buttons">
            {failed ? <Button onClick={() => { setState(null); setAttempt((n) => n + 1); }}>{t('retry')}</Button> : <Button className={toVideo && waiting ? 'btn-gauge btn-making' : ''} onClick={() => void save()} busy={waiting}>{toVideo && waiting ? <><i aria-hidden className="making" style={{ transform: `scaleX(${progress})` }} />{t('videoMaking')}</> : state === 'saved' ? <><Check aria-hidden size={20} strokeWidth={2} />{t(toVideo ? 'videoSaved' : 'saved')}</> : t(toVideo ? 'videoSave' : 'save')}</Button>}
            <Button variant="secondary" onClick={() => void share()} disabled={waiting}>{t('share')}</Button>
          </div>
          <div className="flex items-center gap-3"><Button variant="quiet" onClick={() => startAgain()}>{t('takeMore')}</Button><Button variant="quiet" onClick={() => setFeedback(true)}>{t('feedback')}</Button></div>
          <p role="status" className="sr-only">{state === 'saved' ? t(toVideo ? 'videoSaved' : 'saved') : waiting ? t('preparing') : ''}</p>
        </div>
      </div>
      {prompt}
      {feedback && <Backstage initial="feedback" onClose={() => setFeedback(false)} />}
      {sharing && <Share scene={s} photos={photos} back={(back && backSides) || []} onSave={() => void save()} onFail={() => { setSharing(false); void save().then(() => setState('press')); }} onClose={() => setSharing(false)} />}
    </Backdrop>
  );
}
