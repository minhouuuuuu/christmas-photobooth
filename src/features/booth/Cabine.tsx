'use client';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { useTranslations } from 'next-intl';
import { audio } from '@/lib/audio/moteur';
import { tissu } from '@/lib/audio/bruitages';
import { source, type TableauId } from '@/lib/paintings';
import { LARGEUR } from '@/lib/timelapse/clips';
import { couvrir, enDirect, rendre } from '@/lib/film/film';
import { reglage, type FilmId } from '@/lib/film/presets';
import { cadreMusee, rideau } from '@/lib/skins/skins';
import { TEINTES } from '@/lib/skins/tet';
import { dessinerDevant, dessinerFond, dessinerInterieur, preparer, type Vues } from './dessin';
import { MOITIE } from '@/lib/distance/moities';
import type { Cote } from '@/lib/distance/paquet';
import { priorite } from '../capture/seance';
import { geometrie, zoom, type Geometrie } from './geometrie';

export type CabineRef = {
  entrer(): Promise<void>; sortir(): Promise<void>;
  /** L'image du moment, telle qu'on la voit (miroir compris), sans pellicule. `null` si la caméra n'a encore rien donné. */
  photographier(): HTMLCanvasElement | null;
  /** L'image du moment, en petit, pour le timelapse. Toujours la même toile. */
  apercevoir(): HTMLCanvasElement | null;
};
type Props = {
  ref: Ref<CabineRef>;
  flux: MediaStream | null;
  miroir: boolean;
  moitie: Cote | null;                 // à distance : on ne remplit que son côté du cadre
  film: FilmId;
  enseigne: string;
  actif: boolean;                      // le viseur ne tourne que quand on le voit
  surGeometrie: (g: Geometrie) => void;
  surPret: () => void;                 // tout est peint, vitrine comprise
};

const sortieDouce = (p: number) => 1 - (1 - p) ** 3;
const lisse = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const borne = (x: number) => Math.min(1, Math.max(0, x));

function charger(id: TableauId) {
  return new Promise<[TableauId, HTMLImageElement] | null>((ok) => {
    const i = new Image(); i.onload = () => ok([id, i]); i.onerror = () => ok(null); i.src = source(id, 900, 'webp');
  });
}

/**
 * La cabine et son viseur. Quatre calques : fond, viseur, rideau, devant, puis l'intérieur.
 * Rien ne passe par l'état React pendant l'animation, tout s'écrit dans les styles.
 */
