'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';

type Props = {
  name: string; min: number; max: number; value: number; onChange: (v: number) => void;
  /** Where the magnet pulls and where a double tap returns: the original value, which is not always zero. */
  origin: number; /** the smallest change */ step?: number; /** the gap between two marks */ stroke?: number;
  read?: (v: number) => string;
};
const GAP = 10, THRESHOLD = 6, SNAP = 12, ELASTIC = 24, STIFFNESS = 21, FRICTION = 0.99;
export const percent = (v: number) => String(Math.round(v * 100)).replace('-', '−');

/**
 * A graduated ruler sliding under a fixed needle, as on a camera.
 * The real slider is still there, invisible: it carries the name, the value and the keyboard. The finger moves the ruler,
 * because Safari's `input range` has no momentum, no magnet and no double tap.
 */
export function Dial({ name, min, max, value, onChange, origin, step = 0.01, stroke = 0.05, read = percent }: Props) {
  const strip = useRef<HTMLDivElement>(null), rule = useRef<HTMLElement>(null), px = GAP / stroke;
  const m = useRef({ x: value, v: 0, target: value, told: value, loop: 0, muted: true });
  const gesture = useRef<{ id: number; x0: number; from: number; drag: boolean; points: [t: number, x: number][] } | null>(null), press = useRef({ t: 0, x: 0 });
  const emit = useRef(onChange); useEffect(() => { emit.current = onChange; });

  const clamp = (v: number) => Math.min(max, Math.max(min, v)), roundUp = (v: number) => Number((Math.round(clamp(v) / step) * step).toFixed(4));
  const paint = () => {
    const { x } = m.current; strip.current!.style.transform = `translate3d(${(min - x) * px}px, 0, 0)`; rule.current!.style.transform = `scaleX(${(clamp(x) - origin) * px})`;
    if (m.current.muted) return; const v = roundUp(x); if (v !== m.current.told) { m.current.told = v; emit.current(v); }
  };
  const stop = () => { cancelAnimationFrame(m.current.loop); m.current.loop = 0; };
  /** A spring without bounce, starting again from the current position and velocity. */
  const goTo = (target: number, muted = false) => {
    const e = m.current; stop(); e.target = target; e.muted = muted;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { e.x = target; e.v = 0; paint(); return; }
    let previous = performance.now();
    const next = (t: number) => {
      const d = Math.min(0.032, Math.max(0, t - previous) / 1000), gap = e.x - e.target, c = e.v + STIFFNESS * gap, k = Math.exp(-STIFFNESS * d); previous = t;
      e.x = e.target + (gap + c * d) * k; e.v = (e.v - STIFFNESS * c * d) * k;
      const finished = Math.abs(e.x - e.target) * px < 0.2 && Math.abs(e.v) * px < 4; if (finished) { e.x = e.target; e.v = 0; }
      paint(); e.loop = finished ? 0 : requestAnimationFrame(next);
    };
    e.loop = requestAnimationFrame(next);
  };
  const put = (v: number) => goTo(Math.abs(v - origin) * px < SNAP ? origin : roundUp(v));

  useLayoutEffect(() => { paint(); return stop; }, []); // eslint-disable-line react-hooks/exhaustive-deps -- the first frame only
  // a value from elsewhere (undo, pinch, keyboard): the ruler joins it without repeating it
  useEffect(() => { const e = m.current; if (value === e.told) return; e.told = value; if (!gesture.current) goTo(value, true); });  

  const release = (e: React.PointerEvent, cancelled: boolean) => {
    const g = gesture.current; if (!g || g.id !== e.pointerId) return; gesture.current = null; const s = m.current;
    if (g.drag) {
      const recent = g.points.filter(([t]) => e.timeStamp - t < 90), a = recent[0], b = recent.at(-1), fast = !cancelled && a && b && b[0] > a[0] ? -(b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0;      // px/s
      s.v = fast / px; put(clamp(s.x + (fast / 1000) * FRICTION / (1 - FRICTION) / px)); return;
    }
    if (cancelled) { put(s.x); return; }
    const p = press.current; if (e.timeStamp - p.t < 300 && Math.abs(e.clientX - p.x) < 20) { press.current = { t: 0, x: 0 }; goTo(origin); return; }
    press.current = { t: e.timeStamp, x: e.clientX }; const r = e.currentTarget.getBoundingClientRect(); put(clamp(s.x + (e.clientX - r.left - r.width / 2) / px));
  };
  const n = Math.round((max - min) / stroke), zero = Math.round((origin - min) / stroke);
  return (
    <div
      className="dial" title={name}
      onPointerDown={(e) => { if (e.button || gesture.current) return; e.currentTarget.setPointerCapture(e.pointerId); stop(); m.current.v = 0; m.current.muted = false; gesture.current = { id: e.pointerId, x0: e.clientX, from: m.current.x, drag: false, points: [[e.timeStamp, e.clientX]] }; }}
      onPointerMove={(e) => {
        const g = gesture.current; if (!g || g.id !== e.pointerId) return; const d = e.clientX - g.x0;
        if (!g.drag) { if (Math.abs(d) < THRESHOLD) return; g.drag = true; g.x0 += Math.sign(d) * THRESHOLD; }
        g.points.push([e.timeStamp, e.clientX]); if (g.points.length > 8) g.points.shift();
        const x = g.from - (e.clientX - g.x0) / px, inside = clamp(x), excess = (x - inside) * px;
        m.current.x = inside + Math.sign(excess) * ELASTIC * (1 - 1 / (1 + Math.abs(excess) * 0.55 / ELASTIC)) / px; paint();
      }}
      onPointerUp={(e) => release(e, false)} onPointerCancel={(e) => release(e, true)}
    >
      <output aria-hidden>{read(value)}</output>
      <div className="dial-ruler" aria-hidden>
        <div ref={strip} className="dial-strip">
          {Array.from({ length: n + 1 }, (_, k) => <i key={k} data-kind={k === zero ? 'origin' : (k - zero) % 5 ? undefined : 'long'} style={{ left: k * GAP }} />)}
          <b ref={rule} style={{ left: (origin - min) * px }} />
        </div>
      </div>
      <input
        type="range" aria-label={name} aria-valuetext={read(value)} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        onKeyDown={(e) => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (s) { e.preventDefault(); onChange(roundUp(value + s * stroke)); } }}
      />
    </div>
  );
}
