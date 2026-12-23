'use client';
import { Focus, RotateCwSquare, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { CENTRE, deplacer, styleCadre, ZOOM_MAX, type Placement } from '@/lib/cadrage';
import { useEcran } from '@/lib/ecran';
import type { Point } from '@/lib/scene/gestes';
import { Bouton } from './Bouton';
import { Feuille } from './Feuille';
import { Molette } from './Molette';

type Props = { titre: string; /** largeur / hauteur de la zone à remplir */ ratio: number; placement: Placement; surChange: (p: Placement) => void; surTourner?: () => void; surRetirer?: () => void; surFermer: () => void }
  /** Une image brute, ou un rendu qui applique déjà le cadrage (une photo et sa pellicule). */
  & ({ url: string; rendu?: never; taille?: never } | { url?: never; rendu: (w: number, h: number) => React.ReactNode; taille: [number, number] });

/** Place une image dans sa zone : on la glisse, on la pince, on la tourne. Le réglage s'applique en direct. */
export function Cadrer({ titre, url, rendu, taille: connue, ratio, placement: c, surChange, surTourner, surRetirer, surFermer }: Props) {
  const t = useTranslations(), nombre = new Intl.NumberFormat(useLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }), { w: W, h: H } = useEcran(), zone = useRef<HTMLDivElement>(null), [lue, setLue] = useState<[number, number] | null>(null), taille = connue ?? lue;
  const large = Math.min(W - 48, 420, H * 0.52 * ratio), haut = large / ratio, doigts = useRef(new Map<number, Point>()), depart = useRef<{ c: Placement; p: Point[] } | null>(null);
  const bouger = (de: Placement, m: Parameters<typeof deplacer>[5]) => { if (taille) surChange(deplacer(taille[0], taille[1], ratio, de, large, m)); };
  const point = (e: { clientX: number; clientY: number }): Point => { const b = zone.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const milieu = (p: Point[]): Point => (p.length > 1 ? [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] : p[0]), ecart = (p: Point[]) => (p.length > 1 ? Math.max(1, Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1])) : 1);
  const repartir = () => { const p = [...doigts.current.values()].slice(0, 2); depart.current = p.length ? { c, p } : null; };

  // la molette doit bloquer le défilement : écouteur non passif, toujours à jour
  const roue = useRef<(e: WheelEvent) => void>(() => {});
  useEffect(() => { roue.current = (e) => { e.preventDefault(); const [x, y] = point(e); bouger(c, { k: Math.exp(-e.deltaY * 0.002), px: x / large, py: y / haut }); }; });
  useEffect(() => { const z = zone.current!, f = (e: WheelEvent) => roue.current(e); z.addEventListener('wheel', f, { passive: false }); return () => z.removeEventListener('wheel', f); }, []);

  return (
    <Feuille titre={titre} surFermer={surFermer} prudente>
        <div className="flex flex-col items-center gap-3">
          <div
            ref={zone} tabIndex={0} role="group" aria-label={t('crop')} data-cadrage className="cadrage" style={{ width: large, height: haut }}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); doigts.current.set(e.pointerId, point(e)); repartir(); }}
            onPointerMove={(e) => {
              const d = depart.current; if (!d || !doigts.current.has(e.pointerId)) return; doigts.current.set(e.pointerId, point(e));
              const p = [...doigts.current.values()].slice(0, 2), a = milieu(d.p), b = milieu(p); bouger(d.c, { dx: b[0] - a[0], dy: b[1] - a[1], k: ecart(p) / ecart(d.p), px: a[0] / large, py: a[1] / haut });
            }}
            onPointerUp={(e) => { doigts.current.delete(e.pointerId); repartir(); }} onPointerCancel={(e) => { doigts.current.delete(e.pointerId); repartir(); }}
            onKeyDown={(e) => { const d = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (d) { e.preventDefault(); bouger(c, { dx: d[0], dy: d[1] }); } }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- image locale de la personne */}
            {rendu ? rendu(large, haut) : <img src={url} alt="" draggable={false} onLoad={(e) => setLue([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} style={styleCadre(c)} />}
          </div>
          <div className="flex w-full items-center gap-1">
            <Molette nom={t('zoomIn')} min={1} max={ZOOM_MAX} trait={0.1} origine={1} valeur={c.zoom} lire={(x) => `${nombre.format(x)}×`} surChange={(x) => bouger(c, { k: x / c.zoom })} />
            <button type="button" className="outil" aria-label={t('centre')} title={t('centre')} onClick={() => surChange(CENTRE)}><Focus aria-hidden size={20} strokeWidth={1.5} /></button>
            {surTourner && <button type="button" className="outil" aria-label={t('turn')} title={t('turn')} onClick={surTourner}><RotateCwSquare aria-hidden size={20} strokeWidth={1.5} /></button>}
            {surRetirer && <button type="button" className="outil" aria-label={t('remove')} title={t('remove')} data-fermer onClick={surRetirer}><Trash2 aria-hidden size={20} strokeWidth={1.5} /></button>}
          </div>
          <Bouton className="w-full" data-fermer>{t('done')}</Bouton>
        </div>
    </Feuille>
  );
}
