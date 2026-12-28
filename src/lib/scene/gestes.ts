// Hit-test, gestes et placement automatique. Porté de .claude/skills/deco-stickers. Fonctions pures.
export type Pose = { x: number; y: number; scale: number; rotation: number };
export type Point = [number, number];

/** `ratios[i]` : hauteur / largeur de l'élément i. Du fond vers l'avant ; rend le plus haut touché, ou -1. */
export function toucher(items: Pose[], ratios: number[], px: number, py: number, W: number, H: number, minimum = 44) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i], dx = px - it.x * W, dy = py - it.y * H, a = -it.rotation;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(lx) <= Math.max(minimum, it.scale * W) / 2 && Math.abs(ly) <= Math.max(minimum, it.scale * W * ratios[i]) / 2) return i;
  }
  return -1;
}

const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Un doigt déplace ; deux doigts déplacent, tournent et agrandissent autour de leur milieu. */
export function geste<T extends Pose>(depart: { item: T; pointeurs: Point[] }, pointeurs: Point[], W: number, H: number, { min = 0.04, max = 1.4 } = {}): T {
  const { item, pointeurs: P0 } = depart;
  if (pointeurs.length < 2 || P0.length < 2) return { ...item, x: borner(item.x + (pointeurs[0][0] - P0[0][0]) / W, -0.1, 1.1), y: borner(item.y + (pointeurs[0][1] - P0[0][1]) / H, -0.1, 1.1) };
  const v = (P: Point[]) => [P[1][0] - P[0][0], P[1][1] - P[0][1]], mil = (P: Point[]) => [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2];
  const a = v(P0), b = v(pointeurs), rot = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
  const scale = borner((item.scale * Math.hypot(b[0], b[1])) / Math.max(1, Math.hypot(a[0], a[1])), min, max), k = scale / item.scale;
  const m0 = mil(P0), m1 = mil(pointeurs), dx = (item.x * W - m0[0]) * k, dy = (item.y * H - m0[1]) * k;
  return { ...item, scale, rotation: item.rotation + rot, x: borner((m1[0] + dx * Math.cos(rot) - dy * Math.sin(rot)) / W, -0.1, 1.1), y: borner((m1[1] + dx * Math.sin(rot) + dy * Math.cos(rot)) / H, -0.1, 1.1) };
}
/** Poignée unique : elle tourne et agrandit autour du centre de l'élément. */
export function poignee<T extends Pose>(item: T, depuis: Point, vers: Point, W: number, H: number, { min = 0.04, max = 1.4 } = {}): T {
  const c = [item.x * W, item.y * H], a = [depuis[0] - c[0], depuis[1] - c[1]], b = [vers[0] - c[0], vers[1] - c[1]];
  return { ...item, scale: borner((item.scale * Math.hypot(b[0], b[1])) / Math.max(1, Math.hypot(a[0], a[1])), min, max), rotation: item.rotation + Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]) };
}
/** Où poser la poignée, depuis le centre de l'élément et dans son repère : le premier coin visible, en commençant par en bas à droite. Si aucun ne l'est, elle reste au bord de l'image. `coin` impose le coin pendant un geste. */
export function placerPoignee(i: Pose, ratio: number, W: number, H: number, coin?: number, marge = 22): { coin: number; x: number; y: number } {
  const w = (i.scale * W) / 2 + 5, h = (i.scale * W * ratio) / 2 + 5, c = Math.cos(i.rotation), n = Math.sin(i.rotation), coins: Point[] = [[w, h], [-w, h], [w, -h], [-w, -h]];
  if (coin !== undefined) return { coin, x: coins[coin][0], y: coins[coin][1] };
  const reels = coins.map(([x, y]): Point => [i.x * W + x * c - y * n, i.y * H + x * n + y * c]), k = reels.findIndex(([x, y]) => x >= marge && x <= W - marge && y >= marge && y <= H - marge);
  if (k >= 0) return { coin: k, x: coins[k][0], y: coins[k][1] };
  const x = borner(reels[0][0], marge, W - marge) - i.x * W, y = borner(reels[0][1], marge, H - marge) - i.y * H; return { coin: 0, x: x * c + y * n, y: y * c - x * n };
}
/** Aimantation légère au centre de la toile. Rend aussi les axes touchés, pour les montrer. */
export function aimanter<T extends Pose>(item: T, W: number, H: number, seuil = 7): { item: T; x: boolean; y: boolean } {
  const x = Math.abs(item.x - 0.5) * W < seuil, y = Math.abs(item.y - 0.5) * H < seuil;
  return { item: { ...item, x: x ? 0.5 : item.x, y: y ? 0.5 : item.y }, x, y };
}

