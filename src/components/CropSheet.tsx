'use client';
import { Focus, RotateCwSquare, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { CENTER, moveCrop, cropStyle, ZOOM_MAX, type Placement } from '@/lib/crop';
import { useScreen } from '@/lib/screen';
import type { Point } from '@/lib/scene/gestures';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { Dial } from './Dial';

type Props = { title: string; /** width / height of the area to fill */ ratio: number; placement: Placement; onChange: (p: Placement) => void; onTurn?: () => void; onRemove?: () => void; onClose: () => void }
  /** A raw image, or a rendering that already applies the crop (a photo and its film). */
  & ({ url: string; rendered?: never; size?: never } | { url?: never; rendered: (w: number, h: number) => React.ReactNode; size: [number, number] });

/** Places an image in its area: drag it, pinch it, turn it. The setting applies live. */
export function CropSheet({ title, url, rendered, size: known, ratio, placement: c, onChange, onTurn, onRemove, onClose }: Props) {
  const t = useTranslations(), count = new Intl.NumberFormat(useLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }), { w: W, h: H } = useScreen(), zone = useRef<HTMLDivElement>(null), [loaded, setLoaded] = useState<[number, number] | null>(null), size = known ?? loaded;
  const wide = Math.min(W - 48, 420, H * 0.52 * ratio), tall = wide / ratio, fingers = useRef(new Map<number, Point>()), initial = useRef<{ c: Placement; p: Point[] } | null>(null);
  const move = (from: Placement, m: Parameters<typeof moveCrop>[5]) => { if (size) onChange(moveCrop(size[0], size[1], ratio, from, wide, m)); };
  const point = (e: { clientX: number; clientY: number }): Point => { const b = zone.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const middle = (p: Point[]): Point => (p.length > 1 ? [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] : p[0]), gap = (p: Point[]) => (p.length > 1 ? Math.max(1, Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1])) : 1);
  const restart = () => { const p = [...fingers.current.values()].slice(0, 2); initial.current = p.length ? { c, p } : null; };

  // the wheel must block scrolling: a non-passive listener, always up to date
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  useEffect(() => { wheel.current = (e) => { e.preventDefault(); const [x, y] = point(e); move(c, { k: Math.exp(-e.deltaY * 0.002), px: x / wide, py: y / tall }); }; });
  useEffect(() => { const z = zone.current!, f = (e: WheelEvent) => wheel.current(e); z.addEventListener('wheel', f, { passive: false }); return () => z.removeEventListener('wheel', f); }, []);

  return (
    <Sheet title={title} onClose={onClose} careful>
        <div className="flex flex-col items-center gap-3">
          <div
            ref={zone} tabIndex={0} role="group" aria-label={t('crop')} data-crop className="crop" style={{ width: wide, height: tall }}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, point(e)); restart(); }}
            onPointerMove={(e) => {
              const d = initial.current; if (!d || !fingers.current.has(e.pointerId)) return; fingers.current.set(e.pointerId, point(e));
              const p = [...fingers.current.values()].slice(0, 2), a = middle(d.p), b = middle(p); move(d.c, { dx: b[0] - a[0], dy: b[1] - a[1], k: gap(p) / gap(d.p), px: a[0] / wide, py: a[1] / tall });
            }}
            onPointerUp={(e) => { fingers.current.delete(e.pointerId); restart(); }} onPointerCancel={(e) => { fingers.current.delete(e.pointerId); restart(); }}
            onKeyDown={(e) => { const d = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (d) { e.preventDefault(); move(c, { dx: d[0], dy: d[1] }); } }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- the person's own local image */}
            {rendered ? rendered(wide, tall) : <img src={url} alt="" draggable={false} onLoad={(e) => setLoaded([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} style={cropStyle(c)} />}
          </div>
          <div className="flex w-full items-center gap-1">
            <Dial name={t('zoomIn')} min={1} max={ZOOM_MAX} stroke={0.1} origin={1} value={c.zoom} read={(x) => `${count.format(x)}×`} onChange={(x) => move(c, { k: x / c.zoom })} />
            <button type="button" className="tool" aria-label={t('centre')} title={t('centre')} onClick={() => onChange(CENTER)}><Focus aria-hidden size={20} strokeWidth={1.5} /></button>
            {onTurn && <button type="button" className="tool" aria-label={t('turn')} title={t('turn')} onClick={onTurn}><RotateCwSquare aria-hidden size={20} strokeWidth={1.5} /></button>}
            {onRemove && <button type="button" className="tool" aria-label={t('remove')} title={t('remove')} data-close onClick={onRemove}><Trash2 aria-hidden size={20} strokeWidth={1.5} /></button>}
          </div>
          <Button className="w-full" data-close>{t('done')}</Button>
        </div>
    </Sheet>
  );
}
