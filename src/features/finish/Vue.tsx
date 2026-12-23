'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { derniereVue } from '@/lib/deco';
import { places, toile } from '@/lib/scene/disposition';
import type { Scene } from '@/lib/scene/schema';
import type { ImageFinie } from './images';
import type { VideoFinie } from './video';

const OMBRE = 'shadow-[0_2px_4px_rgb(38_40_29/.35),-8px_18px_38px_rgb(38_40_29/.4)]', DUREE = 420, COURBE = 'cubic-bezier(.32, .72, 0, 1)';
const ratio = (s: Scene) => { const [w, h] = toile(s); return { '--r': w / h } as React.CSSProperties; };
/** La part de l'image qu'occupe une bande : ce qui doit rester immobile d'un format à l'autre. */
const part = (s: Scene) => places(s)[0].w / toile(s)[0];

/** L'image finale. D'un format à l'autre, l'ancienne et la nouvelle se fondent, bandes l'une sur l'autre : seul le décor change de forme. */
export function Vue({ scene: s, image, video }: { scene: Scene; image: ImageFinie | undefined; /** Le timelapse, posé sur l'image. */ video: VideoFinie | null }) {
  const t = useTranslations(), boite = useRef<HTMLDivElement>(null), [couches, setCouches] = useState<ImageFinie[]>([]), [depart] = useState(() => (derniereVue.scene === s ? s : null));
  if (image && image !== couches[couches.length - 1]) setCouches([...couches.filter((c) => c !== image), image]);
  // l'export demande un instant : d'ici là, la vue de l'atelier, dans la même boîte que l'image finale
  const montrer = useCallback((c: HTMLCanvasElement | null) => { const v = derniereVue.toile; if (c && v) c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height); }, []);

  useLayoutEffect(() => {
    const els = [...boite.current!.querySelectorAll('img')], n = els.length - 1; if (n < 1) { for (const e of els) for (const a of e.getAnimations()) a.cancel(); return; }
    const doux = matchMedia('(prefers-reduced-motion: reduce)').matches, bande = (k: number) => els[k].offsetWidth * part(couches[k].scene), fin = bande(n);
    // on repart de ce qui est à l'écran : un autre format demandé en route ne fait rien sauter
    const animer = (e: HTMLElement, de: { opacity: string; transform: string } | null, k: number, opacite: number) => {
      const c = getComputedStyle(e), a = de ?? { opacity: c.opacity, transform: c.transform === 'none' ? 'scale(1)' : c.transform }; for (const x of e.getAnimations()) x.cancel();
      if (!doux) e.animate([{ transform: a.transform }, { transform: `scale(${k})` }], { duration: DUREE, easing: COURBE, fill: 'forwards' });
      return e.animate([{ opacity: a.opacity }, { opacity: opacite }], { duration: opacite ? 200 : 220, delay: opacite ? 0 : 140, easing: 'ease-out', fill: 'both' });
    };
    const neuve = !els[n].getAnimations().length && !els[n].dataset.vue; els[n].dataset.vue = '';
    for (let k = 0; k < n; k++) animer(els[k], null, fin / bande(k), 0);
    animer(els[n], neuve ? { opacity: '0', transform: `scale(${bande(n - 1) / fin})` } : null, 1, 1);
    const id = setTimeout(() => setCouches((l) => l.slice(-1)), DUREE + 20); return () => clearTimeout(id);
  }, [couches]);

  return (
    <div ref={boite} data-foyer className="fin-image">
      {depart && !couches.length && <canvas ref={montrer} aria-hidden width={derniereVue.toile?.width} height={derniereVue.toile?.height} style={ratio(depart)} className={depart.canvas === 'alone' ? '' : OMBRE} />}
      {couches.map((c, i) => { const dessus = i === couches.length - 1; return (
        // eslint-disable-next-line @next/next/no-img-element -- blob local, à garder d'un appui long
        <img key={c.url} src={c.url} alt={dessus ? t('composition') : ''} aria-hidden={!dessus || undefined} style={ratio(c.scene)} className={c.scene.canvas === 'alone' ? '' : OMBRE} data-resultat={dessus && c.scene === s ? '' : undefined} />
      ); })}
      {video && <video key={video.url} src={video.url} autoPlay loop muted playsInline aria-label={t('videoLabel')} style={ratio(video.scene)} className={`${OMBRE} entree-video`} />}
    </div>
  );
}