export type Rect = { x: number; y: number; w: number; h: number };
/** Le rectangle droit qui contient un élément incliné, de 0 à 1. */
export function boite(p: Pose, ratio: number, aspect: number): Rect {
  const c = Math.abs(Math.cos(p.rotation)), n = Math.abs(Math.sin(p.rotation)), w = p.scale * (c + ratio * n), h = p.scale * (n + ratio * c) * aspect; return { x: p.x - w / 2, y: p.y - h / 2, w, h };
}
/** L'écart entre deux rectangles, négatif s'ils se chevauchent. */
export const ecartees = (a: Rect, b: Rect) => Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h);
/** Le point est-il dans ce rectangle incliné, rogné de `marge` (agrandi si elle est négative) ? En pixels. */
export function dansBoite(g: { x: number; y: number; w: number; h: number; a: number }, x: number, y: number, marge = 0) {
  const dx = x - g.x, dy = y - g.y, c = Math.cos(g.a), n = Math.sin(g.a); return Math.abs(dx * c + dy * n) < g.w / 2 - marge && Math.abs(dy * c - dx * n) < g.h / 2 - marge;
}
/** Deux coins opposés plus chargés, trois tailles, ±18°. Jamais sur une zone protégée. `aspect` : largeur / hauteur de la toile. */
export function semer(ids: string[], ratios: Record<string, number>, { graine = 1, nombre = 9, protegees = [] as Rect[], aspect = 1, occupes = [] as Pose[], tailles = [0.24, 0.16, 0.1], debord = 0.5 } = {}) {
  let s = Math.abs(graine) % 233280; s = (s * 9301 + 49297) % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const out: (Pose & { id: string; flip: boolean })[] = [], diag = r() > 0.5; let essais = 0;
  while (out.length < nombre && essais++ < 1500) {
    const w = tailles[Math.min(2, Math.floor(out.length / (nombre / 3)))], id = ids[Math.floor(r() * ids.length)], h = w * (ratios[id] ?? 1) * aspect;
    const coin = r() < 0.72, u = r() ** 1.6 * 0.42, v = r() ** 1.6 * 0.42, bas = r() > 0.5, mx = w * (0.5 - debord), my = h * (0.5 - debord);
    const x = borner(coin ? ((diag ? bas : !bas) ? 1 - u : u) : r(), mx, 1 - mx), y = borner(coin ? (bas ? 1 - v : v) : r(), my, 1 - my);
    const touche = protegees.some((q) => x + w / 2 > q.x && x - w / 2 < q.x + q.w && y + h / 2 > q.y && y - h / 2 < q.y + q.h);
    const colle = [...out, ...occupes].some((o) => Math.hypot(o.x - x, (o.y - y) / aspect) < (o.scale + w) * 0.53), double = out.filter((o) => o.id === id).length >= 2 || out.some((o) => o.id === id && Math.hypot(o.x - x, (o.y - y) / aspect) < 0.55);      // deux fois le même, mais jamais côte à côte
    if (!touche && !colle && !double) out.push({ id, x, y, scale: w, rotation: (r() - 0.5) * 0.628, flip: r() > 0.7 });
  }
  return out;
}
