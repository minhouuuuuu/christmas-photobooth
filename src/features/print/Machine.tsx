'use client';
import { FICHIER } from '@/config';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Decor } from '@/components/Decor';
import { audio } from '@/lib/audio/moteur';
import { impression, papier as sonPapier, type Repere } from '@/lib/audio/bruitages';
import { animation } from '@/lib/avance';
import { useEcran } from '@/lib/ecran';
import { aller, quandParti } from '@/lib/etapes';
import { densite } from '@/lib/image';
import { graineDe, reglage } from '@/lib/film/presets';
import { useCadeau } from '@/lib/cadeau';
import { garderFichiers } from '@/lib/garder';
import { enBlob } from '@/lib/encoder';
import { dessinerBande, dessinerVerso } from '@/lib/scene/dessiner';
import { ressources } from '@/lib/scene/ressources';
import { FORMATS } from '@/lib/scene/formats';
import { dateCourte } from '@/lib/scene/legende';
import { useLegende } from '@/lib/scene/useLegende';
import { fente, laque, moulure, rng, vis } from '@/lib/skins/skins';
import { TEINTES } from '@/lib/skins/tet';
import { useStudio } from '@/lib/studio';
import { usePrevoirAtelier } from '../decorate/prevoir';
import { useRecommencer } from '../finish/Recommencer';
import type { Photo } from '@/lib/film/film';
import { avance, chute, voile } from './chute';
import { preparer } from '../booth/dessin';

