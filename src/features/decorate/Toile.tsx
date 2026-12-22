'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { changerPose, derniereVue, supprimer, useDeco } from '@/lib/deco';
import { quandParti } from '@/lib/etapes';
import { toile } from '@/lib/scene/disposition';
import { dessinerVerso, drawScene, etapesBandes, ordre, ratioItem, type Element } from '@/lib/scene/dessiner';
import { FORMES, sensDe, sensPossibles, tourner } from '@/lib/scene/formats';
import { aimanter, geste, placerPoignee, poignee, toucher, type Point } from '@/lib/scene/gestes';
import { useLegende } from '@/lib/scene/useLegende';
import { manquants, ressources } from '@/lib/scene/ressources';
import type { Scene } from '@/lib/scene/schema';
import { useStudio } from '@/lib/studio';

const dpr = () => Math.min(2, devicePixelRatio || 1);
/** La taille affichée d'une scène dans la place `w` × `h`. */
function ajuster(s: Scene, w: number, h: number) { const [tw, th] = toile(s), k = Math.min(w / tw, h / th); return { tw, W: Math.round(tw * k), H: Math.round(th * k) }; }
/** Ce qui change toute l'image d'un coup : on passe de l'ancienne à la nouvelle en fondu. Un curseur ou une frappe, eux, se suivent en direct. */
const allure = (s: Scene, verso: number | null) => [s.format, s.layout, s.canvas, s.background.kind, s.background.id, s.seed, verso, ...s.strips.map((b) => b.frame)].join();
function fondre(c: HTMLCanvasElement, v: HTMLCanvasElement) {
  const o = v.getAnimations().length ? Number(getComputedStyle(v).opacity) : 0; if (o > 0.02) { const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = o; g.drawImage(v, 0, 0); g.globalAlpha = 1; }      // un fondu en cours : on repart de ce qui est à l'écran
  v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); for (const a of v.getAnimations()) a.cancel(); v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.3, 0, .3, 1)' });
}

