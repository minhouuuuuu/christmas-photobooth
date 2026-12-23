'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { changerPose, derniereVue, supprimer, useDeco } from '@/lib/deco';
import { quandParti } from '@/lib/etapes';
import { derouler } from '@/lib/avance';
import { detacher, dessinerVerso, drawScene, etapesBandes, fondParPas, fondPret, ordre, ratioItem, type Element, type Piece } from '@/lib/scene/dessiner';
import { FORMES, sensDe, sensPossibles, tourner } from '@/lib/scene/formats';
import { aimanter, geste, placerPoignee, poignee, toucher, type Point } from '@/lib/scene/gestes';
import { useLegende } from '@/lib/scene/useLegende';
import { manquants, ressources, type Ressources } from '@/lib/scene/ressources';
import type { Scene } from '@/lib/scene/schema';
import { useStudio } from '@/lib/studio';
import { ajuster, densite as dpr } from './mesures';

/** Ce qui change toute l'image d'un coup : on passe de l'ancienne à la nouvelle en fondu. Un curseur ou une frappe, eux, se suivent en direct. */
const allure = (s: Scene, verso: number | null) => [s.format, s.layout, s.canvas, s.background.kind, s.background.id, s.seed, verso, ...s.strips.map((b) => b.frame)].join();
function fondre(c: HTMLCanvasElement, v: HTMLCanvasElement) {
  const o = v.getAnimations().length ? Number(getComputedStyle(v).opacity) : 0; if (o > 0.02) { const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = o; g.drawImage(v, 0, 0); g.globalAlpha = 1; }      // un fondu en cours : on repart de ce qui est à l'écran
  v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); for (const a of v.getAnimations()) a.cancel(); v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.3, 0, .3, 1)' });
}

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const egaux = <T extends object>(a: T, b: T, sauf: string[]) => (Object.keys({ ...a, ...b }) as (keyof T)[]).every((c) => a[c] === b[c] || sauf.includes(c as string));
/** Deux scènes identiques, hors de l'élément `id` : ce qui l'entoure n'a pas à être redessiné. */
function memeDecor(a: Scene, b: Scene, id: string) {
  const k = id.startsWith('bande-') ? Number(id.slice(6)) : -1; if (a === b) return true;
  return egaux(a, b, ['strips', 'items', 'devant']) && a.strips.length === b.strips.length && a.strips.every((x, i) => egaux(x, b.strips[i], i === k ? ['pose'] : [])) && a.items.length === b.items.length && a.items.every((x, i) => x === b.items[i] || (x.id === id && b.items[i].id === id && x.behindStrip === b.items[i].behindStrip));
}
/** Tout ce qu'il faut pour bouger un élément sans rien redessiner : ce qui est derrière, l'élément et son ombre, ce qui est devant. */
type Calques = { base: Scene; r: Ressources; taille: string; item: Element; avant: HTMLCanvasElement; piece: Piece; apres: HTMLCanvasElement };
const VOL = 340, ralentir = (t: number) => 1 - (1 - t) ** 4;

