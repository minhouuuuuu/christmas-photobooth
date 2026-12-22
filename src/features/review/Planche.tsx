'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Decor } from '@/components/Decor';
import { useEcran } from '@/lib/ecran';
import { aller } from '@/lib/etapes';
import { fenetre, tirer, type Photo } from '@/lib/film/film';
import { reglage, type FilmId } from '@/lib/film/presets';
import { FORMATS } from '@/lib/scene/formats';
import { echanger, remplacer, useStudio, vider } from '@/lib/studio';

function Tirage({ photo, film, w, h }: { photo: Photo; film: FilmId; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null), d = typeof devicePixelRatio === 'number' ? Math.min(2, devicePixelRatio) : 1;
  useEffect(() => { const id = requestAnimationFrame(() => { if (ref.current) tirer(photo, reglage(film), Math.round(w * d), Math.round(h * d), ref.current); }); return () => cancelAnimationFrame(id); }, [photo, film, w, h, d]);
  return <canvas ref={ref} aria-hidden className="block bg-nuage" style={{ width: w, height: h }} />;
}

export function Planche({ note }: { note: string | null }) {
  const t = useTranslations(), { photos, format, film, auto, regler } = useStudio(), { w: W, h: H } = useEcran();
  const [choisie, setChoisie] = useState<number | null>(null);
  const [mode, setMode] = useState<'echange' | 'cadre' | null>(null);
  const [reste, setReste] = useState(3);

  // en musique, la machine démarre seule au bout de 3 s, sauf si on touche à la planche
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setReste((r) => r - 1), 1000), stop = () => regler({ auto: false });
    addEventListener('pointerdown', stop, { once: true }); addEventListener('keydown', stop, { once: true });
    return () => { clearInterval(id); removeEventListener('pointerdown', stop); removeEventListener('keydown', stop); };
  }, [auto, regler]);
  useEffect(() => { if (auto && reste <= 0) { regler({ auto: false }); aller('print'); } }, [auto, reste, regler]);

  const f = FORMATS[format], ratio = f.photo[0] / f.photo[1], bandes = f.bandes;
  // une colonne par bande sur téléphone, une ligne par bande sur grand écran
  const etroit = W < 700, cols = etroit ? 2 : format === 'pair4' || format === 'strip4' ? 4 : 3, rangs = Math.ceil(photos.length / cols);
  const e = 8, largeur = Math.min((Math.min(W - 24, 980) - 32 - e * (cols - 1)) / cols, ((H - 76 - 176 - 56 - e * (rangs - 1)) / rangs) * ratio), hauteur = largeur / ratio;
  const ordre = etroit && bandes === 2 ? Array.from({ length: 8 }, (_, k) => (k % 2) * 4 + (k >> 1)) : photos.map((_, k) => k);

  function toucher(k: number) {
    if (mode === 'echange' && choisie !== null) { if (k !== choisie) echanger(choisie, k); setMode(null); setChoisie(null); return; }
    setMode(null); setChoisie(k === choisie ? null : k);
  }
  const photo = choisie !== null ? photos[choisie] : null;

  return (
    <Decor id="bg-4">
      <div className="absolute inset-x-0 bottom-44 top-19 grid place-items-center">
        {mode === 'cadre' && photo && choisie !== null
          ? <Cadreur photo={photo} film={film} ratio={ratio} place={{ w: Math.min(W - 56, 680), h: H - 76 - 176 - 90 }} surChange={(p) => remplacer(choisie, p)} />
          : (
            <ul className="grid bg-papier p-4 shadow-[0_2px_4px_rgb(38_40_29/.3),0_18px_40px_rgb(38_40_29/.35)]" style={{ gridTemplateColumns: `repeat(${cols}, ${largeur}px)`, gap: e }}>
              {ordre.map((k) => { const p = photos[k]; return p && (
                <li key={k} className={etroit && bandes === 2 && k >= 4 ? 'pl-0' : ''}>
                  <button type="button" aria-label={t('photoN', { n: k + 1 })} aria-pressed={choisie === k} onClick={() => toucher(k)} className="vignette"><Tirage photo={p} film={film} w={largeur} h={hauteur} /></button>
                </li>
              ); })}
            </ul>
          )}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-44 flex-col items-center justify-center gap-2 bg-papier px-3 pb-[env(safe-area-inset-bottom)]">
        {mode === 'cadre' ? <Bouton onClick={() => { setMode(null); setChoisie(null); }}>{t('done')}</Bouton>
          : mode === 'echange' ? <><p>{t('swapHint')}</p><Bouton variante="discret" onClick={() => setMode(null)}>{t('close')}</Bouton></>
          : photo && choisie !== null ? (
            <>
              <Bouton onClick={() => { regler({ cibles: [choisie] }); aller('booth'); }}>{t('retakeOne')}</Bouton>
              <div className="flex gap-2"><Bouton variante="secondaire" onClick={() => setMode('echange')}>{t('swapPlaces')}</Bouton><Bouton variante="secondaire" onClick={() => setMode('cadre')}>{t('crop')}</Bouton></div>
            </>
          ) : (
            <>
              <Bouton onClick={() => { regler({ auto: false }); aller('print'); }}>{t('printNow')}</Bouton>
              <p role="status" className="min-h-6 text-center">{auto ? t('autoPrint', { n: Math.max(1, reste) }) : note}</p>
              <Bouton variante="discret" onClick={() => { vider(); aller('booth'); }}>{t('startOver')}</Bouton>
            </>
          )}
      </div>
    </Decor>
  );
}

/** Recadrer : glisser l'image, zoomer au curseur. Clavier : flèches sur l'image. */
function Cadreur({ photo, film, ratio, place, surChange }: { photo: Photo; film: FilmId; ratio: number; place: { w: number; h: number }; surChange: (p: Photo) => void }) {
  const t = useTranslations(), w = Math.min(place.w, place.h * ratio), h = w / ratio, depart = useRef<{ x: number; y: number; c: Photo['cadrage'] } | null>(null);
  const { image, cadrage: c } = photo, f = fenetre(image.width, image.height, ratio, c);
  const poser = (x: number, y: number, zoom: number) => {
    // on garde le centre dans la zone utile, sinon le doigt « patine » au bord
    const g = fenetre(image.width, image.height, ratio, { x, y, zoom }); surChange({ ...photo, cadrage: { x: (g.x + g.w / 2) / image.width, y: (g.y + g.h / 2) / image.height, zoom } });
  };
  return (
    <div className="bg-papier p-4 shadow-[0_18px_40px_rgb(38_40_29/.35)]">
      <div
        tabIndex={0} role="group" aria-label={t('crop')} className="cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); depart.current = { x: e.clientX, y: e.clientY, c }; }}
        onPointerMove={(e) => { const d = depart.current; if (d) poser(d.c.x - ((e.clientX - d.x) / w) * (f.w / image.width), d.c.y - ((e.clientY - d.y) / h) * (f.h / image.height), c.zoom); }}
        onPointerUp={() => { depart.current = null; }} onPointerCancel={() => { depart.current = null; }}
        onKeyDown={(e) => { const p = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (p) { e.preventDefault(); poser(c.x + p[0] * 0.02, c.y + p[1] * 0.02, c.zoom); } }}
      ><Tirage photo={photo} film={film} w={w} h={h} /></div>
      <label className="mt-3 flex items-center gap-3">{t('zoomIn')}<input type="range" min={1} max={3} step={0.01} value={c.zoom} onChange={(e) => poser(c.x, c.y, Number(e.target.value))} className="h-11 flex-1 accent-seine" /></label>
    </div>
  );
}
