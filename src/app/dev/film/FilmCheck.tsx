'use client';
import { useEffect, useRef, useState } from 'react';
import { printPhoto, type Photo } from '@/lib/film/film';
import { FILM_IDS, FILMS, setting, type FilmId } from '@/lib/film/presets';
import { developPixels } from '@/lib/film/fallback';

// Ten skin tones from the lightest to the darkest (Monk scale), under three lights: daylight, neon, evening
const SKINS = ['#f6ede4', '#f3e7db', '#f7ead0', '#eadaba', '#d7bd96', '#a07e56', '#825c43', '#604134', '#3a312a', '#292420'];
const LIGHTS = [[1, 1, 1], [0.88, 1, 0.92], [0.82, 0.66, 0.48]];
function testCard() {
  const c = document.createElement('canvas'); c.width = 1000; c.height = 750; const x = c.getContext('2d')!;
  LIGHTS.forEach((l, j) => SKINS.forEach((p, i) => { const v = [1, 3, 5].map((k, n) => Math.round(parseInt(p.slice(k, k + 2), 16) * l[n])); x.fillStyle = `rgb(${v})`; x.fillRect(i * 100, j * 250, 101, 251); }));
  return c;
}
/** Pick a photo: the ten films side by side, plus the fallback without WebGL2. Without a photo, a test card of skin tones. */
export function FilmCheck() {
  const [photo, setPhoto] = useState<Photo | null>(null), grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const p = photo ?? { id: 'test card', image: testCard(), crop: { x: 0.5, y: 0.5, zoom: 1 } };
    const put = (name: string, c: HTMLCanvasElement) => { const f = document.createElement('figure'), l = document.createElement('figcaption'); l.textContent = name; c.dataset.film = name; c.className = 'w-full'; f.append(c, l); return f; };
    const fallback = (id: FilmId) => { const c = document.createElement('canvas'); c.width = 528; c.height = 396; const x = c.getContext('2d')!; x.drawImage(p.image, 0, 0, 528, 396); const im = x.getImageData(0, 0, 528, 396); developPixels(im.data, 528, 396, FILMS[id], setting(id), 5); x.putImageData(im, 0, 0); return c; };
    grid.current!.replaceChildren(...FILM_IDS.map((id) => put(FILMS[id].name[1], printPhoto(p, setting(id), 528, 396))), ...(['nang-san', 'tiem-anh'] as const).map((id) => put(`${FILMS[id].name[1]}, fallback`, fallback(id))));
    (window as unknown as { __printPhoto: unknown }).__printPhoto = (w: number, h: number) => printPhoto(p, setting('pho-co'), w, h);
  }, [photo]);
  return (
    <main className="min-h-svh space-y-4 bg-paper p-6">
      <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const b = await createImageBitmap(f), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d')!.drawImage(b, 0, 0); setPhoto({ id: f.name, image: c, crop: { x: 0.5, y: 0.5, zoom: 1 } }); }} />
      <div ref={grid} className="grid grid-cols-2 gap-4 md:grid-cols-4" />
    </main>
  );
}
