'use client';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { useTranslations } from 'next-intl';
import { audio } from '@/lib/audio/engine';
import { fabric } from '@/lib/audio/sounds';
import { source, type PaintingId } from '@/lib/paintings';
import { WIDTH } from '@/lib/timelapse/clips';
import { cover, canRenderLive, render } from '@/lib/film/film';
import { setting, type FilmId } from '@/lib/film/presets';
import { museumFrame, curtain } from '@/lib/skins/skins';
import { TINTS } from '@/lib/skins/tet';
import { drawFront, drawBackground, drawInterior, prepare, type Views } from './drawing';
import { HALF } from '@/lib/distance/halves';
import type { Side } from '@/lib/distance/packet';
import { priority } from '../capture/session';
import { geometry, zoom, type Geometry } from './geometry';

export type BoothRef = {
  enter(): Promise<void>; leave(): Promise<void>;
  /** The current image, as it is seen (mirror included), without film. `null` if the camera has not given anything yet. */
  shoot(): HTMLCanvasElement | null;
  /** The current image, small, for the timelapse. Always the same canvas. */
  glimpse(): HTMLCanvasElement | null;
};
type Props = {
  ref: Ref<BoothRef>;
  stream: MediaStream | null;
  mirror: boolean;
  half: Side | null;                 // from afar: only one's own side of the frame is filled
  film: FilmId;
  sign: string;
  active: boolean;                      // the viewfinder only runs when it is visible
  onGeometry: (g: Geometry) => void;
  onReady: () => void;                 // everything is painted, display case included
};

const easeOut = (p: number) => 1 - (1 - p) ** 3;
const smooth = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function load(id: PaintingId) {
  return new Promise<[PaintingId, HTMLImageElement] | null>((ok) => {
    const i = new Image(); i.onload = () => ok([id, i]); i.onerror = () => ok(null); i.src = source(id, 900, 'webp');
  });
}

/**
 * The booth and its viewfinder. Four layers: background, viewfinder, curtain, front, then the interior.
 * Nothing goes through React state during the animation, everything is written in the styles.
 */
