'use client';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';

type Props = { title: string; onClose: () => void; children: React.ReactNode; /** The background stays visible: you see the effect of what you pick. */ clear?: boolean; /** A form does not close on a tap beside it. */ careful?: boolean; className?: string };
const EXIT = 240;

/** A `data-close` button closes with the animation. Dialog: a sheet rising from the bottom on a phone, a centred card on a computer. The header can be pulled down to close. */
export function Sheet({ title, onClose, children, clear = false, careful = false, className = '' }: Props) {
  const t = useTranslations(), box = useRef<HTMLDialogElement>(null), id = useId(), g = useRef<{ y: number; dy: number; v: number; t: number } | null>(null);
  useEffect(() => { const b = box.current; if (b && !b.open) { b.showModal(); if (!b.querySelector('[autofocus]')) b.focus(); } }, []);      // focus goes to the sheet, not to its close button
  const close = () => box.current?.close();

  function startGrab(e: React.PointerEvent<HTMLElement>) {
    if ((e.target as HTMLElement).closest('button') || !matchMedia('(max-width: 639px)').matches) return;
    e.currentTarget.setPointerCapture(e.pointerId); g.current = { y: e.clientY, dy: 0, v: 0, t: e.timeStamp }; box.current!.style.transition = 'none';
  }
  function drag(e: React.PointerEvent) {
    const s = g.current; if (!s) return; const d = e.clientY - s.y, dy = d > 0 ? d : (d * 40) / (40 - d);          // upwards, it resists
    const dt = Math.max(1, e.timeStamp - s.t); s.v = 0.6 * ((dy - s.dy) / dt) + 0.4 * s.v; s.dy = dy; s.t = e.timeStamp; box.current!.style.translate = `0 ${dy}px`;
  }
  function release() {
    const s = g.current, b = box.current!; if (!s) return; g.current = null; b.style.transition = '';
    if (s.dy + s.v * 180 > b.offsetHeight * 0.4) { b.style.translate = '0 100%'; b.close(); } else b.style.translate = '';      // momentum counts as much as distance
  }
  return (
    <dialog ref={box} tabIndex={-1} aria-labelledby={id} className={`sheet ${clear ? 'sheet-light' : ''} ${className}`} onClose={(e) => { if (e.target === e.currentTarget) setTimeout(onClose, EXIT); }} onClick={(e) => { const x = e.target as HTMLElement; if (x === e.currentTarget ? !careful : x.closest('[data-close]') && x.closest('dialog') === e.currentTarget) close(); }}>
      <header className="sheet-head" onPointerDown={startGrab} onPointerMove={drag} onPointerUp={release} onPointerCancel={release}>
        <h2 id={id}>{title}</h2>
        <button type="button" aria-label={t('close')} onClick={close} className="tool"><X aria-hidden size={20} strokeWidth={1.75} /></button>
      </header>
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}