export function Cabine({ ref, flux, miroir, moitie, film, enseigne, actif, surGeometrie, surPret }: Props) {
  const t = useTranslations();
  const boite = useRef<HTMLDivElement>(null), fond = useRef<HTMLCanvasElement>(null), voile = useRef<HTMLCanvasElement>(null);
  const devant = useRef<HTMLCanvasElement>(null), dedans = useRef<HTMLCanvasElement>(null), cadre = useRef<HTMLCanvasElement>(null);
  const viseur = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null), vif = useRef<HTMLCanvasElement>(null), nuit = useRef<HTMLDivElement>(null);
  const etat = useRef<{ g: Geometrie | null; o: number; z: number; vues: Vues; anim: number }>({ g: null, o: 0, z: 0, vues: {}, anim: 0 });

  const petite = useRef<HTMLCanvasElement | null>(null), texte = useRef(enseigne), part = useRef(moitie), redessiner = useRef<(() => void) | null>(null);

  // ---------- pose du rideau (o) et du zoom (z) ----------
  /** `res` : la finesse du velours, 3 au repos pour suivre l'écran, 1 tant qu'il bouge. */
  function tirer(o: number, res: number) {
    const { g } = etat.current; if (!g || !voile.current) return;
    const c = voile.current.getContext('2d')!; etat.current.o = o;
    c.clearRect(0, 0, g.porte.w + 4, g.porte.h + 14);
    rideau(c, g.porte.w, g.porte.h, { ...TEINTES.rideau, ouvert: o, res: Math.min(res, c.getTransform().a) });
  }
  function placer(z: number) {
    const { g } = etat.current; if (!g) return;
    etat.current.z = z; const { monde: m, viseur: v } = zoom(g, z);
    const T = `translate(${m.x}px, ${m.y}px) scale(${m.s})`;
    fond.current!.style.transform = devant.current!.style.transform = T;
    voile.current!.style.transform = `translate(${m.x + g.porte.x * m.s}px, ${m.y + g.porte.y * m.s}px) scale(${m.s})`;
    viseur.current!.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.s})`;
    const dehors = 1 - borne((z - 0.45) / 0.45);
    for (const c of [fond, voile, devant]) { c.current!.style.opacity = String(dehors); c.current!.style.visibility = dehors ? 'visible' : 'hidden'; }
    dedans.current!.style.opacity = String(borne((z - 0.35) / 0.45));
  }

  /** L'image de la caméra remplit le cadre, ou seulement son côté. */
  function cadrer() {
    const { g } = etat.current; if (!g) return; const c = g.cible, l = c.w - 2 * c.e + 2, w = part.current ? l / 2 : l;
    for (const v of [video, vif]) Object.assign(v.current!.style, { left: `${c.e - 1 + (part.current === 'droite' ? w : 0)}px`, top: `${c.e - 1}px`, width: `${w}px`, height: `${c.h - 2 * c.e + 2}px` });
  }

  function animer(duree: number, pas: (p: number) => void) {
    const n = ++etat.current.anim;
    return new Promise<void>((fin) => {
      const t0 = performance.now();
      const image = (now: number) => {
        if (n !== etat.current.anim) return fin();
        const p = borne((now - t0) / duree); pas(p);
        if (p < 1) requestAnimationFrame(image); else fin();
      };
      requestAnimationFrame(image);
    });
  }
  const doux = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  async function fondu(change: () => void) {
    const b = boite.current!; await b.animate({ opacity: [1, 0] }, { duration: 75, fill: 'forwards' }).finished;
    change(); b.getAnimations().forEach((a) => a.cancel()); await b.animate({ opacity: [0, 1] }, 75).finished;
  }
  function bruitRideau(duree: number) { const a = audio(); if (a) tissu(a.ctx, a.bruitages, a.ctx.currentTime + 0.02, duree); }

  useImperativeHandle(ref, () => ({
    async entrer() {
      nuit.current!.style.opacity = '.55'; bruitRideau(0.95);
      if (doux()) return fondu(() => { tirer(0.92, 3); placer(1); });
      // rideau 950 ms, puis on avance : 300 ms de visage aperçu au fond avant le zoom
      const de = etat.current.o;
      await animer(2350, (p) => {
        const ms = p * 2350, o = borne(ms / 950), z = borne((ms - 1300) / 1050);
        if (etat.current.o < 0.92 || ms <= 950) tirer(de + (0.92 - de) * sortieDouce(o), o < 1 ? 1 : 3);
        placer(lisse(z));
      });
    },
    photographier() {
      const v = video.current; if (!v || v.readyState < 2 || !v.videoWidth) return null;
      if (moitie) return couvrir(document.createElement('canvas'), v, MOITIE[0], MOITIE[1], miroir);
      const e = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
      return couvrir(c, v, Math.round(v.videoWidth * e), Math.round(v.videoHeight * e), miroir);
    },
    apercevoir() {
      const v = video.current; if (!v || v.readyState < 2 || !v.videoWidth) return null;
      const e = Math.min(1, LARGEUR / Math.max(v.videoWidth, v.videoHeight));
      return couvrir((petite.current ??= document.createElement('canvas')), v, Math.round(v.videoWidth * e), Math.round(v.videoHeight * e), miroir);
    },
    async sortir() {
      nuit.current!.style.opacity = '0';
      if (doux()) return fondu(() => { tirer(0, 3); placer(0); });
      const z0 = etat.current.z, o0 = etat.current.o; bruitRideau(0.8);
      await animer(1300, (p) => {
        const ms = p * 1300; placer(z0 * (1 - lisse(borne(ms / 700))));
        if (ms > 550) tirer(o0 * (1 - sortieDouce(borne((ms - 550) / 750))), p < 1 ? 1 : 3);
      });
    },
  }));

  useEffect(() => {
    let vivant = true; const e = etat.current;
    const dessiner = () => {
      const b = boite.current; if (!b || !vivant) return;
      const g = (e.g = geometrie(b.clientWidth, b.clientHeight)), { W, H, cible: c } = g;
      dessinerFond(preparer(fond.current!, W, H), g);
      dessinerDevant(preparer(devant.current!, W, H), g, e.vues, { enseigne: texte.current });
      dessinerInterieur(preparer(dedans.current!, W, H, 2), g);
      preparer(voile.current!, g.porte.w, g.porte.h + 14);
      Object.assign(viseur.current!.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
      cadrer();
      cadreMusee(preparer(cadre.current!, c.w, c.h), c.w, c.h, { e: c.e });
      tirer(e.o, 3); placer(e.z); surGeometrie(g);
      b.style.opacity = '1';
    };
    queueMicrotask(() => {          // après le nettoyage du double montage de React en développement
      if (!vivant) return;
      redessiner.current = dessiner; dessiner();
      if (innerWidth < 600) { surPret(); return; }          // la vitrine n'existe pas sur téléphone
      void Promise.all((['bg-1', 'bg-2', 'bg-3', 'bg-4'] as const).map(charger)).then((l) => { e.vues = Object.fromEntries(l.filter((x) => x !== null)); dessiner(); if (vivant) surPret(); });
    });
    let attente = 0; const o = new ResizeObserver(() => { cancelAnimationFrame(attente); attente = requestAnimationFrame(() => { if (e.g && (e.g.W !== boite.current?.clientWidth || e.g.H !== boite.current?.clientHeight)) dessiner(); }); });
    o.observe(boite.current!);
    return () => { vivant = false; redessiner.current = null; o.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- le dessin lit des refs, il ne dépend d'aucun rendu
  }, []);

  // un prénom arrive par le lien, ou la langue change : l'enseigne est repeinte
  useEffect(() => {
    if (texte.current === enseigne) return; texte.current = enseigne;
    redessiner.current?.();
  }, [enseigne]);

  useEffect(() => { part.current = moitie; cadrer(); }, [moitie]);
  useEffect(() => { const v = video.current; if (v && v.srcObject !== flux) { v.srcObject = flux; if (flux) void v.play().catch(() => {}); } }, [flux]);

  // ---------- viseur en direct : la pellicule choisie, grain renouvelé 12 fois par seconde ----------
  useEffect(() => {
    const v = video.current!, c = vif.current!; c.style.visibility = 'hidden';
    if (!flux || !actif || !enDirect()) return;
    const paliers = innerWidth < 900 ? [640, 480, 360] : [960, 640, 480]; let palier = 0, lentes = 0, id = 0, vivant = true;
    const image = () => {
      if (!vivant) return;
      id = requestAnimationFrame(image);
      if (priorite.photo || v.readyState < 2 || v.currentTime === vu) return;
      vu = v.currentTime; const t0 = performance.now(), w = paliers[palier];
      rendre(c, v, reglage(film), { largeur: moitie ? w / 2 : w, hauteur: (w * 3) / 4, graine: Math.floor(t0 / 83), miroir });
      c.style.visibility = 'visible';
      lentes = performance.now() - t0 > 24 ? lentes + 1 : 0;
      if (lentes > 6 && palier < paliers.length - 1) { palier++; lentes = 0; }
    };
    let vu = -1; id = requestAnimationFrame(image);
    return () => { vivant = false; cancelAnimationFrame(id); };
  }, [flux, film, miroir, moitie, actif]);

  const calque = 'absolute left-0 top-0 origin-top-left will-change-transform';
  return (
    <>
      <div ref={nuit} aria-hidden className="absolute inset-0 bg-encre opacity-0 mix-blend-multiply transition-opacity duration-700" />
      <div ref={boite} data-cabine className="absolute inset-0 overflow-hidden opacity-0 transition-opacity duration-300">
        <canvas ref={fond} aria-hidden className={calque} />
        <canvas ref={dedans} aria-hidden className="absolute left-0 top-0 opacity-0" />
        <div ref={viseur} className="absolute origin-center will-change-transform">
          <video ref={video} muted playsInline autoPlay aria-label={t('look')} className={`absolute bg-[#17130d] object-cover ${miroir ? '-scale-x-100' : ''}`} />
          <canvas ref={vif} aria-hidden className="absolute" />
          <canvas ref={cadre} aria-hidden className="absolute left-0 top-0" />
        </div>
        <canvas ref={voile} aria-hidden className={calque} />
        <canvas ref={devant} aria-hidden className={calque} />
      </div>
    </>
  );
}