/** La composition, dessinée par drawScene. Le seul élément DOM posé dessus est la poignée de sélection. */
export function Toile({ scene: s, w, h, prevoir }: { scene: Scene; w: number; h: number; prevoir: boolean }) {
  const t = useTranslations(), photos = useStudio((x) => x.photos), { selection, verso } = useDeco();
  const cv = useRef<HTMLCanvasElement>(null), voile = useRef<HTMLCanvasElement>(null), montree = useRef(''), filmVu = useRef(''), cadre = useRef<HTMLDivElement>(null), bouton = useRef<HTMLButtonElement>(null), coin = useRef(0), r = useMemo(() => ressources(photos), [photos]);
  const { tampon } = useLegende();
  const { tw, W, H } = ajuster(s, w, h);
  // pendant un geste : la scène avant, l'élément, la scène après. Seul l'élément est redessiné. Une bande saisie passe devant l'autre dès le départ.
  const saisie = useRef<{ base: Scene; item: Element; courant: Element; doigts: Map<number, Point>; depart: { item: Element; pointeurs: Point[] }; avant: HTMLCanvasElement; apres: HTMLCanvasElement; poignee: Point | null; bouge: boolean } | null>(null), image = useRef(0);

  /** Rend ce qui reste à affiner : les photos montrées à une taille voisine, ou sur le film qu'on quitte, en attendant la bonne. */
  const dessiner = useCallback((x: Scene = s) => {
    const c = cv.current, manque: (() => void)[] = []; if (!c) return manque; const d = dpr(), g = c.getContext('2d')!, a = allure(x, verso);
    if (montree.current && (montree.current !== a || filmVu.current !== x.film.id) && c.width === W * d && c.height === H * d && !matchMedia('(prefers-reduced-motion: reduce)').matches) fondre(c, voile.current!);
    montree.current = a;
    if (c.width !== W * d || c.height !== H * d) { c.width = W * d; c.height = H * d; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    if (verso !== null && x.strips[verso]) {
      const f = FORMES[x.format], e = Math.min((c.height * 0.96) / f.h, (c.width * 0.96) / f.w), v = dessinerVerso(x.strips[verso], x.format, tampon, e);
      g.save(); g.shadowColor = 'rgba(38,40,29,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.drawImage(v, (c.width - v.width) / 2, (c.height - v.height) / 2); g.restore();
    } else { drawScene(g, x, { ...r, manque }, c.width / tw); derniereVue.scene = x; derniereVue.toile = c; }
    if (!manque.length) filmVu.current = x.film.id; c.style.opacity = '1'; return manque;
  }, [s, r, W, H, tw, verso, tampon]);
  // retour de l'écran final : la composition est déjà là pendant le passage
  useLayoutEffect(() => {
    const c = cv.current!, { scene: x, toile: v } = derniereVue; if (x !== s || !v || v === c) return;
    c.width = v.width; c.height = v.height; c.getContext('2d')!.drawImage(v, 0, 0); c.style.opacity = '1';
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois, à l'arrivée
  }, []);

  useEffect(() => {
    let vivant = true, annuler = () => {}, minuteur = 0;
    const plusTard = (f: () => void) => { annuler = quandParti(() => { if (!vivant) return; if (saisie.current) minuteur = window.setTimeout(() => plusTard(f), 200); else f(); }); };
    // d'abord toute l'image, puis une photo par image du navigateur, puis l'image nette
    const montrer = () => { const l = dessiner(), suite = () => { l.shift()?.(); if (l.length) plusTard(suite); else dessiner(); }; if (l.length) plusTard(suite); };
    plusTard(() => { const attente = manquants(s); montrer(); if (attente.length) void Promise.all(attente).then(() => { if (vivant) plusTard(montrer); }); });
    return () => { vivant = false; annuler(); clearTimeout(minuteur); };
  }, [dessiner, s]);
  // rien ne bouge : les autres sens se préparent par petits morceaux, le bouton répondra tout de suite
  useEffect(() => {
    if (!prevoir || verso !== null) return; let minuteur = 0, l: (() => void)[] | null = null;
    const suite = () => {
      l ??= sensPossibles(s.format).filter((x) => x !== sensDe(s.format)).flatMap((x) => { const y: Scene = { ...s, format: tourner(s.format, x), devant: undefined, strips: s.strips.map((b) => ({ ...b, pose: undefined })) }, a = ajuster(y, w, h); return etapesBandes(y, r, (a.W * dpr()) / a.tw); });
      if (!saisie.current) l.shift()?.(); if (l.length) minuteur = window.setTimeout(suite, 40);
    };
    minuteur = window.setTimeout(suite, 700); return () => clearTimeout(minuteur);
  }, [prevoir, verso, s, r, w, h]);

  const choisi = verso === null ? ordre(s).find((i) => i.id === selection) : undefined;
  const poserCadre = useCallback((i: Element, enCours = false) => {
    const b = cadre.current; if (!b) return; const ratio = ratioItem(i), lw = i.scale * W, lh = lw * ratio, m = placerPoignee(i, ratio, W, H, enCours ? coin.current : undefined); coin.current = m.coin;
    if (bouton.current) bouton.current.style.translate = `calc(-50% + ${m.x}px) calc(-50% + ${m.y}px)`;
    Object.assign(b.style, { width: `${lw + 10}px`, height: `${lh + 10}px`, transform: `translate(${i.x * W - lw / 2 - 5}px, ${i.y * H - lh / 2 - 5}px) rotate(${i.rotation}rad)` });
  }, [W, H]);
  useEffect(() => { if (choisi) poserCadre(choisi); }, [choisi, poserCadre]);

  // ---------- gestes ----------
  const point = (e: { clientX: number; clientY: number }): Point => { const b = cv.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  function saisir(item: Element, e: React.PointerEvent, parPoignee: boolean) {
    const base = item.kind === 'bande' ? { ...s, devant: Number(item.id.slice(6)) } : s;
    const couche = (quoi: 'avant' | 'apres') => { const c = document.createElement('canvas'); c.width = W * dpr(); c.height = H * dpr(); drawScene(c.getContext('2d')!, base, r, c.width / tw, { [quoi]: item.id }); return c; };
    const p = point(e); saisie.current = { base, item, courant: item, doigts: new Map([[e.pointerId, p]]), depart: { item, pointeurs: [p] }, avant: couche('avant'), apres: couche('apres'), poignee: parPoignee ? p : null, bouge: false };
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
      const c = cv.current!.getContext('2d')!, q = g.courant, b0 = g.base, seul: Scene = q.kind === 'bande' ? { ...b0, strips: b0.strips.map((b, i) => (`bande-${i}` === q.id ? { ...b, pose: { x: q.x, y: q.y, scale: q.scale, rotation: q.rotation } } : b)) } : { ...b0, items: b0.items.map((i) => (i.id === q.id ? q : i)) };
      c.clearRect(0, 0, cv.current!.width, cv.current!.height); c.drawImage(g.avant, 0, 0); drawScene(c, seul, r, cv.current!.width / tw, { seul: g.item.id }); c.drawImage(g.apres, 0, 0); poserCadre(g.courant, true);
    });
  }
  function haut(e: React.PointerEvent) {
    const g = saisie.current; if (!g || !g.doigts.delete(e.pointerId)) return;
    if (g.doigts.size) { g.depart = { item: g.courant, pointeurs: [...g.doigts.values()] }; return; }
    cancelAnimationFrame(image.current); saisie.current = null; if (g.bouge) changerPose(g.item.id, () => g.courant);            // un geste, une étape d'annulation
  }
  // la molette doit bloquer le défilement : écouteur non passif
  useEffect(() => {
    const c = cv.current!; if (!choisi) return;
    const roue = (e: WheelEvent) => { e.preventDefault(); changerPose(choisi.id, (i) => ({ ...i, scale: Math.min(1.4, Math.max(0.04, i.scale * Math.exp(-e.deltaY * 0.0015))) }), `roue-${choisi.id}`); };
    c.addEventListener('wheel', roue, { passive: false }); return () => c.removeEventListener('wheel', roue);
  }, [choisi]);
  function clavier(e: React.KeyboardEvent) {
    if (e.key === 'Tab' || verso !== null) return;
    const l = ordre(s);
    if (e.key === 'Enter' && l.length) { e.preventDefault(); const n = l.findIndex((i) => i.id === selection); useDeco.setState({ selection: l[(n + 1) % l.length].id }); return; }
    if (!choisi) return; const pas = e.shiftKey ? 0.04 : 0.01, d = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] }[e.key];
    if (d) { e.preventDefault(); changerPose(choisi.id, (i) => ({ ...i, x: Math.min(1.1, Math.max(-0.1, i.x + d[0])), y: Math.min(1.1, Math.max(-0.1, i.y + d[1])) }), `fleche-${choisi.id}`); }
    else if (e.key === '[' || e.key === ']') changerPose(choisi.id, (i) => ({ ...i, rotation: i.rotation + (e.key === ']' ? 0.0873 : -0.0873) }), `tour-${choisi.id}`);
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (choisi.kind !== 'bande') supprimer(choisi.id); }
    else if (e.key === 'Escape') useDeco.setState({ selection: null });
  }
  return (
    <div className="pointer-events-auto relative" style={{ width: W, height: H }} onKeyDown={clavier}>
      <canvas ref={cv} tabIndex={0} role="img" aria-label={t('composition')} data-composition data-foyer className={`block touch-none opacity-0 transition-opacity duration-200 ${s.canvas === 'alone' || verso !== null ? '' : 'shadow-[0_2px_4px_rgb(38_40_29/.35),-8px_18px_38px_rgb(38_40_29/.4)]'}`} style={{ width: W, height: H }} onPointerDown={(e) => bas(e)} onPointerMove={bouger} onPointerUp={haut} onPointerCancel={haut} />
      <canvas ref={voile} aria-hidden className="pointer-events-none absolute inset-0 opacity-0" style={{ width: W, height: H }} />
      {choisi && (
        <div ref={cadre} className="pointer-events-none absolute left-0 top-0 border border-papier outline outline-1 outline-seine">
          <button ref={bouton} type="button" aria-label={t('handle')} className="pointer-events-auto absolute left-1/2 top-1/2 grid size-11 touch-none place-items-center" onPointerDown={(e) => bas(e, true)} onPointerMove={bouger} onPointerUp={haut} onPointerCancel={haut}><i className="block size-4 rounded-full border-2 border-papier bg-seine shadow" /></button>
        </div>
      )}
    </div>
  );
}
