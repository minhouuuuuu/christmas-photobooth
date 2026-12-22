'use client';
import { useEffect, useRef, useState } from 'react';
import { tirer, type Photo } from '@/lib/film/film';
import { FILM_IDS, FILMS, reglage, type FilmId } from '@/lib/film/presets';
import { developperPixels } from '@/lib/film/repli';

// Dix tons de peau du plus clair au plus foncé (échelle de Monk), sous trois lumières : jour, néon, soir
const PEAUX = ['#f6ede4', '#f3e7db', '#f7ead0', '#eadaba', '#d7bd96', '#a07e56', '#825c43', '#604134', '#3a312a', '#292420'];
const LUMIERES = [[1, 1, 1], [0.88, 1, 0.92], [0.82, 0.66, 0.48]];
function mire() {
  const c = document.createElement('canvas'); c.width = 1000; c.height = 750; const x = c.getContext('2d')!;
  LUMIERES.forEach((l, j) => PEAUX.forEach((p, i) => { const v = [1, 3, 5].map((k, n) => Math.round(parseInt(p.slice(k, k + 2), 16) * l[n])); x.fillStyle = `rgb(${v})`; x.fillRect(i * 100, j * 250, 101, 251); }));
  return c;
}
/** Choisis une photo : les dix pellicules côte à côte, plus le repli sans WebGL2. Sans photo, une mire de peaux. */
export function ControleFilm() {
  const [photo, setPhoto] = useState<Photo | null>(null), grille = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const p = photo ?? { id: 'mire', image: mire(), cadrage: { x: 0.5, y: 0.5, zoom: 1 } };
    const poser = (nom: string, c: HTMLCanvasElement) => { const f = document.createElement('figure'), l = document.createElement('figcaption'); l.textContent = nom; c.dataset.film = nom; c.className = 'w-full'; f.append(c, l); return f; };
    const repli = (id: FilmId) => { const c = document.createElement('canvas'); c.width = 528; c.height = 396; const x = c.getContext('2d')!; x.drawImage(p.image, 0, 0, 528, 396); const im = x.getImageData(0, 0, 528, 396); developperPixels(im.data, 528, 396, FILMS[id], reglage(id), 5); x.putImageData(im, 0, 0); return c; };
    grille.current!.replaceChildren(...FILM_IDS.map((id) => poser(FILMS[id].nom[1], tirer(p, reglage(id), 528, 396))), ...(['nang-san', 'tiem-anh'] as const).map((id) => poser(`${FILMS[id].nom[1]}, repli`, repli(id))));
    (window as unknown as { __tirer: unknown }).__tirer = (w: number, h: number) => tirer(p, reglage('pho-co'), w, h);
  }, [photo]);
  return (
    <main className="min-h-svh space-y-4 bg-papier p-6">
      <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const b = await createImageBitmap(f), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d')!.drawImage(b, 0, 0); setPhoto({ id: f.name, image: c, cadrage: { x: 0.5, y: 0.5, zoom: 1 } }); }} />
      <div ref={grille} className="grid grid-cols-2 gap-4 md:grid-cols-4" />
    </main>
  );
}