export function Booth({ ref, stream, mirror, half, film, sign, active, onGeometry, onReady }: Props) {
  const t = useTranslations();
  const box = useRef<HTMLDivElement>(null), background = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null), inside = useRef<HTMLCanvasElement>(null), frame = useRef<HTMLCanvasElement>(null);
  const viewfinder = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null), live = useRef<HTMLCanvasElement>(null), night = useRef<HTMLDivElement>(null);
  const state = useRef<{ g: Geometry | null; o: number; z: number; views: Views; anim: number }>({ g: null, o: 0, z: 0, views: {}, anim: 0 });

  const small = useRef<HTMLCanvasElement | null>(null), text = useRef(sign), ownSide = useRef(half), redraw = useRef<(() => void) | null>(null);

  // ---------- setting the curtain (o) and the zoom (z) ----------
  /** `res`: the fineness of the velvet, 3 at rest to follow the screen, 1 while it moves. */
  function drawCurtain(o: number, res: number) {
    const { g } = state.current; if (!g || !veil.current) return;
    const c = veil.current.getContext('2d')!; state.current.o = o;
    c.clearRect(0, 0, g.door.w + 4, g.door.h + 14);
    curtain(c, g.door.w, g.door.h, { ...TINTS.curtain, open: o, res: Math.min(res, c.getTransform().a) });
  }
  function position(z: number) {
    const { g } = state.current; if (!g) return;
    state.current.z = z; const { world: m, viewfinder: v } = zoom(g, z);
    const T = `translate(${m.x}px, ${m.y}px) scale(${m.s})`;
    background.current!.style.transform = front.current!.style.transform = T;
    veil.current!.style.transform = `translate(${m.x + g.door.x * m.s}px, ${m.y + g.door.y * m.s}px) scale(${m.s})`;
    viewfinder.current!.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.s})`;
    const outside = 1 - clamp((z - 0.45) / 0.45);
    for (const c of [background, veil, front]) { c.current!.style.opacity = String(outside); c.current!.style.visibility = outside ? 'visible' : 'hidden'; }
    inside.current!.style.opacity = String(clamp((z - 0.35) / 0.45));
  }

  /** The camera image fills the frame, or only its side. */
  function fitVideo() {
    const { g } = state.current; if (!g) return; const c = g.target, l = c.w - 2 * c.e + 2, w = ownSide.current ? l / 2 : l;
    for (const v of [video, live]) Object.assign(v.current!.style, { left: `${c.e - 1 + (ownSide.current === 'right' ? w : 0)}px`, top: `${c.e - 1}px`, width: `${w}px`, height: `${c.h - 2 * c.e + 2}px` });
  }

  function animate(duration: number, step: (p: number) => void) {
    const n = ++state.current.anim;
    return new Promise<void>((end) => {
      const t0 = performance.now();
      const image = (now: number) => {
        if (n !== state.current.anim) return end();
        const p = clamp((now - t0) / duration); step(p);
        if (p < 1) requestAnimationFrame(image); else end();
      };
      requestAnimationFrame(image);
    });
  }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  async function fade(change: () => void) {
    const b = box.current!; await b.animate({ opacity: [1, 0] }, { duration: 75, fill: 'forwards' }).finished;
    change(); b.getAnimations().forEach((a) => a.cancel()); await b.animate({ opacity: [0, 1] }, 75).finished;
  }
  function curtainNoise(duration: number) { const a = audio(); if (a) fabric(a.ctx, a.soundEffects, a.ctx.currentTime + 0.02, duration); }

  useImperativeHandle(ref, () => ({
    async enter() {
      night.current!.style.opacity = '.55'; curtainNoise(0.95);
      if (reduced()) return fade(() => { drawCurtain(0.92, 3); position(1); });
      // curtain 950 ms, then we move in: 300 ms of face glimpsed at the back before the zoom
      const from = state.current.o;
      await animate(2350, (p) => {
        const ms = p * 2350, o = clamp(ms / 950), z = clamp((ms - 1300) / 1050);
        if (state.current.o < 0.92 || ms <= 950) drawCurtain(from + (0.92 - from) * easeOut(o), o < 1 ? 1 : 3);
        position(smooth(z));
      });
    },
    shoot() {
      const v = video.current; if (!v || v.readyState < 2 || !v.videoWidth) return null;
      if (half) return cover(document.createElement('canvas'), v, HALF[0], HALF[1], mirror);
      const e = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
      return cover(c, v, Math.round(v.videoWidth * e), Math.round(v.videoHeight * e), mirror);
    },
    glimpse() {
      const v = video.current; if (!v || v.readyState < 2 || !v.videoWidth) return null;
      const e = Math.min(1, WIDTH / Math.max(v.videoWidth, v.videoHeight));
      return cover((small.current ??= document.createElement('canvas')), v, Math.round(v.videoWidth * e), Math.round(v.videoHeight * e), mirror);
    },
    async leave() {
      night.current!.style.opacity = '0';
      if (reduced()) return fade(() => { drawCurtain(0, 3); position(0); });
      const z0 = state.current.z, o0 = state.current.o; curtainNoise(0.8);
      await animate(1300, (p) => {
        const ms = p * 1300; position(z0 * (1 - smooth(clamp(ms / 700))));
        if (ms > 550) drawCurtain(o0 * (1 - easeOut(clamp((ms - 550) / 750))), p < 1 ? 1 : 3);
      });
    },
  }));

  useEffect(() => {
    let alive = true; const e = state.current;
    const draw = () => {
      const b = box.current; if (!b || !alive) return;
      const g = (e.g = geometry(b.clientWidth, b.clientHeight)), { W, H, target: c } = g;
      drawBackground(prepare(background.current!, W, H), g);
      drawFront(prepare(front.current!, W, H), g, e.views, { sign: text.current });
      drawInterior(prepare(inside.current!, W, H, 2), g);
      prepare(veil.current!, g.door.w, g.door.h + 14);
      Object.assign(viewfinder.current!.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
      fitVideo();
      museumFrame(prepare(frame.current!, c.w, c.h), c.w, c.h, { e: c.e });
      drawCurtain(e.o, 3); position(e.z); onGeometry(g);
      b.style.opacity = '1';
    };
    queueMicrotask(() => {          // after the clean-up of React's double mount in development
      if (!alive) return;
      redraw.current = draw; draw();
      if (innerWidth < 600) { onReady(); return; }          // the display case does not exist on a phone
      void Promise.all((['bg-1', 'bg-2', 'bg-3', 'bg-4'] as const).map(load)).then((l) => { e.views = Object.fromEntries(l.filter((x) => x !== null)); draw(); if (alive) onReady(); });
    });
    let waiting = 0; const o = new ResizeObserver(() => { cancelAnimationFrame(waiting); waiting = requestAnimationFrame(() => { if (e.g && (e.g.W !== box.current?.clientWidth || e.g.H !== box.current?.clientHeight)) draw(); }); });
    o.observe(box.current!);
    return () => { alive = false; redraw.current = null; o.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the drawing reads refs, it depends on no render
  }, []);

  // a name arrives through the link, or the language changes: the sign is repainted
  useEffect(() => {
    if (text.current === sign) return; text.current = sign;
    redraw.current?.();
  }, [sign]);

  useEffect(() => { ownSide.current = half; fitVideo(); }, [half]);
  useEffect(() => { const v = video.current; if (v && v.srcObject !== stream) { v.srcObject = stream; if (stream) void v.play().catch(() => {}); } }, [stream]);

  // ---------- live viewfinder: the chosen film, grain renewed 12 times per second ----------
  useEffect(() => {
    const v = video.current!, c = live.current!; c.style.visibility = 'hidden';
    if (!stream || !active || !canRenderLive()) return;
    const tiers = innerWidth < 900 ? [640, 480, 360] : [960, 640, 480]; let tier = 0, slow = 0, id = 0, alive = true;
    const image = () => {
      if (!alive) return;
      id = requestAnimationFrame(image);
      if (priority.photo || v.readyState < 2 || v.currentTime === seen) return;
      seen = v.currentTime; const t0 = performance.now(), w = tiers[tier];
      render(c, v, setting(film), { width: half ? w / 2 : w, height: (w * 3) / 4, seed: Math.floor(t0 / 83), mirror });
      c.style.visibility = 'visible';
      slow = performance.now() - t0 > 24 ? slow + 1 : 0;
      if (slow > 6 && tier < tiers.length - 1) { tier++; slow = 0; }
    };
    let seen = -1; id = requestAnimationFrame(image);
    return () => { alive = false; cancelAnimationFrame(id); };
  }, [stream, film, mirror, half, active]);

  const layer = 'absolute left-0 top-0 origin-top-left will-change-transform';
  return (
    <>
      <div ref={night} aria-hidden className="absolute inset-0 bg-ink opacity-0 mix-blend-multiply transition-opacity duration-700" />
      <div ref={box} data-booth className="absolute inset-0 overflow-hidden opacity-0 transition-opacity duration-300">
        <canvas ref={background} aria-hidden className={layer} />
        <canvas ref={inside} aria-hidden className="absolute left-0 top-0 opacity-0" />
        <div ref={viewfinder} className="absolute origin-center will-change-transform">
          <video ref={video} muted playsInline autoPlay aria-label={t('look')} className={`absolute bg-[#17130d] object-cover ${mirror ? '-scale-x-100' : ''}`} />
          <canvas ref={live} aria-hidden className="absolute" />
          <canvas ref={frame} aria-hidden className="absolute left-0 top-0" />
        </div>
        <canvas ref={veil} aria-hidden className={layer} />
        <canvas ref={front} aria-hidden className={layer} />
      </div>
    </>
  );
}
