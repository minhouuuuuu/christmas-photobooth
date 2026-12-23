'use client';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { densite } from '@/lib/image';
import { dahlia, laiton } from '@/lib/skins/skins';

export type DeclencheurRef = { fermer: (f: number) => void };
const T = 84;

/** Le dahlia : l'anneau de laiton ne bouge pas, seules les pétales se referment. */
export function Declencheur({ ref, label, onClick, disabled }: { ref: Ref<DeclencheurRef>; label: string; onClick: () => void; disabled?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null), socle = useRef<HTMLCanvasElement | null>(null), dernier = useRef(-1);
  function dessiner(f: number) {
    const c = cv.current; if (!c) return;
    f = Math.round(f * 60) / 60; if (f === dernier.current) return; dernier.current = f;
    const d = densite(T, T), x = c.getContext('2d')!;
    if (!socle.current) {
      c.width = c.height = T * d; const s = (socle.current = document.createElement('canvas')); s.width = s.height = T * d; const y = s.getContext('2d')!; y.scale(d, d);
      laiton(y, 4, 3, T - 8, T - 8, { rayon: T / 2 });
      const g = y.createRadialGradient(T / 2, T / 2, 6, T / 2, T / 2, T / 2 - 9); g.addColorStop(0, '#3A2A1D'); g.addColorStop(1, '#17110B');
      y.fillStyle = g; y.beginPath(); y.arc(T / 2, T / 2 - 1, T / 2 - 10, 0, 7); y.fill();
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(socle.current, 0, 0);
    x.scale(d, d); x.translate(T / 2, T / 2 - 1); dahlia(x, T / 2 - 12, { ferme: f });
  }
  useImperativeHandle(ref, () => ({ fermer: dessiner }));
  useEffect(() => { dernier.current = -1; socle.current = null; dessiner(0); }, []);
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="declencheur">
      <canvas ref={cv} aria-hidden style={{ width: T, height: T }} />
    </button>
  );
}
