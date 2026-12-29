'use client';
import { useTranslations } from 'next-intl';
import { memo, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { CropSheet } from '@/components/CropSheet';
import { Backdrop } from '@/components/Backdrop';
import { StartOver } from '@/components/StartOver';
import { fromCenter, toCenter } from '@/lib/crop';
import { useScreen } from '@/lib/screen';
import { goTo, afterTakeoff } from '@/lib/stages';
import { printPhoto, type Photo } from '@/lib/film/film';
import { setting, type FilmId } from '@/lib/film/presets';
import { density } from '@/lib/image';
import { reorder } from '@/lib/order';
import { sendBack, useDuo } from '@/lib/distance/duo';
import { useWarmEditor } from '../decorate/warmup';
import { spots, FORMATS } from '@/lib/scene/formats';
import { swap, replace, useStudio } from '@/lib/studio';

const Print = memo(function Print({ photo, film, w, h }: { photo: Photo; film: FilmId; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => afterTakeoff(() => { const d = density(w, h); if (ref.current) printPhoto(photo, setting(film), Math.round(w * d), Math.round(h * d), ref.current); }), [photo, film, w, h]);
  return <canvas ref={ref} aria-hidden className="block bg-cloud" style={{ width: w, height: h }} />;
});
const WAIT = 8000;            // before the automatic print
let shown = false;            // the small movement showing that a photo can be moved, once per visit
const THRESHOLD = 6;            // below that, it is a tap, not a drag
type Grab = { id: string; from: number; x: number; y: number; pointer: number; el: HTMLElement; started: boolean };

export function Board({ note, onSend }: { note: string | null; /** From afar: creates the link for the other person. */ onSend: () => void }) {
  const t = useTranslations(), { photos, format, film, auto, update } = useStudio(), { w: W, h: H } = useScreen();
  const [chosen, setChosen] = useState<string | null>(null), [frame, setFrame] = useState(false), [timer] = useState(auto), list = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<{ id: string; from: number; to: number } | null>(null), grab = useRef<Grab | null>(null), dragged = useRef(false);

  const role = useDuo((s) => s.duo?.role), print = () => { update({ auto: false }); if (role === 'second') void sendBack(); goTo('print'); };
  useWarmEditor(role !== 'first' && !drag && !frame, 500);

  // with music, the machine starts by itself after 8 s, unless the board is touched
  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => { update({ auto: false }); goTo('print'); }, WAIT), stop = () => update({ auto: false });
    addEventListener('pointerdown', stop, { once: true }); addEventListener('keydown', stop, { once: true });
    return () => { clearTimeout(id); removeEventListener('pointerdown', stop); removeEventListener('keydown', stop); };
  }, [auto, update]);

  // the photos already sit in their strips, as they will come out of the machine
  const f = FORMATS[format], n = f.strips, gap = 20, panel = note ? 124 : 92, bottom = W < 1024 ? panel : panel + 26, slots = spots(format);
  const top = Math.min(H - 72 - bottom - 36, 820, ((Math.min(W - 36, 1000) - gap * (n - 1)) / n) * (f.h / f.w)), k = top / f.h, wide = f.w * k, tilt = n === 2 ? 1.6 : 0;
  // all the photos share one plane: they go from one strip to the other without being redrawn
  const center = (i: number): [number, number] => { const c = slots[i % f.perStrip]; return [Math.floor(i / f.perStrip) * (wide + gap) + (c.x + c.w / 2) * k, (c.y + c.h / 2) * k]; };
  const pose = (i: number) => { const b = Math.floor(i / f.perStrip), c = slots[i % f.perStrip]; return `translate(${b * (wide + gap) + wide / 2}px, ${top / 2}px) rotate(${b ? tilt : -tilt}deg) translate(${c.x * k - wide / 2}px, ${c.y * k - top / 2}px)`; };
  const order = drag ? reorder(photos, drag.from, drag.to, f.perStrip) : photos;
  const i = photos.findIndex((p) => p?.id === chosen), photo = i < 0 ? null : photos[i];

  // the first photo lifts and slides a little towards the second
  const [vx, vy] = [slots[1].x - slots[0].x, slots[1].y - slots[0].y].map((v, _, [a, b]) => (v / Math.hypot(a, b)) * 12);
  useEffect(() => {
    if (shown || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setTimeout(() => {
      const li = list.current?.firstElementChild; if (!li || grab.current) return; shown = true;
      li.animate({ zIndex: [2, 2] }, 600); li.firstElementChild!.animate([{ translate: '0 0', scale: 1 }, { translate: `${vx}px ${vy}px`, scale: 1.05 }, { translate: '0 0', scale: 1 }], { duration: 600, easing: 'ease-in-out' });
    }, 1000);
    return () => clearTimeout(id);
  }, [vx, vy]);

  function move(e: React.PointerEvent<HTMLElement>) {
    const s = grab.current; if (!s || e.pointerId !== s.pointer) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.started) { if (Math.hypot(dx, dy) < THRESHOLD) return; s.started = dragged.current = true; e.currentTarget.setPointerCapture(e.pointerId); setChosen(null); }
    s.el.style.setProperty('--dx', `${dx}px`); s.el.style.setProperty('--dy', `${dy}px`);
    const [x, y] = center(s.from), far = (j: number) => { const [a, b] = center(j); return Math.hypot(a - x - dx, b - y - dy); }, to = photos.reduce((m, _, j) => (far(j) < far(m) ? j : m), s.from);
    if (drag?.to !== to || drag.id !== s.id) setDrag({ id: s.id, from: s.from, to });
  }
  function release(save: boolean) {
    const s = grab.current; grab.current = null; if (!s?.started) return;
    s.el.style.removeProperty('--dx'); s.el.style.removeProperty('--dy'); if (save && drag) update({ photos: order }); setDrag(null);
  }
  function onKeyboard(e: React.KeyboardEvent, j: number) {
    const step = { ArrowUp: -f.columns, ArrowDown: f.columns, ArrowLeft: n > 1 ? -f.perStrip : -1, ArrowRight: n > 1 ? f.perStrip : 1 }[e.key]; if (!step) return; e.preventDefault();
    if (j + step in photos) { const b = e.currentTarget as HTMLElement; swap(j, j + step); requestAnimationFrame(() => b.focus()); }
  }

  return (
    <Backdrop id="bg-4">
      <div aria-hidden className="absolute inset-0" onPointerDown={() => setChosen(null)} />
      <div className="pointer-events-none absolute inset-x-0 top-18 grid place-items-center" style={{ bottom: bottom }}>
        <div data-focus className="board" style={{ width: wide * n + gap * (n - 1), height: top }} onPointerMove={move} onPointerUp={() => release(true)} onPointerCancel={() => release(false)}>
          {Array.from({ length: n }, (_, b) => <div key={b} aria-hidden className="board-strip" style={{ width: wide, height: top, left: b * (wide + gap), rotate: `${b ? tilt : -tilt}deg` }} />)}
          <ul ref={list}>
            {order.map((p, j) => { const c = slots[j % f.perStrip], door = p && drag?.id === p.id; return p && (
              <li key={p.id} data-carried={door || undefined} style={{ transform: `translate(var(--dx, 0px), var(--dy, 0px)) ${pose(door ? drag.from : j)}` }}>
                <button type="button" aria-label={t('photoN', { n: j + 1 })} aria-pressed={chosen === p.id} className="thumb" onKeyDown={(e) => onKeyboard(e, j)}
                  onPointerDown={(e) => { dragged.current = false; if (e.button || grab.current) return; grab.current = { id: p.id, from: j, x: e.clientX, y: e.clientY, pointer: e.pointerId, el: e.currentTarget.parentElement!, started: false }; }}
                  onClick={() => { if (!dragged.current) setChosen(chosen === p.id ? null : p.id); }}><Print photo={p} film={film} w={c.w * k} h={c.h * k} /></button>
              </li>
            ); })}
          </ul>
        </div>
      </div>
      <div className="panel panel-bottom" style={{ height: panel }}>
        {note && <p role="status">{note}</p>}
        {auto && <p role="status" className="sr-only">{t('autoPrint', { n: WAIT / 1000 })}</p>}
        <div className="two-buttons">
          {photo ? <>
            {role !== 'done' && <Button variant="secondary" onClick={() => { update({ targets: [i] }); goTo('booth'); }}>{t('retakeOne')}</Button>}{role !== 'first' && <Button variant="secondary" onClick={() => setFrame(true)}>{t('crop')}</Button>}
          </> : <>
            {role !== 'done' && <StartOver variant="secondary" />}{role === 'first' ? <Button onClick={onSend}>{t('apartSend')}</Button> : <Button className="btn-gauge" onClick={print}>{timer && <i aria-hidden className="gauge" data-stopped={!auto || undefined} style={{ animationDuration: `${WAIT}ms` }} />}{t('printNow')}</Button>}
          </>}
        </div>
      </div>
      {frame && photo && (
        <CropSheet title={t('crop')} ratio={f.photo[0] / f.photo[1]} size={[photo.image.width, photo.image.height]} rendered={(w, h) => <Print photo={photo} film={film} w={w} h={h} />}
          placement={fromCenter(photo.image.width, photo.image.height, f.photo[0] / f.photo[1], photo.crop)} onClose={() => { setFrame(false); setChosen(null); }}
          onChange={(p) => replace(i, { ...photo, crop: toCenter(photo.image.width, photo.image.height, f.photo[0] / f.photo[1], p) })} />
      )}
    </Backdrop>
  );
}
