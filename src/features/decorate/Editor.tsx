'use client';
import { BringToFront, Copy, Dices, FlipHorizontal2, Frame, Image as ImageIcon, Layers2, LocateFixed, PenLine, Redo2, RotateCcwSquare, RotateCwSquare, SendToBack, Sticker, Trash2, Type, Undo2, Film as FilmIcon, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Backdrop } from '@/components/Backdrop';
import { Pills } from '@/components/Pills';
import { audio } from '@/lib/audio/engine';
import { paper as paperSound } from '@/lib/audio/sounds';
import { changeItem, restack, undoLast, duplicate, edit, openScene, quarterTurn, redo, putBack, scene as readScene, remove, useDeco } from '@/lib/deco';
import { useScreen } from '@/lib/screen';
import { goTo } from '@/lib/stages';
import type { Photo } from '@/lib/film/film';
import { changeStyle } from '@/lib/scene/create';
import { formatOf } from '@/lib/scene/formats';
import { useGift } from '@/lib/gift';
import { useCaption } from '@/lib/scene/useCaption';
import { useStudio } from '@/lib/studio';
import { FramesPanel, FilmPanel, BackgroundPanel, StickersPanel, TextPanel } from './Panels';
import { arrange } from './measures';
import { compose, useWarmExport } from './warmup';
import { Canvas } from './Canvas';

const TABS = [['tabFrame', Frame], ['tabSticker', Sticker], ['tabText', Type], ['tabFilm', FilmIcon], ['tabBack', ImageIcon]] as const satisfies readonly (readonly [string, LucideIcon])[];
type Tab = (typeof TABS)[number][0];
/** The tab that edits an item keeps it selected; the others let go of it. */
const EDITS: Partial<Record<Tab, 'sticker' | 'text'>> = { tabSticker: 'sticker', tabText: 'text' };

/** The last caption written automatically. */
let autoCaption = '';

