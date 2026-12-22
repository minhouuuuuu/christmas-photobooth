'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { changerItem, supprimer, useDeco } from '@/lib/deco';
import { toile } from '@/lib/scene/disposition';
import { dessinerVerso, drawScene, ordre, ratioItem } from '@/lib/scene/dessiner';
import { FORMATS } from '@/lib/scene/formats';
import { aimanter, geste, poignee, toucher, type Point } from '@/lib/scene/gestes';
import { useLegende } from '@/lib/scene/useLegende';
import { preparer, ressources } from '@/lib/scene/ressources';
import type { Item, Scene } from '@/lib/scene/schema';
import { useStudio } from '@/lib/studio';

const dpr = () => Math.min(2, devicePixelRatio || 1);

/** La composition, dessinée par drawScene. Le seul élément DOM posé dessus est la poignée de sélection. */
export function Toile({ scene: s, w, h }: { scene: Scene; w: number; h: number }) {
  const t = useTranslations(), photos = useStudio((x) => x.photos), { selection, verso } = useDeco();
  const cv = useRef<HTMLCanvasElement>(null), cadre = useRef<HTMLDivElement>(null), r = useMemo(() => ressources(photos), [photos]);
  const { tampon } = useLegende();
  const [tw, th] = toile(s), k = Math.min(w / tw, h / th), W = Math.round(tw * k), H = Math.round(th * k);
  // pendant un geste : la scène avant, l'élément, la scène après. Seul l'élément est redessiné.
  const saisie = useRef<{ item: Item; courant: Item; doigts: Map<number, Point>; depart: { item: Item; pointeurs: Point[] }; avant: HTMLCanvasElement; apres: HTMLCanvasElement; poignee: Point | null; bouge: boolean } | null>(null), image = useRef(0);

  const dessiner = useCallback((x: Scene = s) => {
    const c = cv.current; if (!c) return; const d = dpr(), g = c.getContext('2d')!;
    if (c.width !== W * d || c.height !== H * d) { c.width = W * d; c.height = H * d; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    if (verso !== null && x.strips[verso]) {
      const f = FORMATS[x.format], e = Math.min((c.height * 0.96) / f.h, (c.width * 0.96) / f.w), v = dessinerVerso(x.strips[verso], x.format, tampon, e);
      g.save(); g.shadowColor = 'rgba(38,40,29,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.drawImage(v, (c.width - v.width) / 2, (c.height - v.height) / 2); g.restore();
    } else drawScene(g, x, r, c.width / tw);
  }, [s, r, W, H, tw, verso, tampon]);

  useEffect(() => { let vivant = true; const id = requestAnimationFrame(() => dessiner()); void preparer(s).then(() => { if (vivant && !saisie.current) dessiner(); }); return () => { vivant = false; cancelAnimationFrame(id); }; }, [dessiner, s]);

  const choisi = verso === null ? s.items.find((i) => i.id === selection) : undefined;
  const poserCadre = useCallback((i: Item) => {
    const b = cadre.current; if (!b) return; const lw = i.scale * W, lh = lw * ratioItem(i);
    Object.assign(b.style, { width: `${lw + 10}px`, height: `${lh + 10}px`, transform: `translate(${i.x * W - lw / 2 - 5}px, ${i.y * H - lh / 2 - 5}px) rotate(${i.rotation}rad)` });
  }, [W, H]);
  useEffect(() => { if (choisi) poserCadre(choisi); }, [choisi, poserCadre]);

  // ---------- gestes ----------
  const point = (e: { clientX: number; clientY: number }): Point => { const b = cv.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  function saisir(item: Item, e: React.PointerEvent, parPoignee: boolean) {
    const couche = (quoi: 'avant' | 'apres') => { const c = document.createElement('canvas'); c.width = W * dpr(); c.height = H * dpr(); drawScene(c.getContext('2d')!, s, r, c.width / tw, { [quoi]: item.id }); return c; };
    const p = point(e); saisie.current = { item, courant: item, doigts: new Map([[e.pointerId, p]]), depart: { item, pointeurs: [p] }, avant: couche('avant'), apres: couche('apres'), poignee: parPoignee ? p : null, bouge: false };
  }
  function bas(e: React.PointerEvent<HTMLElement>, parPoignee = false) {
    if (verso !== null) return; const p = point(e), g = saisie.current; e.currentTarget.setPointerCapture(e.pointerId);
    if (g) { g.doigts.set(e.pointerId, p); g.depart = { item: g.courant, pointeurs: [...g.doigts.values()].slice(0, 2) }; return; }        // un doigt de plus : nouveau départ, sinon l'élément saute
    if (parPoignee && choisi) { saisir(choisi, e, true); return; }
    const l = ordre(s), n = toucher(l, l.map(ratioItem), p[0], p[1], W, H); useDeco.setState({ selection: n < 0 ? null : l[n].id }); if (n >= 0) saisir(l[n], e, false);
  }
  function bouger(e: React.PointerEvent) {
    const g = saisie.current; if (!g || !g.doigts.has(e.pointerId)) return; const p = point(e); g.doigts.set(e.pointerId, p);
    if (!g.bouge && Math.hypot(p[0] - g.depart.pointeurs[0][0], p[1] - g.depart.pointeurs[0][1]) < 3 && g.doigts.size < 2) return; g.bouge = true;
    if (g.poignee) g.courant = poignee(g.item, g.poignee, p, W, H);
    else { const av = g.courant, a = aimanter(geste(g.depart, [...g.doigts.values()].slice(0, 2), W, H), W, H); g.courant = a.item; if ((a.x && av.x !== 0.5) || (a.y && av.y !== 0.5)) navigator.vibrate?.(6); }
    cancelAnimationFrame(image.current);
    image.current = requestAnimationFrame(() => {
      const c = cv.current!.getContext('2d')!, seul: Scene = { ...s, items: s.items.map((i) => (i.id === g.item.id ? g.courant : i)) };
      c.clearRect(0, 0, cv.current!.width, cv.current!.height); c.drawImage(g.avant, 0, 0); drawScene(c, seul, r, cv.current!.width / tw, { seul: g.item.id }); c.drawImage(g.apres, 0, 0); poserCadre(g.courant);
    });
  }
  function haut(e: React.PointerEvent) {
    const g = saisie.current; if (!g || !g.doigts.delete(e.pointerId)) return;
    if (g.doigts.size) { g.depart = { item: g.courant, pointeurs: [...g.doigts.values()] }; return; }
    cancelAnimationFrame(image.current); saisie.current = null; if (g.bouge) changerItem(g.item.id, () => g.courant);            // un geste, une étape d'annulation
  }
  // la molette doit bloquer le défilement : écouteur non passif
  useEffect(() => {
    const c = cv.current!; if (!choisi) return;
    const roue = (e: WheelEvent) => { e.preventDefault(); changerItem(choisi.id, (i) => ({ ...i, scale: Math.min(1.4, Math.max(0.04, i.scale * Math.exp(-e.deltaY * 0.0015))) }), `roue-${choisi.id}`); };
    c.addEventListener('wheel', roue, { passive: false }); return () => c.removeEventListener('wheel', roue);
  }, [choisi]);
  function clavier(e: React.KeyboardEvent) {
    if (e.key === 'Tab' || verso !== null) return;
    const l = ordre(s);
    if (e.key === 'Enter' && l.length) { e.preventDefault(); const n = l.findIndex((i) => i.id === selection); useDeco.setState({ selection: l[(n + 1) % l.length].id }); return; }
    if (!choisi) return; const pas = e.shiftKey ? 0.04 : 0.01, d = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] }[e.key];
    if (d) { e.preventDefault(); changerItem(choisi.id, (i) => ({ ...i, x: Math.min(1.1, Math.max(-0.1, i.x + d[0])), y: Math.min(1.1, Math.max(-0.1, i.y + d[1])) }), `fleche-${choisi.id}`); }
    else if (e.key === '[' || e.key === ']') changerItem(choisi.id, (i) => ({ ...i, rotation: i.rotation + (e.key === ']' ? 0.0873 : -0.0873) }), `tour-${choisi.id}`);
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); supprimer(choisi.id); }
    else if (e.key === 'Escape') useDeco.setState({ selection: null });
  }
  return (
    <div className="pointer-events-auto relative" style={{ width: W, height: H }} onKeyDown={clavier}>
      <canvas ref={cv} tabIndex={0} role="img" aria-label={t('composition')} data-composition className={`block touch-none ${s.canvas === 'alone' || verso !== null ? '' : 'shadow-[0_2px_4px_rgb(38_40_29/.35),-8px_18px_38px_rgb(38_40_29/.4)]'}`} style={{ width: W, height: H }} onPointerDown={(e) => bas(e)} onPointerMove={bouger} onPointerUp={haut} onPointerCancel={haut} />
      {choisi && (
        <div ref={cadre} className="pointer-events-none absolute left-0 top-0 border border-papier outline outline-1 outline-seine">
          <button type="button" aria-label={t('handle')} className="pointer-events-auto absolute -bottom-5.5 -right-5.5 grid size-11 touch-none place-items-center" onPointerDown={(e) => bas(e, true)} onPointerMove={bouger} onPointerUp={haut} onPointerCancel={haut}><i className="block size-4 rounded-full border-2 border-papier bg-seine shadow" /></button>
        </div>
      )}
    </div>
  );
}
