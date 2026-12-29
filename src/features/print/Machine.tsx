'use client';
import { FILE_NAME } from '@/config';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Backdrop } from '@/components/Backdrop';
import { audio } from '@/lib/audio/engine';
import { printing, paper as paperSound, type Cue } from '@/lib/audio/sounds';
import { animation } from '@/lib/ahead';
import { useScreen } from '@/lib/screen';
import { goTo, afterTakeoff } from '@/lib/stages';
import { density } from '@/lib/image';
import { seedOf, setting } from '@/lib/film/presets';
import { useGift } from '@/lib/gift';
import { saveFiles } from '@/lib/save';
import { toBlobAsync } from '@/lib/encoder';
import { drawStrip, drawBack } from '@/lib/scene/draw';
import { resources } from '@/lib/scene/resources';
import { FORMATS } from '@/lib/scene/formats';
import { shortDate } from '@/lib/scene/caption';
import { useCaption } from '@/lib/scene/useCaption';
import { slot, lacquer, molding, rng, screw } from '@/lib/skins/skins';
import { TINTS } from '@/lib/skins/tet';
import { useStudio } from '@/lib/studio';
import { useWarmEditor } from '../decorate/warmup';
import { useStartAgain } from '../finish/NewSession';
import type { Photo } from '@/lib/film/film';
import { progress, fall, veil } from './drop';
import { prepare } from '../booth/drawing';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Machine() {
  const t = useTranslations(), lang = useLocale(), { photos, format, film } = useStudio(), { w: W, h: H } = useScreen();
  const f = FORMATS[format], n = f.strips;
  const [finished, setFinished] = useState(false);
  const [held, setHeld] = useState<number | null>(null), openEditor = useWarmEditor(true, 400);
  const wall = useRef<HTMLCanvasElement>(null), tray = useRef<HTMLCanvasElement>(null), indicator = useRef<HTMLSpanElement>(null);
  const strips = useRef<(HTMLDivElement | null)[]>([]), speedUp = useRef<() => void>(() => {});

  // ---------- geometry ----------
  const bottom = 128, L = Math.min(W - 24, format === 'sheet6' ? 560 : 520), X = (W - L) / 2, Y = 72, T = H - Y - bottom - 12;
  const trayH = Math.min(118, T * 0.2), ySlot = Y + 44, ratio = f.w / f.h, zone = Y + T - trayH - 14 - ySlot;
  const h = Math.min(zone * 0.78, (L * (n === 2 ? 0.44 : 0.8)) / ratio), w = h * ratio, sunk = Math.min(46, h * 0.12);
  const fallTo = Y + T - trayH - 14 + sunk - (ySlot + h);
  const seed = seedOf(photos[0]?.id ?? 'x');
  const ends = useMemo(() => { const r = rng(seed % 9973 + 1); return Array.from({ length: n }, (_, k) => ({ x: n === 2 ? (k ? 0.5 : -0.52) + (r() - 0.5) * 0.14 : (r() - 0.5) * 0.1, a: n === 2 ? (k ? 5.5 : -3.5) + (r() - 0.5) * 3 : -2.5 + r() * 2 })); }, [seed, n]);

  // ---------- strips ----------
  const { caption, stamp } = useCaption(), lettering = useGift((s) => s.gift?.message ?? '');
  const renderStrip = (k: number, scale: number) =>
    drawStrip({ photoIds: (photos as Photo[]).slice(k * f.perStrip, (k + 1) * f.perStrip).map((p) => p.id), frame: 'trang', caption: caption, back: { message: '' } }, format, setting(film), resources(photos), scale, false);
  const renderBack = (scale: number) => drawBack({ photoIds: [], frame: 'trang', caption: '', back: { message: lettering } }, format, stamp, scale);
  const [back, setBack] = useState(false), [kept, setKept] = useState(false);
  useEffect(() => {
    let alive = true;
    afterTakeoff(() => {
      if (!alive) return;
      strips.current.forEach((b, k) => { if (!b) return; const c = renderStrip(k, 0.4); c.className = 'absolute inset-0 h-full w-full'; b.querySelector('canvas')?.remove(); b.prepend(c); });
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the photos do not change during printing
  }, [photos, film, caption]);

  useEffect(() => {
    const m = prepare(wall.current!, L, T), k = 1;
    lacquer(m, L, T, { sheen: TINTS.sheen, base: TINTS.box, seed: 4 }); molding(m, 0, 0, L, T, { sheen: TINTS.sheen, e: 8 * k }); molding(m, 16, 16, L - 32, T - 32, { sheen: TINTS.sheen, e: 5 });
    const fw = w + 26; slot(m, (L - fw) / 2, ySlot - Y - 6, fw, 11); for (const x of [30, L - 30]) for (const y of [30, T - 30]) screw(m, x, y, 3.4, x + y);
    const bw = L - 56, b = prepare(tray.current!, bw, trayH); lacquer(b, bw, trayH, { sheen: TINTS.sheen, base: TINTS.tray, seed: 9 }); molding(b, 0, 0, bw, trayH, { sheen: TINTS.sheen, e: 7 }); molding(b, 18, 18, bw - 36, trayH - 36, { sheen: TINTS.sheen, e: 4 });
  }, [L, T, Y, w, trayH, ySlot]);

  // ---------- the scene ----------
  const put = useRef<(k: number, a: number, y: number, bounce: number, v: number) => void>(() => {});
  useEffect(() => {
    put.current = (k, a, y, bounce, v) => {
      const b = strips.current[k]; if (!b) return; const d = ends[k];
      b.style.visibility = a > 0 ? 'visible' : 'hidden';
      b.style.transform = `translate(${d.x * w * y}px, ${-(1 - a) * h + fallTo * y - bounce}px) rotate(${d.a * y}deg)`;
      b.style.clipPath = y > 0 ? 'none' : `inset(${(1 - a) * 100}% 0 0 0)`;
      (b.lastElementChild as HTMLElement).style.opacity = String(v);
      b.dataset.progress = a.toFixed(2);
    };
    if (finished) ends.forEach((_, k) => put.current(k, 1, 1, 0, 0));
  }, [ends, w, h, fallTo, finished]);

  useEffect(() => {
    const a = audio(), sound = a && a.ctx.state === 'running' ? a : null, deaf = new OfflineAudioContext(1, 1, 44100);
    const now = () => (sound ? sound.ctx.currentTime - Math.min(0.5, sound.ctx.outputLatency || 0) : performance.now() / 1000);
    let bus: GainNode | null = null, image = 0, made: Cue[] = [], taps = 0, base = Array<number>(n).fill(0), tapped = new Set<number>(), end = 0, alive = true;
    // Sound and image come from the same cues: to speed up, both are rescheduled.
    const schedule = (first: number, duration: number, delay: number) => {
      bus?.disconnect(); bus = null; const t0 = (sound ? sound.ctx.currentTime : performance.now() / 1000) + delay;
      let r;
      if (sound) { bus = sound.ctx.createGain(); bus.connect(sound.soundEffects); r = printing(sound.ctx, bus, t0, { strips: n - first, duration }); }
      else { r = printing(deaf, deaf.destination, 0, { strips: n - first, duration }); r.cues.forEach((x) => { x.start += t0; x.release += t0; x.impact += t0; x.jolts.forEach((c) => { c.t += t0; }); }); r.end += t0; }
      made = [...made.slice(0, first), ...r.cues]; end = r.end;
    };
    animation.running = true;
    const finish = () => { animation.running = false; cancelAnimationFrame(image); ends.forEach((_, k) => put.current(k, 1, 1, 0, 0)); if (indicator.current) indicator.current.dataset.on = 'no'; setFinished(true); };
    const stateAt = (k: number, x: number) => base[k] + (1 - base[k]) * progress(made[k], x);
    const loop = () => {
      if (!alive) return; const x = now();
      made.forEach((r, k) => { const c = fall(r, x); put.current(k, stateAt(k, x), c.y, c.bounce, veil(r, x)); if (x >= r.impact && !tapped.has(k)) { tapped.add(k); navigator.vibrate?.(18); } });
      if (indicator.current) indicator.current.dataset.on = made.some((r) => x >= r.start && x < r.release) ? 'yes' : 'no';
      if (x > end + 1.1) finish(); else image = requestAnimationFrame(loop);
    };
    speedUp.current = () => {
      if (!alive || made.length === 0) return; taps++; const x = now(), k = made.findIndex((r) => x < r.release);
      if (taps > 1 || k < 0) { bus?.disconnect(); made = []; finish(); return; }
      base = base.map((b, j) => (j === k ? stateAt(k, x) : b)); tapped = new Set([...tapped].filter((j) => j < k)); schedule(k, 0.8, 0.02);
    };
    if (sound) { sound.music.gain.setTargetAtTime(0.3, sound.ctx.currentTime, 0.07); }
    schedule(0, 2.8, reduced() ? 0.05 : 0.7);
    if (reduced()) { made = []; image = requestAnimationFrame(finish); } else image = requestAnimationFrame(loop);
    return () => { alive = animation.running = false; cancelAnimationFrame(image); if (bus) bus.disconnect(); if (sound) sound.music.gain.setTargetAtTime(0.8, sound.ctx.currentTime, 0.07); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the scene plays once, resizing goes through `put`
  }, []);

  // ---------- saving the image ----------
  async function download(k: number | null, backSide = false) {
    const l = backSide ? [renderBack(1)] : k === null ? ends.map((_, j) => renderStrip(j, 1)) : [renderStrip(k, 1)], c = document.createElement('canvas');
    c.width = l.reduce((s, x) => s + x.width, 0); c.height = l[0].height; const x = c.getContext('2d')!; l.reduce((s, b) => { x.drawImage(b, s, 0); return s + b.width; }, 0);
    const b = await toBlobAsync(c, 'image/jpeg', 0.93), name = `${FILE_NAME}-${shortDate(new Date())}${k === null ? '' : `-${k + 1}`}${backSide ? '-back' : ''}.jpg`;
    const ok = await saveFiles([new File([b], name, { type: b.type })]); if (ok) { setKept(true); useStudio.setState({ saved: true }); } return ok;
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the strip does not change as long as it is held
  const openStrip = useCallback(() => { const css = Math.min(H * 0.72, 900), e = Math.min(1, (css * density((css * f.w) / f.h, css)) / f.h); return back ? renderBack(e) : renderStrip(held ?? 0, e); }, [held, back, H]);
  const { startAgain, prompt } = useStartAgain(() => download(null));
  function crumple() { const a = audio(); if (a) paperSound(a.ctx, a.soundEffects, a.ctx.currentTime + 0.01); }
  const stripName = (k: number) => (n === 2 ? t(k ? 'forThem' : 'forYou') : t('photoN', { n: 1 }));

  return (
    <Backdrop id="bg-4">
      <div lang={lang} data-finished={finished} className="absolute inset-0" onClick={() => { if (!finished) speedUp.current(); }}>
        <canvas ref={wall} aria-hidden className="absolute shadow-[-14px_22px_40px_rgb(38_40_29/.55)]" style={{ left: X, top: Y }} />
        <span ref={indicator} aria-hidden data-on="no" className="indicator" style={{ left: X + L / 2 + w / 2 + 40 > X + L - 26 ? X + L - 34 : X + L / 2 + w / 2 + 46, top: ySlot - 26 }} />
        {ends.map((_, k) => (
          <div key={k} ref={(b) => { strips.current[k] = b; }} className="absolute invisible bg-[#FBFBF6] shadow-[0_1px_2px_rgb(38_40_29/.4),-6px_10px_18px_rgb(38_40_29/.35)]" style={{ left: W / 2 - w / 2, top: ySlot, width: w, height: h }}>
            {finished && <button type="button" aria-label={stripName(k)} onClick={() => { crumple(); setBack(false); setHeld(k); }} className="absolute inset-0 z-10" />}
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-[#F6F1E2]" />
          </div>
        ))}
        <canvas ref={tray} data-focus aria-hidden className="pointer-events-none absolute shadow-[0_-3px_8px_rgb(20_14_8/.45)]" style={{ left: X + 28, top: Y + T - trayH - 14 }} />
        {finished && lettering && <button type="button" onClick={() => { crumple(); setBack(true); setHeld(0); }} className="gift-note" style={{ left: W / 2, top: Y + T - 14 - trayH / 2 }}>{t('giftWaiting')}</button>}
      </div>
      <p role="status" className="sr-only">{finished ? t('oneEach') : t('printing')}</p>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 px-3 pb-[max(16px,env(safe-area-inset-bottom))]" style={{ height: bottom }}>
        {held !== null ? null : finished
          ? <div className="tray-actions"><Button onClick={() => goTo('decorate', { replace: true, onSwap: openEditor })}>{t('decorate')}</Button><Button variant="paper" onClick={() => { setKept(false); void download(null); }}>{t(kept ? 'saved' : 'save')}</Button><Button variant="quiet" className="on-dark shaded-text" onClick={() => startAgain()}>{t('takeMore')}</Button></div>
          : <p className="tag">{t('printing')} {t('speedUp')}</p>}
      </div>
      {prompt}
      {held !== null && <InHand title={stripName(held)} canvas={openStrip} onSave={() => void download(held, back)} onTurn={lettering && held === 0 ? () => { crumple(); setBack(!back); } : undefined} back={back} onClose={() => setHeld(null)} />}
    </Backdrop>
  );
}

function InHand({ title, canvas, back, onSave, onTurn, onClose }: { title: string; canvas: () => HTMLCanvasElement; back: boolean; onSave: () => void; onTurn?: () => void; onClose: () => void }) {
  const t = useTranslations(), box = useRef<HTMLDialogElement>(null), place = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = box.current!, c = canvas(); c.className = 'block h-full w-auto'; place.current!.replaceChildren(c); if (!b.open) b.showModal(); }, [canvas]);
  return (
    <dialog ref={box} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="in-hand">
      <h2 className="text-[length:var(--t-20)] tracking-normal">{title}</h2>
      <div ref={place} className="h-[min(72svh,900px)] -rotate-1 shadow-[0_2px_4px_rgb(38_40_29/.4),0_20px_50px_rgb(38_40_29/.6)]" />
      <div className="flex gap-2 max-[420px]:[&>button]:px-3"><Button onClick={onSave}>{t('save')}</Button>{onTurn && <Button variant="paper" onClick={onTurn}>{t(back ? 'front' : 'seeBack')}</Button>}<Button variant="paper" onClick={() => box.current?.close()}>{t('close')}</Button></div>
    </dialog>
  );
}