export function Editor() {
  const t = useTranslations(), { h, selection, backSide } = useDeco(), { w: W, h: H, bottom } = useScreen(), [tab, setTab] = useState<Tab>('tabFrame'), content = useRef<HTMLDivElement>(null);
  const { photos, format, film } = useStudio(), { caption } = useCaption(), word = useGift((x) => x.gift?.message ?? '');

  // one arrives with an already pretty composition; if the photos have not changed, one's own is back
  useEffect(() => {
    if (photos.some((p) => !p)) return; const l = photos as Photo[], s = readScene();
    if (s && formatOf(s.format) === format) {
      let k = 0; const strips = s.strips.map((b) => ({ ...b, photoIds: b.photoIds.map(() => l[k++].id) }));
      if (strips.some((b, i) => b.photoIds.join() !== s.strips[i].photoIds.join())) openScene({ ...s, strips }); return;
    }
    openScene(compose({ photos: l, format, film, caption, word }));
  }, [photos, format, film, caption, word]);
  // the language or the gift date has changed: a caption nobody rewrote follows
  useEffect(() => { const before = autoCaption; autoCaption = caption; if (before && before !== caption && readScene()?.strips.some((b) => b.caption === before)) edit((x) => ({ ...x, strips: x.strips.map((b) => (b.caption === before ? { ...b, caption: caption } : b)) }), 'caption-auto'); }, [caption]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') useDeco.setState({ selection: null }); if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || (e.target as HTMLElement).matches('input:not([type=range]):not([type=checkbox]), textarea')) return; e.preventDefault(); if (e.shiftKey) redo(); else undoLast(); };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { content.current?.scrollTo(0, 0); }, [tab]);
  useWarmExport(h?.present, photos);
  if (!h) return <Backdrop id="bg-1"><p role="status" className="sr-only">{t('preparing')}</p></Backdrop>;
  const s = h.present, chosen = backSide === null ? s.items.find((i) => i.id === selection) : undefined, { wide, panel, place } = arrange(W, H, bottom), strip = backSide === null && s.canvas !== 'alone' && selection?.startsWith('strip-') ? selection : null;

  const tool = (Icon: LucideIcon, name: string, onClick: () => void, inactive = false, pressed?: boolean, short?: string) => <button key={name} type="button" aria-label={name} title={name} aria-pressed={pressed} disabled={inactive} onClick={onClick} className={`tool ${short ? 'tool-named' : ''}`}><Icon aria-hidden size={20} strokeWidth={1.5} />{short && <span aria-hidden>{short}</span>}</button>;
  function flipOver() { const a = audio(); if (a) paperSound(a.ctx, a.soundEffects, a.ctx.currentTime + 0.01); useDeco.setState({ backSide: backSide === null ? 0 : null, selection: null }); }
  const shuffle = () => edit((x) => changeStyle(x));

  return (
    <Backdrop id="bg-1">
      <div aria-hidden className="absolute inset-0" onPointerDown={() => useDeco.setState({ selection: null })} />
      <div className="pointer-events-none absolute grid place-items-center" style={{ left: place.x, top: place.y, width: place.w, height: place.h }}><Canvas scene={s} w={place.w} h={place.h} warm={tab === 'tabFrame'} /></div>
      <div className="absolute flex justify-center px-2" style={{ left: 0, width: wide ? W - 436 : W, top: place.y + place.h + (wide ? 16 : 6) }}>
        <div className="toolbar" role="toolbar">
          {strip ? <>
            {tool(RotateCcwSquare, t('turnLeft'), () => quarterTurn(strip, -1))}{tool(RotateCwSquare, t('turn'), () => quarterTurn(strip, 1))}{tool(LocateFixed, t('resetPlace'), () => putBack(strip), !s.strips[Number(strip.slice(6))]?.pose)}{tool(Undo2, t('undo'), undoLast, !h.past.length)}
          </> : chosen ? <>
            {tool(Undo2, t('undo'), undoLast, !h.past.length)}{tool(Copy, t('duplicate'), () => duplicate(chosen.id))}{tool(FlipHorizontal2, t('mirror'), () => changeItem(chosen.id, (i) => ({ ...i, flip: !i.flip })))}
            {tool(BringToFront, t('forward'), () => restack(chosen.id, 1))}{wide && tool(SendToBack, t('backward'), () => restack(chosen.id, -1))}
            {tool(Layers2, t(chosen.behindStrip ? 'inFront' : 'behind'), () => changeItem(chosen.id, (i) => ({ ...i, behindStrip: !i.behindStrip })), false, chosen.behindStrip)}{tool(Trash2, t('remove'), () => remove(chosen.id))}
          </> : <>
            {tool(Undo2, t('undo'), undoLast, !h.past.length)}{tool(Redo2, t('redo'), redo, !h.future.length)}{backSide === null && tool(Dices, t('shuffle'), shuffle, false, undefined, t('shuffle'))}{tool(PenLine, t(backSide === null ? 'flip' : 'front'), flipOver, false, undefined, t(backSide === null ? 'backShort' : 'frontShort'))}
          </>}
          <Button className="!h-11 !px-4" onClick={() => { if (backSide !== null) { flipOver(); return; } useDeco.setState({ selection: null }); goTo('finish'); }}>{t('done')}</Button>
        </div>
      </div>
      <div className={`panel ${wide ? 'panel-side' : ''}`} style={{ ...panel, paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {backSide !== null ? <BackPanel k={backSide} /> : <>
          <Pills role="tablist" className="tabs">{TABS.map(([id, Icon]) => <button key={id} type="button" role="tab" data-pill={tab === id ? 'yes' : ''} aria-selected={tab === id} onClick={() => { setTab(id); if (!chosen || chosen.kind !== EDITS[id]) useDeco.setState({ selection: null }); }} className="tab"><Icon aria-hidden size={18} strokeWidth={1.5} />{t(id)}</button>)}</Pills>
          <div ref={content} role="tabpanel" key={tab} className={`panel-body ${wide ? 'panel-body-wide' : 'panel-body-low'} ${wide && tab !== 'tabFilm' ? 'panel-body-column' : ''}`}>
            {tab === 'tabFrame' && <FramesPanel s={s} />}{tab === 'tabSticker' && <StickersPanel s={s} wide={wide} />}{tab === 'tabText' && <TextPanel s={s} />}{tab === 'tabFilm' && <FilmPanel s={s} />}{tab === 'tabBack' && <BackgroundPanel s={s} wide={wide} />}
          </div>
        </>}
      </div>
    </Backdrop>
  );
}

function BackPanel({ k }: { k: number }) {
  const t = useTranslations(), s = useDeco((d) => d.h!.present), message = s.strips[k].back.message;
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      {s.strips.length === 2 && <div className="chips" role="group">{[0, 1].map((i) => <button key={i} type="button" aria-pressed={i === k} onClick={() => useDeco.setState({ backSide: i })} className="chip">{t(i ? 'forThem' : 'forYou')}</button>)}</div>}
      <textarea aria-label={t('backMessage')} placeholder={t('backMessage')} maxLength={280} value={message} onChange={(e) => { const v = e.target.value; edit((x) => ({ ...x, strips: x.strips.map((b, i) => (i === k ? { ...b, back: { message: v } } : b)) }), `back-${k}`); }} className="field min-h-0 flex-1 resize-none md:max-h-60" />
    </div>
  );
}
