'use client';
import { useTranslations } from 'next-intl';
import { memo, useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Cadrer } from '@/components/Cadrer';
import { Decor } from '@/components/Decor';
import { Reprendre } from '@/components/Reprendre';
import { depuisCentre, versCentre } from '@/lib/cadrage';
import { useEcran } from '@/lib/ecran';
import { aller, quandParti } from '@/lib/etapes';
import { tirer, type Photo } from '@/lib/film/film';
import { reglage, type FilmId } from '@/lib/film/presets';
import { reordonner } from '@/lib/ordre';
import { renvoyer, useDuo } from '@/lib/distance/duo';
import { usePrevoirAtelier } from '../decorate/prevoir';
import { emplacements, FORMATS } from '@/lib/scene/formats';
import { echanger, remplacer, useStudio } from '@/lib/studio';

const Tirage = memo(function Tirage({ photo, film, w, h }: { photo: Photo; film: FilmId; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null), d = typeof devicePixelRatio === 'number' ? Math.min(2, devicePixelRatio) : 1;
  useEffect(() => quandParti(() => { if (ref.current) tirer(photo, reglage(film), Math.round(w * d), Math.round(h * d), ref.current); }), [photo, film, w, h, d]);
  return <canvas ref={ref} aria-hidden className="block bg-nuage" style={{ width: w, height: h }} />;
});
const ATTENTE = 8000;            // avant l'impression automatique
let montre = false;            // le petit mouvement qui montre qu'une photo se déplace, une fois par visite
const SEUIL = 6;            // en dessous, c'est un appui, pas un glissement
type Saisie = { id: string; de: number; x: number; y: number; pointeur: number; el: HTMLElement; parti: boolean };