/** La composition, dessinée par drawScene. Le seul élément DOM posé dessus est la poignée de sélection. */
export function Toile({ scene: s, w, h, prevoir }: { scene: Scene; w: number; h: number; prevoir: boolean }) {
  const t = useTranslations(), photos = useStudio((x) => x.photos), { selection, verso } = useDeco();
  const cv = useRef<HTMLCanvasElement>(null), voile = useRef<HTMLCanvasElement>(null), montree = useRef(''), filmVu = useRef(''), cadre = useRef<HTMLDivElement>(null), bouton = useRef<HTMLButtonElement>(null), coin = useRef(0), r = useMemo(() => ressources(photos), [photos]);
  const { tampon } = useLegende();
  const { tw, W, H } = ajuster(s, w, h);
  // pendant un geste, rien n'est redessiné : la carte graphique déplace l'image de l'élément entre ce qui est derrière lui et ce qui est devant.
  const saisie = useRef<{ item: Element; courant: Element; doigts: Map<number, Point>; depart: { item: Element; pointeurs: Point[] }; cadre: DOMRect; poignee: Point | null; bouge: boolean } | null>(null), image = useRef(0);
  const pile = useRef<HTMLDivElement>(null), calques = useRef<Calques | null>(null), leves = useRef(false), roule = useRef<{ courant: Element; fin: number } | null>(null);
  const vol = useRef<Element | null>(null), vue = useRef(s);      // l'élément qui glisse vers sa nouvelle place, la scène à l'écran

  /** Rend ce qui reste à affiner : les photos montrées à une taille voisine, ou sur le film qu'on quitte, en attendant la bonne. */
  const dessiner = useCallback((x: Scene = s) => {
    const c = cv.current, manque: (() => void)[] = []; if (!c) return manque; const d = dpr(W, H), g = c.getContext('2d')!, a = allure(x, verso);
    if (montree.current && (montree.current !== a || filmVu.current !== x.film.id) && c.width === W * d && c.height === H * d && !calme()) fondre(c, voile.current!);
    montree.current = a;
    if (c.width !== W * d || c.height !== H * d) { c.width = W * d; c.height = H * d; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    if (verso !== null && x.strips[verso]) {
      const f = FORMES[x.format], e = Math.min((c.height * 0.96) / f.h, (c.width * 0.96) / f.w), v = dessinerVerso(x.strips[verso], x.format, tampon, e);
      g.save(); g.shadowColor = 'rgba(38,40,29,.45)'; g.shadowBlur = 9 * d; g.shadowOffsetY = 4 * d; g.drawImage(v, (c.width - v.width) / 2, (c.height - v.height) / 2); g.restore();
    } else { drawScene(g, x, { ...r, manque }, c.width / tw); derniereVue.scene = x; derniereVue.toile = c; }
    if (leves.current) { leves.current = false; pile.current!.replaceChildren(); }      // l'image finie est là : les calques du geste s'effacent
    if (!manque.length) filmVu.current = x.film.id; c.style.opacity = '1'; return manque;
  }, [s, r, W, H, tw, verso, tampon]);

  const choisi = verso === null ? ordre(s).find((i) => i.id === selection) : undefined;
  const poserCadre = useCallback((i: Element, enCours = false) => {
    const b = cadre.current; if (!b) return; const ratio = ratioItem(i), lw = i.scale * W, lh = lw * ratio, m = placerPoignee(i, ratio, W, H, enCours ? coin.current : undefined); coin.current = m.coin;
    if (bouton.current) bouton.current.style.translate = `calc(-50% + ${m.x}px) calc(-50% + ${m.y}px)`;
    Object.assign(b.style, { width: `${lw + 10}px`, height: `${lh + 10}px`, transform: `translate(${i.x * W - lw / 2 - 5}px, ${i.y * H - lh / 2 - 5}px) rotate(${i.rotation}rad)` });
  }, [W, H]);

  // ---------- calques d'un geste ----------
  /** Prépare les calques d'un élément. Tant que le reste de la scène ne change pas, ils servent d'un geste à l'autre. */
  const preparer = useCallback((item: Element): Calques => {
    const base = item.kind === 'bande' ? { ...s, devant: Number(item.id.slice(6)) } : s, d = dpr(W, H), taille = `${W}x${H}@${d}`, l = calques.current;      // une bande saisie passe devant l'autre dès le départ
    const decor = l && l.item.id === item.id && l.taille === taille && l.r === r && memeDecor(l.base, base, item.id) ? l : null; if (decor && decor.item === item) return decor;
    const couche = (quoi: 'avant' | 'apres') => {
      if (decor) return decor[quoi]; const c = l?.[quoi] ?? document.createElement('canvas'), g = c.getContext('2d')!; c.width = W * d; c.height = H * d;      // les deux grandes toiles sont reprises : un téléphone n'en accepte pas beaucoup
      drawScene(g, base, r, c.width / tw, { [quoi]: item.id }); return c;
    };
    return (calques.current = { base, r, taille, item, avant: couche('avant'), piece: detacher(base, item, r, (W * d) / tw), apres: couche('apres') });
  }, [s, r, W, H, tw]);
  /** Pose l'élément détaché : une transformation, aucun dessin. */
  const placer = useCallback((q: Element) => {
    const l = calques.current!, d = dpr(W, H), k = q.scale / l.item.scale, { image: im, ombre: o, decal } = l.piece, tr = (c: HTMLCanvasElement, x: number, y: number) => { c.style.transform = `translate(${q.x * W + x / d - c.width / d / 2}px, ${q.y * H + y / d - c.height / d / 2}px) rotate(${q.rotation}rad) scale(${k})`; };
    tr(im, 0, 0); if (o) tr(o, decal[0], decal[1]);
  }, [W, H]);
  const lever = useCallback((l: Calques) => {
    const c = cv.current!, g = c.getContext('2d')!, d = dpr(W, H), { image: im, ombre: o } = l.piece;
    for (const x of [im, o, l.apres]) if (x) Object.assign(x.style, { position: 'absolute', left: '0', top: '0', width: `${x.width / d}px`, height: `${x.height / d}px`, willChange: x === l.apres ? '' : 'transform' });
    placer(l.item); pile.current!.replaceChildren(...(o ? [o] : []), im, l.apres); leves.current = true;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(l.avant, 0, 0);
  }, [placer, W, H]);
  // retour de l'écran final : la composition est déjà là pendant le passage
  useLayoutEffect(() => {
    const c = cv.current!, { scene: x, toile: v } = derniereVue; if (x !== s || !v || v === c) return;
    c.width = v.width; c.height = v.height; c.getContext('2d')!.drawImage(v, 0, 0); c.style.opacity = '1';
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois, à l'arrivée
  }, []);

  useEffect(() => {
    let vivant = true, annuler = () => {}, minuteur = 0;
    const plusTard = (f: () => void) => { annuler = quandParti(() => { if (!vivant) return; if (saisie.current || roule.current) minuteur = window.setTimeout(() => plusTard(f), 200); else f(); }); };
    // d'abord toute l'image, puis une photo par image du navigateur, puis l'image nette
    const montrer = () => { const l = dessiner(), suite = () => { l.shift()?.(); if (l.length) plusTard(suite); else dessiner(); }; if (l.length) plusTard(suite); };
    // un velours à calculer : l'image d'avant reste, et la page répond, le temps de le tisser
    const tout = () => { if (!fondPret(s)) { void derouler(fondParPas(s), () => vivant).then(() => { if (vivant) plusTard(tout); }); return; } const attente = manquants(s); montrer(); if (attente.length) void Promise.all(attente).then(() => { calques.current = null; if (vivant) plusTard(montrer); }); };
    // une bande a changé de place sans qu'on la tienne (bouton, clavier, annulation) : elle y glisse, puis l'image est redessinée
    const avant = vue.current, id = useDeco.getState().selection; vue.current = s;
    if (avant !== s && id?.startsWith('bande-') && s.canvas !== 'alone' && (vol.current || !leves.current) && !calme() && memeDecor(avant, s, id)) {
      const de = vol.current ?? ordre(avant).find((i) => i.id === id)!, a = ordre(s).find((i) => i.id === id)!, tour = 2 * Math.PI, dr = a.rotation - de.rotation, angle = dr - Math.round(dr / tour) * tour;
      const pas = (t0: number) => { const t = Math.min(1, (performance.now() - t0) / VOL), k = ralentir(t), q = { ...a, x: de.x + (a.x - de.x) * k, y: de.y + (a.y - de.y) * k, scale: de.scale + (a.scale - de.scale) * k, rotation: a.rotation - angle * (1 - k) }; vol.current = t < 1 ? q : null; placer(q); poserCadre(q, t < 1); if (t < 1) image.current = requestAnimationFrame(() => pas(t0)); else plusTard(tout); };
      lever(preparer(a)); pas(performance.now());
    } else { vol.current = null; plusTard(tout); }
    return () => { vivant = false; annuler(); clearTimeout(minuteur); cancelAnimationFrame(image.current); };
  }, [dessiner, s, preparer, lever, placer, poserCadre]);
  // rien ne bouge : les autres sens se préparent par petits morceaux, le bouton répondra tout de suite
  useEffect(() => {
    if (!prevoir || verso !== null) return; let minuteur = 0, l: (() => void)[] | null = null;
    const suite = () => {
      l ??= sensPossibles(s.format).filter((x) => x !== sensDe(s.format)).flatMap((x) => { const y: Scene = { ...s, format: tourner(s.format, x), devant: undefined, strips: s.strips.map((b) => ({ ...b, pose: undefined })) }, a = ajuster(y, w, h); return etapesBandes(y, r, (a.W * dpr(a.W, a.H)) / a.tw); });
      if (!saisie.current) l.shift()?.(); if (l.length) minuteur = window.setTimeout(suite, 40);
    };
    minuteur = window.setTimeout(suite, 700); return () => clearTimeout(minuteur);
  }, [prevoir, verso, s, r, w, h]);

  useEffect(() => { if (choisi && !vol.current) poserCadre(choisi); }, [choisi, poserCadre]);
  // un élément est choisi : ses calques se préparent pendant que rien ne bouge
  useEffect(() => { if (!choisi) return; let id = 0; const f = () => { if (saisie.current || roule.current || leves.current) id = window.setTimeout(f, 160); else preparer(choisi); }; id = window.setTimeout(f, 160); return () => clearTimeout(id); }, [choisi, preparer]);

  // ---------- gestes ----------
  const point = (e: { clientX: number; clientY: number }, b = saisie.current?.cadre ?? cv.current!.getBoundingClientRect()): Point => [e.clientX - b.left, e.clientY - b.top];
  function saisir(item: Element, e: React.PointerEvent, parPoignee: boolean) {
    const cadre = cv.current!.getBoundingClientRect(), p = point(e, cadre); cancelAnimationFrame(image.current); vol.current = null; preparer(item);
    saisie.current = { item, courant: item, doigts: new Map([[e.pointerId, p]]), depart: { item, pointeurs: [p] }, cadre, poignee: parPoignee ? p : null, bouge: false };
  }
  function bas(e: React.PointerEvent<HTMLElement>, parPoignee = false) {
    if (verso !== null) return; finirRoue(); const p = point(e), g = saisie.current; e.currentTarget.setPointerCapture(e.pointerId);
    if (g) { g.doigts.set(e.pointerId, p); g.depart = { item: g.courant, pointeurs: [...g.doigts.values()].slice(0, 2) }; return; }        // un doigt de plus : nouveau départ, sinon l'élément saute
    if (parPoignee && choisi) { saisir(choisi, e, true); return; }
    const l = ordre(s), n = toucher(l, l.map(ratioItem), p[0], p[1], W, H); useDeco.setState({ selection: n < 0 ? null : l[n].id }); if (n >= 0) saisir(l[n], e, false);
  }
  function bouger(e: React.PointerEvent) {
    const g = saisie.current; if (!g || !g.doigts.has(e.pointerId)) return; const p = point(e); g.doigts.set(e.pointerId, p);
    if (!g.bouge) { if (Math.hypot(p[0] - g.depart.pointeurs[0][0], p[1] - g.depart.pointeurs[0][1]) < 3 && g.doigts.size < 2) return; g.bouge = true; lever(preparer(g.item)); }
    if (g.poignee) g.courant = poignee(g.item, g.poignee, p, W, H);
    else { const av = g.courant, a = aimanter(geste(g.depart, [...g.doigts.values()].slice(0, 2), W, H), W, H); g.courant = a.item; if ((a.x && av.x !== 0.5) || (a.y && av.y !== 0.5)) navigator.vibrate?.(6); }
    cancelAnimationFrame(image.current); image.current = requestAnimationFrame(() => { placer(g.courant); poserCadre(g.courant, true); });
  }
  function haut(e: React.PointerEvent) {
    const g = saisie.current; if (!g || !g.doigts.delete(e.pointerId)) return;
    if (g.doigts.size) { g.depart = { item: g.courant, pointeurs: [...g.doigts.values()] }; return; }
    cancelAnimationFrame(image.current); saisie.current = null; if (g.bouge) { placer(g.courant); changerPose(g.item.id, () => g.courant); }            // un geste, une étape d'annulation
  }
  /** La molette agrandit comme un geste : l'image n'est redessinée, et l'étape comptée, qu'une fois la main levée. */
  const finirRoue = useCallback(() => { const g = roule.current; if (!g) return; clearTimeout(g.fin); roule.current = null; changerPose(g.courant.id, () => g.courant); }, []);
  // la molette doit bloquer le défilement : écouteur non passif
  useEffect(() => {
    const c = cv.current!; if (!choisi) return;
    const roue = (e: WheelEvent) => {
      e.preventDefault(); if (saisie.current) return; if (!roule.current) { cancelAnimationFrame(image.current); vol.current = null; lever(preparer(choisi)); roule.current = { courant: choisi, fin: 0 }; }
      const g = roule.current; g.courant = { ...g.courant, scale: Math.min(1.4, Math.max(0.04, g.courant.scale * Math.exp(-e.deltaY * 0.0015))) }; clearTimeout(g.fin); g.fin = window.setTimeout(finirRoue, 160); placer(g.courant); poserCadre(g.courant, true);
    };
    c.addEventListener('wheel', roue, { passive: false }); return () => { c.removeEventListener('wheel', roue); finirRoue(); };
  }, [choisi, preparer, lever, placer, poserCadre, finirRoue]);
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
      <div ref={pile} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" />
      {choisi && (
        <div ref={cadre} className="pointer-events-none absolute left-0 top-0 border border-papier outline outline-1 outline-seine">
          <button ref={bouton} type="button" aria-label={t('handle')} className="pointer-events-auto absolute left-1/2 top-1/2 grid size-11 touch-none place-items-center" onPointerDown={(e) => bas(e, true)} onPointerMove={bouger} onPointerUp={haut} onPointerCancel={haut}><i className="block size-4 rounded-full border-2 border-papier bg-seine shadow" /></button>
        </div>
      )}
    </div>
  );
}
