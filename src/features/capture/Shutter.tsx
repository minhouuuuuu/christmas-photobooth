'use client';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { density } from '@/lib/image';
import { dahlia, brass } from '@/lib/skins/skins';

export type ShutterRef = { close: (f: number) => void };
const T = 84;

/** The dahlia: the brass ring does not move, only the petals close. */
export function Shutter({ ref, label, onClick, disabled }: { ref: Ref<ShutterRef>; label: string; onClick: () => void; disabled?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null), plinth = useRef<HTMLCanvasElement | null>(null), last = useRef(-1);
  function draw(f: number) {
    const c = cv.current; if (!c) return;
    f = Math.round(f * 60) / 60; if (f === last.current) return; last.current = f;
    const d = density(T, T), x = c.getContext('2d')!;
    if (!plinth.current) {
      c.width = c.height = T * d; const s = (plinth.current = document.createElement('canvas')); s.width = s.height = T * d; const y = s.getContext('2d')!; y.scale(d, d);
      brass(y, 4, 3, T - 8, T - 8, { radius: T / 2 });
      const g = y.createRadialGradient(T / 2, T / 2, 6, T / 2, T / 2, T / 2 - 9); g.addColorStop(0, '#3A2A1D'); g.addColorStop(1, '#17110B');
      y.fillStyle = g; y.beginPath(); y.arc(T / 2, T / 2 - 1, T / 2 - 10, 0, 7); y.fill();
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(plinth.current, 0, 0);
    x.scale(d, d); x.translate(T / 2, T / 2 - 1); dahlia(x, T / 2 - 12, { closed: f });
  }
  useImperativeHandle(ref, () => ({ close: draw }));
  useEffect(() => { last.current = -1; plinth.current = null; draw(0); }, []);
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="shutter">
      <canvas ref={cv} aria-hidden style={{ width: T, height: T }} />
    </button>
  );
}