export function Planche({ note, surEnvoyer }: { note: string | null; /** À distance : crée le lien pour l'autre personne. */ surEnvoyer: () => void }) {
  const t = useTranslations(), { photos, format, film, auto, regler } = useStudio(), { w: W, h: H } = useEcran();
  const [choisie, setChoisie] = useState<string | null>(null), [cadre, setCadre] = useState(false), [minuterie] = useState(auto), liste = useRef<HTMLUListElement>(null);
  const [glisse, setGlisse] = useState<{ id: string; de: number; vers: number } | null>(null), saisie = useRef<Saisie | null>(null), aGlisse = useRef(false);

  const role = useDuo((s) => s.duo?.role), imprimer = () => { regler({ auto: false }); if (role === 'second') void renvoyer(); aller('print'); };
  usePrevoirAtelier(role !== 'premier' && !glisse && !cadre, 500);

  // en musique, la machine démarre seule au bout de 8 s, sauf si on touche à la planche
  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => { regler({ auto: false }); aller('print'); }, ATTENTE), stop = () => regler({ auto: false });
    addEventListener('pointerdown', stop, { once: true }); addEventListener('keydown', stop, { once: true });
    return () => { clearTimeout(id); removeEventListener('pointerdown', stop); removeEventListener('keydown', stop); };
  }, [auto, regler]);

  // les photos se présentent déjà dans leurs bandes, comme elles sortiront de la machine
  const f = FORMATS[format], n = f.bandes, ecart = 20, panneau = note ? 124 : 92, bas = W < 1024 ? panneau : panneau + 26, cases = emplacements(format);
  const haut = Math.min(H - 72 - bas - 36, 820, ((Math.min(W - 36, 1000) - ecart * (n - 1)) / n) * (f.h / f.w)), k = haut / f.h, large = f.w * k, incline = n === 2 ? 1.6 : 0;
  // toutes les photos partagent un même plan : l'une passe d'une bande à l'autre sans être redessinée
  const centre = (i: number): [number, number] => { const c = cases[i % f.parBande]; return [Math.floor(i / f.parBande) * (large + ecart) + (c.x + c.w / 2) * k, (c.y + c.h / 2) * k]; };
  const pose = (i: number) => { const b = Math.floor(i / f.parBande), c = cases[i % f.parBande]; return `translate(${b * (large + ecart) + large / 2}px, ${haut / 2}px) rotate(${b ? incline : -incline}deg) translate(${c.x * k - large / 2}px, ${c.y * k - haut / 2}px)`; };
  const ordre = glisse ? reordonner(photos, glisse.de, glisse.vers, f.parBande) : photos;
  const i = photos.findIndex((p) => p?.id === choisie), photo = i < 0 ? null : photos[i];

  // la première photo se soulève et glisse un peu vers la deuxième
  const [vx, vy] = [cases[1].x - cases[0].x, cases[1].y - cases[0].y].map((v, _, [a, b]) => (v / Math.hypot(a, b)) * 12);
  useEffect(() => {
    if (montre || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setTimeout(() => {
      const li = liste.current?.firstElementChild; if (!li || saisie.current) return; montre = true;
      li.animate({ zIndex: [2, 2] }, 600); li.firstElementChild!.animate([{ translate: '0 0', scale: 1 }, { translate: `${vx}px ${vy}px`, scale: 1.05 }, { translate: '0 0', scale: 1 }], { duration: 600, easing: 'ease-in-out' });
    }, 1000);
    return () => clearTimeout(id);
  }, [vx, vy]);

  function bouger(e: React.PointerEvent<HTMLElement>) {
    const s = saisie.current; if (!s || e.pointerId !== s.pointeur) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.parti) { if (Math.hypot(dx, dy) < SEUIL) return; s.parti = aGlisse.current = true; e.currentTarget.setPointerCapture(e.pointerId); setChoisie(null); }
    s.el.style.setProperty('--dx', `${dx}px`); s.el.style.setProperty('--dy', `${dy}px`);
    const [x, y] = centre(s.de), loin = (j: number) => { const [a, b] = centre(j); return Math.hypot(a - x - dx, b - y - dy); }, vers = photos.reduce((m, _, j) => (loin(j) < loin(m) ? j : m), s.de);
    if (glisse?.vers !== vers || glisse.id !== s.id) setGlisse({ id: s.id, de: s.de, vers });
  }
  function lacher(garder: boolean) {
    const s = saisie.current; saisie.current = null; if (!s?.parti) return;
    s.el.style.removeProperty('--dx'); s.el.style.removeProperty('--dy'); if (garder && glisse) regler({ photos: ordre }); setGlisse(null);
  }
  function auClavier(e: React.KeyboardEvent, j: number) {
    const pas = { ArrowUp: -f.colonnes, ArrowDown: f.colonnes, ArrowLeft: n > 1 ? -f.parBande : -1, ArrowRight: n > 1 ? f.parBande : 1 }[e.key]; if (!pas) return; e.preventDefault();
    if (j + pas in photos) { const b = e.currentTarget as HTMLElement; echanger(j, j + pas); requestAnimationFrame(() => b.focus()); }
  }

  return (
    <Decor id="bg-4">
      <div aria-hidden className="absolute inset-0" onPointerDown={() => setChoisie(null)} />
      <div className="pointer-events-none absolute inset-x-0 top-18 grid place-items-center" style={{ bottom: bas }}>
        <div data-foyer className="planche" style={{ width: large * n + ecart * (n - 1), height: haut }} onPointerMove={bouger} onPointerUp={() => lacher(true)} onPointerCancel={() => lacher(false)}>
          {Array.from({ length: n }, (_, b) => <div key={b} aria-hidden className="planche-bande" style={{ width: large, height: haut, left: b * (large + ecart), rotate: `${b ? incline : -incline}deg` }} />)}
          <ul ref={liste}>
            {ordre.map((p, j) => { const c = cases[j % f.parBande], porte = p && glisse?.id === p.id; return p && (
              <li key={p.id} data-porte={porte || undefined} style={{ transform: `translate(var(--dx, 0px), var(--dy, 0px)) ${pose(porte ? glisse.de : j)}` }}>
                <button type="button" aria-label={t('photoN', { n: j + 1 })} aria-pressed={choisie === p.id} className="vignette" onKeyDown={(e) => auClavier(e, j)}
                  onPointerDown={(e) => { aGlisse.current = false; if (e.button || saisie.current) return; saisie.current = { id: p.id, de: j, x: e.clientX, y: e.clientY, pointeur: e.pointerId, el: e.currentTarget.parentElement!, parti: false }; }}
                  onClick={() => { if (!aGlisse.current) setChoisie(choisie === p.id ? null : p.id); }}><Tirage photo={p} film={film} w={c.w * k} h={c.h * k} /></button>
              </li>
            ); })}
          </ul>
        </div>
      </div>
      <div className="panneau panneau-bas" style={{ height: panneau }}>
        {note && <p role="status">{note}</p>}
        {auto && <p role="status" className="sr-only">{t('autoPrint', { n: ATTENTE / 1000 })}</p>}
        <div className="deux-boutons">
          {photo ? <>
            {role !== 'fini' && <Bouton variante="secondaire" onClick={() => { regler({ cibles: [i] }); aller('booth'); }}>{t('retakeOne')}</Bouton>}{role !== 'premier' && <Bouton variante="secondaire" onClick={() => setCadre(true)}>{t('crop')}</Bouton>}
          </> : <>
            {role !== 'fini' && <Reprendre variante="secondaire" />}{role === 'premier' ? <Bouton onClick={surEnvoyer}>{t('apartSend')}</Bouton> : <Bouton className="bouton-jauge" onClick={imprimer}>{minuterie && <i aria-hidden className="jauge" data-arret={!auto || undefined} style={{ animationDuration: `${ATTENTE}ms` }} />}{t('printNow')}</Bouton>}
          </>}
        </div>
      </div>
      {cadre && photo && (
        <Cadrer titre={t('crop')} ratio={f.photo[0] / f.photo[1]} taille={[photo.image.width, photo.image.height]} rendu={(w, h) => <Tirage photo={photo} film={film} w={w} h={h} />}
          placement={depuisCentre(photo.image.width, photo.image.height, f.photo[0] / f.photo[1], photo.cadrage)} surFermer={() => { setCadre(false); setChoisie(null); }}
          surChange={(p) => remplacer(i, { ...photo, cadrage: versCentre(photo.image.width, photo.image.height, f.photo[0] / f.photo[1], p) })} />
      )}
    </Decor>
  );
}
