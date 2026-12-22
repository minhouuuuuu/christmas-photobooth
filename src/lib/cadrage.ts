// Cadrage d'une image qui remplit une boîte de proportions quelconques : le même réglage vaut pour l'écran, une story ou un carré.
/** `x` et `y` : 0 montre le bord gauche ou haut, 1 le bord droit ou bas. `zoom` : 1 couvre tout juste la boîte. */
export type Placement = { x: number; y: number; zoom: number };
export const CENTRE: Placement = { x: 0.5, y: 0.5, zoom: 1 };
export const ZOOM_MAX = 4;
const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** La partie de l'image à montrer, en pixels de l'image. `ratio` : largeur / hauteur de la boîte. */
export function decouper(iw: number, ih: number, ratio: number, { x, y, zoom }: Placement) {
  const w = Math.min(iw, ih * ratio) / zoom, h = w / ratio;
  return { x: (iw - w) * x, y: (ih - h) * y, w, h };
}
/** Déplace l'image de `dx`, `dy` pixels d'une boîte large de `large`, et la grossit de `k` autour du point (`px`, `py`) de la boîte. */
export function deplacer(iw: number, ih: number, ratio: number, c: Placement, large: number, { dx = 0, dy = 0, k = 1, px = 0.5, py = 0.5 }): Placement {
  const a = decouper(iw, ih, ratio, c), zoom = borner(c.zoom * k, 1, ZOOM_MAX), b = decouper(iw, ih, ratio, { ...c, zoom }), e = b.w / large;
  const x = a.x + a.w * px - b.w * px - dx * e, y = a.y + a.h * py - b.h * py - dy * e;
  return { zoom, x: iw - b.w > 0.5 ? borner(x / (iw - b.w), 0, 1) : 0.5, y: ih - b.h > 0.5 ? borner(y / (ih - b.h), 0, 1) : 0.5 };
}
/** Les photos gardent leur cadrage par son centre, de 0 à 1 dans l'image. */
export function depuisCentre(iw: number, ih: number, ratio: number, c: Placement): Placement {
  const { w, h } = decouper(iw, ih, ratio, c), pos = (m: number, l: number, v: number) => (l - m > 0.5 ? borner((v * l - m / 2) / (l - m), 0, 1) : 0.5);
  return { x: pos(w, iw, c.x), y: pos(h, ih, c.y), zoom: c.zoom };
}
export function versCentre(iw: number, ih: number, ratio: number, p: Placement): Placement { const d = decouper(iw, ih, ratio, p); return { x: (d.x + d.w / 2) / iw, y: (d.y + d.h / 2) / ih, zoom: p.zoom }; }
/** Le même cadrage pour une balise `img` en `object-fit: cover`. */
export const styleCadre = ({ x, y, zoom }: Placement) => ({ objectPosition: `${x * 100}% ${y * 100}%`, transformOrigin: `${x * 100}% ${y * 100}%`, transform: zoom === 1 ? undefined : `scale(${zoom})` });