const doux = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Machine() {
  const t = useTranslations(), langue = useLocale(), { photos, format, film } = useStudio(), { w: W, h: H } = useEcran();
  const f = FORMATS[format], n = f.bandes;
  const [fini, setFini] = useState(false);
  const [enMain, setEnMain] = useState<number | null>(null), ouvrirAtelier = usePrevoirAtelier(true, 400);
  const mur = useRef<HTMLCanvasElement>(null), bac = useRef<HTMLCanvasElement>(null), voyant = useRef<HTMLSpanElement>(null);
  const bandes = useRef<(HTMLDivElement | null)[]>([]), presser = useRef<() => void>(() => {});

  // ---------- géométrie ----------
  const bas = 128, L = Math.min(W - 24, format === 'sheet6' ? 560 : 520), X = (W - L) / 2, Y = 72, T = H - Y - bas - 12;
  const bacH = Math.min(118, T * 0.2), yFente = Y + 44, ratio = f.w / f.h, zone = Y + T - bacH - 14 - yFente;
  const h = Math.min(zone * 0.78, (L * (n === 2 ? 0.44 : 0.8)) / ratio), w = h * ratio, enfonce = Math.min(46, h * 0.12);
  const tombe = Y + T - bacH - 14 + enfonce - (yFente + h);
  const graine = graineDe(photos[0]?.id ?? 'x');
  const fins = useMemo(() => { const r = rng(graine % 9973 + 1); return Array.from({ length: n }, (_, k) => ({ x: n === 2 ? (k ? 0.5 : -0.52) + (r() - 0.5) * 0.14 : (r() - 0.5) * 0.1, a: n === 2 ? (k ? 5.5 : -3.5) + (r() - 0.5) * 3 : -2.5 + r() * 2 })); }, [graine, n]);

  // ---------- bandes ----------
  const { legende, tampon } = useLegende(), mot = useCadeau((s) => s.cadeau?.message ?? '');
  const rendreBande = (k: number, echelle: number) =>
    dessinerBande({ photoIds: (photos as Photo[]).slice(k * f.parBande, (k + 1) * f.parBande).map((p) => p.id), frame: 'trang', caption: legende, back: { message: '' } }, format, reglage(film), ressources(photos), echelle, false);
  const rendreDos = (echelle: number) => dessinerVerso({ photoIds: [], frame: 'trang', caption: '', back: { message: mot } }, format, tampon, echelle);
  const [dos, setDos] = useState(false), [garde, setGarde] = useState(false);
  useEffect(() => {
    let vivant = true;
    quandParti(() => {
      if (!vivant) return;
      bandes.current.forEach((b, k) => { if (!b) return; const c = rendreBande(k, 0.4); c.className = 'absolute inset-0 h-full w-full'; b.querySelector('canvas')?.remove(); b.prepend(c); });
    });
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- les photos ne changent pas pendant l'impression
  }, [photos, film, legende]);

  useEffect(() => {
    const m = preparer(mur.current!, L, T), k = 1;
    laque(m, L, T, { reflet: TEINTES.reflet, base: TEINTES.caisse, seed: 4 }); moulure(m, 0, 0, L, T, { reflet: TEINTES.reflet, e: 8 * k }); moulure(m, 16, 16, L - 32, T - 32, { reflet: TEINTES.reflet, e: 5 });
    const fw = w + 26; fente(m, (L - fw) / 2, yFente - Y - 6, fw, 11); for (const x of [30, L - 30]) for (const y of [30, T - 30]) vis(m, x, y, 3.4, x + y);
    const bw = L - 56, b = preparer(bac.current!, bw, bacH); laque(b, bw, bacH, { reflet: TEINTES.reflet, base: TEINTES.bac, seed: 9 }); moulure(b, 0, 0, bw, bacH, { reflet: TEINTES.reflet, e: 7 }); moulure(b, 18, 18, bw - 36, bacH - 36, { reflet: TEINTES.reflet, e: 4 });
  }, [L, T, Y, w, bacH, yFente]);

  // ---------- la scène ----------
  const poser = useRef<(k: number, a: number, y: number, rebond: number, v: number) => void>(() => {});
  useEffect(() => {
    poser.current = (k, a, y, rebond, v) => {
      const b = bandes.current[k]; if (!b) return; const d = fins[k];
      b.style.visibility = a > 0 ? 'visible' : 'hidden';
      b.style.transform = `translate(${d.x * w * y}px, ${-(1 - a) * h + tombe * y - rebond}px) rotate(${d.a * y}deg)`;
      b.style.clipPath = y > 0 ? 'none' : `inset(${(1 - a) * 100}% 0 0 0)`;
      (b.lastElementChild as HTMLElement).style.opacity = String(v);
      b.dataset.avance = a.toFixed(2);
    };
    if (fini) fins.forEach((_, k) => poser.current(k, 1, 1, 0, 0));
  }, [fins, w, h, tombe, fini]);

  useEffect(() => {
    const a = audio(), son = a && a.ctx.state === 'running' ? a : null, sourd = new OfflineAudioContext(1, 1, 44100);
    const maintenant = () => (son ? son.ctx.currentTime - Math.min(0.5, son.ctx.outputLatency || 0) : performance.now() / 1000);
    let bus: GainNode | null = null, image = 0, cree: Repere[] = [], appuis = 0, base = Array<number>(n).fill(0), touches = new Set<number>(), fin = 0, vivant = true;
    // Son et image viennent des mêmes repères : pour accélérer, on reprogramme les deux.
    const programmer = (premiere: number, duree: number, dans: number) => {
      bus?.disconnect(); bus = null; const t0 = (son ? son.ctx.currentTime : performance.now() / 1000) + dans;
      let r;
      if (son) { bus = son.ctx.createGain(); bus.connect(son.bruitages); r = impression(son.ctx, bus, t0, { bandes: n - premiere, duree }); }
      else { r = impression(sourd, sourd.destination, 0, { bandes: n - premiere, duree }); r.reperes.forEach((x) => { x.debut += t0; x.lacher += t0; x.impact += t0; x.acoups.forEach((c) => { c.t += t0; }); }); r.fin += t0; }
      cree = [...cree.slice(0, premiere), ...r.reperes]; fin = r.fin;
    };
    animation.enCours = true;
    const terminer = () => { animation.enCours = false; cancelAnimationFrame(image); fins.forEach((_, k) => poser.current(k, 1, 1, 0, 0)); if (voyant.current) voyant.current.dataset.on = 'non'; setFini(true); };
    const etatA = (k: number, x: number) => base[k] + (1 - base[k]) * avance(cree[k], x);
    const boucle = () => {
      if (!vivant) return; const x = maintenant();
      cree.forEach((r, k) => { const c = chute(r, x); poser.current(k, etatA(k, x), c.y, c.rebond, voile(r, x)); if (x >= r.impact && !touches.has(k)) { touches.add(k); navigator.vibrate?.(18); } });
      if (voyant.current) voyant.current.dataset.on = cree.some((r) => x >= r.debut && x < r.lacher) ? 'oui' : 'non';
      if (x > fin + 1.1) terminer(); else image = requestAnimationFrame(boucle);
    };
    presser.current = () => {
      if (!vivant || cree.length === 0) return; appuis++; const x = maintenant(), k = cree.findIndex((r) => x < r.lacher);
      if (appuis > 1 || k < 0) { bus?.disconnect(); cree = []; terminer(); return; }
      base = base.map((b, j) => (j === k ? etatA(k, x) : b)); touches = new Set([...touches].filter((j) => j < k)); programmer(k, 0.8, 0.02);
    };
    if (son) { son.musique.gain.setTargetAtTime(0.3, son.ctx.currentTime, 0.07); }
    programmer(0, 2.8, doux() ? 0.05 : 0.7);
    if (doux()) { cree = []; image = requestAnimationFrame(terminer); } else image = requestAnimationFrame(boucle);
    return () => { vivant = animation.enCours = false; cancelAnimationFrame(image); if (bus) bus.disconnect(); if (son) son.musique.gain.setTargetAtTime(0.8, son.ctx.currentTime, 0.07); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la scène se joue une fois, le redimensionnement passe par `poser`
  }, []);

  // ---------- garder l'image ----------
  async function telecharger(k: number | null, verso = false) {
    const l = verso ? [rendreDos(1)] : k === null ? fins.map((_, j) => rendreBande(j, 1)) : [rendreBande(k, 1)], c = document.createElement('canvas');
    c.width = l.reduce((s, x) => s + x.width, 0); c.height = l[0].height; const x = c.getContext('2d')!; l.reduce((s, b) => { x.drawImage(b, s, 0); return s + b.width; }, 0);
    const b = await enBlob(c, 'image/jpeg', 0.93), nom = `${FICHIER}-${dateCourte(new Date())}${k === null ? '' : `-${k + 1}`}${verso ? '-dos' : ''}.jpg`;
    const ok = await garderFichiers([new File([b], nom, { type: b.type })]); if (ok) { setGarde(true); useStudio.setState({ sauvee: true }); } return ok;
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- la bande ne change pas tant qu'on la tient
  const ouvrirBande = useCallback(() => { const css = Math.min(H * 0.72, 900), e = Math.min(1, (css * densite((css * f.w) / f.h, css)) / f.h); return dos ? rendreDos(e) : rendreBande(enMain ?? 0, e); }, [enMain, dos, H]);
  const { recommencer, demande } = useRecommencer(() => telecharger(null));
  function froisser() { const a = audio(); if (a) sonPapier(a.ctx, a.bruitages, a.ctx.currentTime + 0.01); }
  const nomBande = (k: number) => (n === 2 ? t(k ? 'forThem' : 'forYou') : t('photoN', { n: 1 }));

  return (
    <Decor id="bg-4">
      <div lang={langue} data-fini={fini} className="absolute inset-0" onClick={() => { if (!fini) presser.current(); }}>
        <canvas ref={mur} aria-hidden className="absolute shadow-[-14px_22px_40px_rgb(38_40_29/.55)]" style={{ left: X, top: Y }} />
        <span ref={voyant} aria-hidden data-on="non" className="voyant" style={{ left: X + L / 2 + w / 2 + 40 > X + L - 26 ? X + L - 34 : X + L / 2 + w / 2 + 46, top: yFente - 26 }} />
        {fins.map((_, k) => (
          <div key={k} ref={(b) => { bandes.current[k] = b; }} className="absolute invisible bg-[#FBFBF6] shadow-[0_1px_2px_rgb(38_40_29/.4),-6px_10px_18px_rgb(38_40_29/.35)]" style={{ left: W / 2 - w / 2, top: yFente, width: w, height: h }}>
            {fini && <button type="button" aria-label={nomBande(k)} onClick={() => { froisser(); setDos(false); setEnMain(k); }} className="absolute inset-0 z-10" />}
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-[#F6F1E2]" />
          </div>
        ))}
        <canvas ref={bac} data-foyer aria-hidden className="pointer-events-none absolute shadow-[0_-3px_8px_rgb(20_14_8/.45)]" style={{ left: X + 28, top: Y + T - bacH - 14 }} />
        {fini && mot && <button type="button" onClick={() => { froisser(); setDos(true); setEnMain(0); }} className="mot-cadeau" style={{ left: W / 2, top: Y + T - 14 - bacH / 2 }}>{t('giftWaiting')}</button>}
      </div>
      <p role="status" className="sr-only">{fini ? t('oneEach') : t('printing')}</p>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 px-3 pb-[max(16px,env(safe-area-inset-bottom))]" style={{ height: bas }}>
        {enMain !== null ? null : fini
          ? <div className="actions-bac"><Bouton onClick={() => aller('decorate', { remplacer: true, avec: ouvrirAtelier })}>{t('decorate')}</Bouton><Bouton variante="papier" onClick={() => { setGarde(false); void telecharger(null); }}>{t(garde ? 'saved' : 'save')}</Bouton><Bouton variante="discret" className="sur-sombre ombre-texte" onClick={() => recommencer()}>{t('takeMore')}</Bouton></div>
          : <p className="etiquette">{t('printing')} {t('speedUp')}</p>}
      </div>
      {demande}
      {enMain !== null && <EnMain titre={nomBande(enMain)} canvas={ouvrirBande} surGarder={() => void telecharger(enMain, dos)} surTourner={mot && enMain === 0 ? () => { froisser(); setDos(!dos); } : undefined} dos={dos} surFermer={() => setEnMain(null)} />}
    </Decor>
  );
}

function EnMain({ titre, canvas, dos, surGarder, surTourner, surFermer }: { titre: string; canvas: () => HTMLCanvasElement; dos: boolean; surGarder: () => void; surTourner?: () => void; surFermer: () => void }) {
  const t = useTranslations(), boite = useRef<HTMLDialogElement>(null), place = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = boite.current!, c = canvas(); c.className = 'block h-full w-auto'; place.current!.replaceChildren(c); if (!b.open) b.showModal(); }, [canvas]);
  return (
    <dialog ref={boite} onClose={surFermer} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="en-main">
      <h2 className="text-[length:var(--t-20)] tracking-normal">{titre}</h2>
      <div ref={place} className="h-[min(72svh,900px)] -rotate-1 shadow-[0_2px_4px_rgb(38_40_29/.4),0_20px_50px_rgb(38_40_29/.6)]" />
      <div className="flex gap-2 max-[420px]:[&>button]:px-3"><Bouton onClick={surGarder}>{t('save')}</Bouton>{surTourner && <Bouton variante="papier" onClick={surTourner}>{t(dos ? 'front' : 'seeBack')}</Bouton>}<Bouton variante="papier" onClick={() => boite.current?.close()}>{t('close')}</Bouton></div>
    </dialog>
  );
}
