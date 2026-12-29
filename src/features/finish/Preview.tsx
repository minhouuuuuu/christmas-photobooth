'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { lastView } from '@/lib/deco';
import { places, canvasSize } from '@/lib/scene/layout';
import type { Scene } from '@/lib/scene/schema';
import type { FinishedImage } from './images';
import type { FinishedVideo } from './video';

const SHADOW = 'shadow-[0_2px_4px_rgb(38_40_29/.35),-8px_18px_38px_rgb(38_40_29/.4)]', DURATION = 420, EASE = 'cubic-bezier(.32, .72, 0, 1)';
const ratio = (s: Scene) => { const [w, h] = canvasSize(s); return { '--r': w / h } as React.CSSProperties; };
/** The share of the image taken by a strip: what must stay still from one format to another. */
const part = (s: Scene) => places(s)[0].w / canvasSize(s)[0];

/** The final image. From one format to another, the old and the new blend, strips on top of each other: only the backdrop changes shape. */
export function Preview({ scene: s, image, video }: { scene: Scene; image: FinishedImage | undefined; /** The timelapse, laid on the image. */ video: FinishedVideo | null }) {
  const t = useTranslations(), box = useRef<HTMLDivElement>(null), [layers, setLayers] = useState<FinishedImage[]>([]), [initial] = useState(() => (lastView.scene === s ? s : null));
  if (image && image !== layers[layers.length - 1]) setLayers([...layers.filter((c) => c !== image), image]);
  // the export takes a moment: until then, the editor's view, in the same box as the final image
  const show = useCallback((c: HTMLCanvasElement | null) => { const v = lastView.canvas; if (c && v) c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height); }, []);

  useLayoutEffect(() => {
    const els = [...box.current!.querySelectorAll('img')], n = els.length - 1; if (n < 1) { for (const e of els) for (const a of e.getAnimations()) a.cancel(); return; }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, strip = (k: number) => els[k].offsetWidth * part(layers[k].scene), end = strip(n);
    // start again from what is on screen: another format requested on the way makes nothing jump
    const animate = (e: HTMLElement, from: { opacity: string; transform: string } | null, k: number, opacity: number) => {
      const c = getComputedStyle(e), a = from ?? { opacity: c.opacity, transform: c.transform === 'none' ? 'scale(1)' : c.transform }; for (const x of e.getAnimations()) x.cancel();
      if (!reduced) e.animate([{ transform: a.transform }, { transform: `scale(${k})` }], { duration: DURATION, easing: EASE, fill: 'forwards' });
      return e.animate([{ opacity: a.opacity }, { opacity: opacity }], { duration: opacity ? 200 : 220, delay: opacity ? 0 : 140, easing: 'ease-out', fill: 'both' });
    };
    const fresh = !els[n].getAnimations().length && !els[n].dataset.seen; els[n].dataset.seen = '';
    for (let k = 0; k < n; k++) animate(els[k], null, end / strip(k), 0);
    animate(els[n], fresh ? { opacity: '0', transform: `scale(${strip(n - 1) / end})` } : null, 1, 1);
    const id = setTimeout(() => setLayers((l) => l.slice(-1)), DURATION + 20); return () => clearTimeout(id);
  }, [layers]);

  return (
    <div ref={box} data-focus className="finish-image">
      {initial && !layers.length && <canvas ref={show} aria-hidden width={lastView.canvas?.width} height={lastView.canvas?.height} style={ratio(initial)} className={initial.canvas === 'alone' ? '' : SHADOW} />}
      {layers.map((c, i) => { const onTop = i === layers.length - 1; return (
        // eslint-disable-next-line @next/next/no-img-element -- local blob, to save with a long press
        <img key={c.url} src={c.url} alt={onTop ? t('composition') : ''} aria-hidden={!onTop || undefined} style={ratio(c.scene)} className={c.scene.canvas === 'alone' ? '' : SHADOW} data-result={onTop && c.scene === s ? '' : undefined} />
      ); })}
      {video && <video key={video.url} src={video.url} autoPlay loop muted playsInline aria-label={t('videoLabel')} style={ratio(video.scene)} className={`${SHADOW} video-in`} />}
    </div>
  );
}
