// Matières rétro de la cabine. Canvas 2D pur, tout hasard vient d'une graine.
// Chaque fonction dessine dans un ctx déjà mis à l'échelle (ctx.scale(dpr, dpr)).

import { ajuster } from '@/lib/police';

export type Ctx = CanvasRenderingContext2D;

export const PALETTE = {
  encre: '#26281D', papier: '#F3F5EC', nuage: '#D9DCC8', feuillage: '#3F4A34',
  dahlia: '#9A2F22', seine: '#326384', canot: '#C4552F',
  laiton: '#B79A5B', bois: '#6B4A32', sapin: '#2F4A34', ampoule: '#FFE2A6',
};

// ---------- outils ----------
export function rng(seed = 1): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number, alpha = 1) {
  const A = hex(a), B = hex(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return alpha === 1
    ? '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
    : `rgba(${c.join(',')},${alpha})`;
}
export const alpha = (h: string, a: number) => mix(h, h, 0, a);
export function toile(w: number, h: number, dpr = 1): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d')!; ctx.scale(dpr, dpr);
  return [c, ctx];
}

// Tuile de bruit gris centrée sur 128, à poser en mix-blend-mode: soft-light
export function tuileGrain(size = 256, seed = 7, force = 56) {
  const [c, ctx] = toile(size, size); const r = rng(seed);
  const im = ctx.createImageData(size, size);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = 128 + (r() + r() + r() - 1.5) * force * 1.6;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0); return c;
}

// ---------- bois laqué (sơn mài) ----------
export function laque(ctx: Ctx, w: number, h: number, { base = PALETTE.feuillage, seed = 3, lumiere = 'droite', reflet = '#FFFFFF' } = {}) {
  const r = rng(seed);
  const g = ctx.createLinearGradient(lumiere === 'droite' ? w : 0, 0, lumiere === 'droite' ? 0 : w, h);
  g.addColorStop(0, mix(base, reflet, .16)); g.addColorStop(.45, base); g.addColorStop(1, mix(base, '#15170F', .42));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // veines : longs traits verticaux presque invisibles
  for (let i = 0; i < w * 1.1; i++) {
    const x = r() * w, y = r() * h, l = h * (.1 + r() * .5);
    ctx.strokeStyle = r() > .5 ? alpha(reflet, .012 + r() * .03) : alpha('#10120B', .02 + r() * .06);
    ctx.lineWidth = .5 + r() * 1.1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + (r() - .5) * 3, y + l * .3, x + (r() - .5) * 3, y + l * .6, x, y + l); ctx.stroke();
  }
  // reflet du vernis
  const v = ctx.createLinearGradient(0, 0, w, h * .55);
  v.addColorStop(0, alpha(reflet, 0)); v.addColorStop(.48, alpha(reflet, 0));
  v.addColorStop(.56, alpha(reflet, .075)); v.addColorStop(.62, alpha(reflet, .02)); v.addColorStop(1, alpha(reflet, 0));
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}

// Panneau mouluré : creux éclairé par la droite et le haut
export function moulure(ctx: Ctx, x: number, y: number, w: number, h: number, { e = 7, force = 1, reflet = '#FFFFFF' } = {}) {
  const cote = (pts: number[][], c: string) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.fill(); };
  cote([[x, y], [x + w, y], [x + w - e, y + e], [x + e, y + e]], alpha('#0E100A', .42 * force));
  cote([[x + w, y], [x + w, y + h], [x + w - e, y + h - e], [x + w - e, y + e]], alpha('#0E100A', .28 * force));
  cote([[x, y + h], [x + w, y + h], [x + w - e, y + h - e], [x + e, y + h - e]], alpha(reflet, .15 * force));
  cote([[x, y], [x + e, y + e], [x + e, y + h - e], [x, y + h]], alpha(reflet, .10 * force));
}

// ---------- rideau de velours ----------
// ouvert : 0 (fermé) à 1. Les plis se TASSENT sur les côtés, leur nombre ne change pas.
// Calculé pixel par pixel. res : points par unité. La densité de l'écran au repos, moins pendant l'animation.
type Tampon = { c?: HTMLCanvasElement; x?: Ctx; im?: ImageData };
type Velours = { ouvert?: number; couleur?: string; ombre?: number[]; feu?: number[]; plis?: number; seed?: number; res?: number };
const commun: Tampon = {};
export function rideau(ctx: Ctx, w: number, h: number, o: Velours = {}) { const pas = tisser(ctx, w, h, o, commun); while (!pas.next().done); }
/** Le même velours, par tranches : deux millions de points pour une story, trop pour une seule image. `_r` : la toile de travail, à soi si on s'arrête en route. */
export function* tisser(ctx: Ctx, w: number, h: number, { ouvert = 0, couleur = PALETTE.dahlia, ombre = [34, 8, 5], feu = [246, 150, 122], plis = 5.5, seed = 5, res = 1 }: Velours = {}, _r: Tampon = {}): Generator<void, void> {
  const W = Math.round(w * res), H = Math.round((h + 10) * res), h1 = h * res, demi = W / 2, larg = demi * (1 - ouvert * .78);
  if (!_r.c || _r.c.width !== W || _r.c.height !== H) { _r.c = document.createElement('canvas'); _r.c.width = W; _r.c.height = H; _r.x = _r.c.getContext('2d')!; _r.im = _r.x.createImageData(W, H); }
  // ce qui ne dépend que de la hauteur est calculé une fois par ligne, pas une fois par point
  const lignes = Array.from({ length: H }, (_, y) => { const v = y / h1; return { v, souple: .25 + .75 * v, s1: Math.sin(1.7 * v), c1: Math.cos(1.7 * v), s2: Math.sin(4.3 * v), c2: Math.cos(4.3 * v), haut: .50 * Math.exp(-v * 9) + .20 * v * v }; });
  const D = _r.im!.data; D.fill(0); const base = hex(couleur), grain = rng(seed + 9);
  for (let cote = 0; cote < 2; cote++) {
    const r = rng(seed + cote * 7), p1 = r() * 6, p2 = r() * 6, p3 = r() * 6, p4 = r() * 6, sp = Math.sin(p2), cp = Math.cos(p2);
    for (let x = 0; x < larg; x++) {
      const u = x / larg, X = cote ? W - 1 - x : x, pli = 6.2832 * plis * (u + .045 * Math.sin(5.1 * u + p1) + .02 * Math.sin(11 * u + p2)), a = 4 * u + p3, b = 9 * u + p4, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
      for (let y = 0; y < H; y++) {
        const { souple, s1, c1, s2, c2, haut } = lignes[y];                 // tenu en haut par la tringle, libre en bas
        const f = pli + souple * (.55 * (s1 * ca + c1 * sa) + .25 * (s2 * cb + c2 * sb)), s = Math.sin(f), c = Math.cos(f), s2f = 2 * s * c, c2f = 1 - 2 * s * s;
        const z = s + .30 * (s2f * cp + c2f * sp) * souple, dz = c + .60 * (c2f * cp - s2f * sp) * souple;
        const reste = h1 + (z * 3.2 - 6) * res - y; if (reste <= 0) continue;                       // ourlet ondulé qui suit les plis, son dernier point en partie transparent
        const creux = Math.max(0, -z), lum = (cote ? -dz : dz) * .5;
        let o = .20 + .46 * creux * creux + .22 * Math.max(0, -lum) + ouvert * .10;
        o += haut;                // ombre de la tringle, bas plus sombre
        const e = Math.max(0, .24 * Math.max(0, lum) + .16 * Math.max(0, z * .8) ** 3) * (1 - o * .7) + (grain() - .5) * .035;
        o = Math.min(.93, o); const i = (y * W + X) * 4;
        for (let k = 0; k < 3; k++) D[i + k] = base[k] * (1 - o) + ombre[k] * o + (feu[k] - base[k]) * e;
        D[i + 3] = reste < 1 ? reste * 255 : 255;
      }
      if (x % 40 === 39) yield;
    }
  }
  _r.x!.putImageData(_r.im!, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(_r.c, 0, 0, w, h + 10);
}

// ---------- laiton ----------
/** Le flou d'une ombre ignore l'échelle du contexte. Les valeurs sont données pour une toile à deux pixels par unité. */
const flou = (ctx: Ctx, v: number) => (v * ctx.getTransform().a) / 2;
export function laiton(ctx: Ctx, x: number, y: number, w: number, h: number, { rayon = 4 } = {}) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); const L = PALETTE.laiton;
  g.addColorStop(0, mix(L, '#FFF6DA', .55)); g.addColorStop(.35, L); g.addColorStop(.6, mix(L, '#4A3817', .28)); g.addColorStop(1, mix(L, '#FFF6DA', .22));
  ctx.save(); ctx.shadowColor = 'rgba(15,16,10,.45)'; ctx.shadowBlur = flou(ctx, 5); ctx.shadowOffsetY = flou(ctx, 2);
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, rayon); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, rayon); ctx.clip(); ctx.globalAlpha = .18; const r = rng(w + h);
  for (let i = 0; i < h * 1.4; i++) { ctx.fillStyle = r() > .5 ? '#FFF6DA' : '#4A3817'; ctx.fillRect(x, y + r() * h, w, .5); }
  ctx.restore();
}
export function vis(ctx: Ctx, x: number, y: number, R = 3.4, angle = .6) {
  const g = ctx.createRadialGradient(x + R * .3, y - R * .4, 0, x, y, R);
  g.addColorStop(0, '#F7E9BF'); g.addColorStop(1, '#7C632F'); ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,28,8,.8)'; ctx.lineWidth = R * .3; ctx.beginPath();
  ctx.moveTo(x - Math.cos(angle) * R * .75, y - Math.sin(angle) * R * .75); ctx.lineTo(x + Math.cos(angle) * R * .75, y + Math.sin(angle) * R * .75); ctx.stroke();
}
export function fente(ctx: Ctx, x: number, y: number, w: number, h = 9) {           // la fente d'où sort la bande
  laiton(ctx, x - 14, y - 9, w + 28, h + 18, { rayon: 5 }); vis(ctx, x - 7, y + h / 2, 2.6, .4); vis(ctx, x + w + 7, y + h / 2, 2.6, 1.3);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#0C0D08'); g.addColorStop(1, '#2B2A1F');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
}

// ---------- enseigne en papier rétroéclairé ----------
export function enseigne(ctx: Ctx, x: number, y: number, w: number, h: number, texte: string, { taille = h * .345, cadre = PALETTE.feuillage, encre = PALETTE.encre } = {}) {
  ctx.save(); ctx.shadowColor = alpha(PALETTE.ampoule, .75); ctx.shadowBlur = flou(ctx, 34); ctx.fillStyle = PALETTE.ampoule; ctx.fillRect(x, y, w, h); ctx.restore();
  ctx.fillStyle = mix(cadre, '#15170F', .55); ctx.fillRect(x - 7, y - 7, w + 14, h + 14); moulure(ctx, x - 7, y - 7, w + 14, h + 14, { e: 5 });
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, h * .1, x + w / 2, y + h / 2, w * .62);
  g.addColorStop(0, '#FFFBEF'); g.addColorStop(.55, '#FFF1CF'); g.addColorStop(1, '#EBCB8C');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = encre; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ajuster(ctx, texte, w * .84, taille);
  ctx.fillText(texte, x + w / 2, y + h * .51);
}

// ---------- carreaux de ciment (gạch bông) ----------
export function gachBong(size = 96, { a = '#D6D2BE', b = PALETTE.seine, c = PALETTE.dahlia, d = PALETTE.encre } = {}) {
  const [cv, ctx] = toile(size, size, 2); const s = size / 2;
  ctx.fillStyle = a; ctx.fillRect(0, 0, size, size); ctx.translate(s, s);
  for (let q = 0; q < 4; q++) {                          // quarts de rosace dans les angles : le motif se referme d'un carreau à l'autre
    ctx.save(); ctx.rotate(q * Math.PI / 2); ctx.translate(-s, -s);
    ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s * .62, 0, Math.PI / 2); ctx.fill();
    ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s * .47, 0, Math.PI / 2); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s * .26, 0, Math.PI / 2); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.rotate(q * Math.PI / 2);             // pétales au centre
    ctx.fillStyle = d; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(s * .30, -s * .16, s * .30, -s * .58, 0, -s * .80); ctx.bezierCurveTo(-s * .30, -s * .58, -s * .30, -s * .16, 0, 0); ctx.fill();
    ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(0, -s * .12); ctx.bezierCurveTo(s * .13, -s * .26, s * .13, -s * .46, 0, -s * .62); ctx.bezierCurveTo(-s * .13, -s * .46, -s * .13, -s * .26, 0, -s * .12); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, s * .13, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(38,40,29,.35)'; ctx.lineWidth = 1; ctx.strokeRect(-s, -s, size, size);
  return cv;
}
// Sol en perspective, ligne par ligne. rang : carreaux visibles sur la largeur au premier plan
export function sol(ctx: Ctx, x: number, y: number, w: number, h: number, tuile: HTMLCanvasElement, { rang = 3.2, fuite = .52 } = {}) {
  const T = tuile.width, n = Math.ceil(h * Math.max(2, ctx.getTransform().a));
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) {
    const p = i / n, ech = fuite + (1 - fuite) * p;       // échelle : petite au fond, 1 devant
    const prof = (1 / ech - 1) * 3.1;                      // profondeur parcourue
    const sy = ((((-prof) % 1) + 1) % 1) * T, dw = w / rang * ech, yy = y + p * h;
    const x0 = x + w / 2 - dw / 2, k = Math.ceil(w / dw / 2) + 1;
    for (let j = -k; j <= k; j++) ctx.drawImage(tuile, 0, Math.min(sy, T - 1), T, 1, x0 + j * dw, yy, dw + .4, h / n + .6);
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(18,19,12,.72)'); g.addColorStop(.5, 'rgba(18,19,12,.28)'); g.addColorStop(1, 'rgba(18,19,12,.10)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore();
}

// ---------- cadre de musée sculpté ----------
export function cadreMusee(ctx: Ctx, w: number, h: number, { e = 34, teinte = '#8A6A3A' } = {}) {
  const S = '#2A1C0C', L = '#F3DDA6';
  const profil: [number, number, string][] = [[0, .60, S], [.10, .10, L], [.22, .42, S], [.34, .30, L], [.52, .05, S], [.70, .38, S], [.80, .42, L], [.90, .20, S], [1, .72, S]];
  const cotes = [[0, 0, w, 0, 1], [w, 0, w, h, .80], [w, h, 0, h, .62], [0, h, 0, 0, .86]];   // lumière : haut
  cotes.forEach(([x1, y1, x2, y2, lum]) => {
    const lg = Math.hypot(x2 - x1, y2 - y1); ctx.save(); ctx.translate(x1, y1); ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lg, 0); ctx.lineTo(lg - e, e); ctx.lineTo(e, e); ctx.closePath(); ctx.clip();
    const g = ctx.createLinearGradient(0, 0, 0, e); profil.forEach(([p, t, c]) => g.addColorStop(p, mix(teinte, c, t))); ctx.fillStyle = g; ctx.fillRect(0, 0, lg, e);
    const pas = e * .30, n = Math.floor((lg - 2 * e) / pas), d0 = (lg - n * pas) / 2;            // rang de perles
    for (let i = 0; i <= n; i++) {
      const cx = d0 + i * pas, cy = e * .61, R = e * .105; const q = ctx.createRadialGradient(cx - R * .3, cy - R * .4, 0, cx, cy, R);
      q.addColorStop(0, L); q.addColorStop(.6, teinte); q.addColorStop(1, S); ctx.fillStyle = q; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    }
    ctx.fillStyle = `rgba(20,13,5,${(1 - lum) * .85})`; ctx.fillRect(0, 0, lg, e); ctx.restore();
  });
  for (const [x, y] of [[e / 2, e / 2], [w - e / 2, e / 2], [w - e / 2, h - e / 2], [e / 2, h - e / 2]]) {
    ctx.save(); ctx.translate(x, y); dahlia(ctx, e * .58, { couleur: teinte, sombre: S, clair: L }); ctx.restore();
  }
  ctx.save(); ctx.strokeStyle = 'rgba(12,8,3,.65)'; ctx.lineWidth = 3; ctx.strokeRect(e, e, w - 2 * e, h - 2 * e); ctx.restore();
}

// ---------- dentelle ----------
export function dentelle(ctx: Ctx, w: number, h: number, { e = 26, couleur = '#F6F4EA' } = {}) {
  const [c, k] = toile(w, h, 2); const pas = e * .92; k.fillStyle = couleur;
  const nx = Math.round((w - e) / pas), ny = Math.round((h - e) / pas), px = (w - e) / nx, py = (h - e) / ny;
  const pts: number[][] = []; for (let i = 0; i <= nx; i++) pts.push([e / 2 + i * px, e / 2, 0], [e / 2 + i * px, h - e / 2, 0]);
  for (let i = 1; i < ny; i++) pts.push([e / 2, e / 2 + i * py, 1], [w - e / 2, e / 2 + i * py, 1]);
  pts.forEach(([x, y]) => { k.beginPath(); k.arc(x, y, e * .5, 0, 7); k.fill(); });
  k.beginPath(); k.rect(e * .5, e * .5, w - e, h - e); k.rect(e * 1.28, e * 1.28, w - e * 2.56, h - e * 2.56); k.fill('evenodd');
  k.globalCompositeOperation = 'destination-out'; const trou = (x: number, y: number, R: number) => { k.beginPath(); k.arc(x, y, R, 0, 7); k.fill(); };
  pts.forEach(([x, y]) => { const dx = Math.sign(x - w / 2) * (x < e || x > w - e ? 1 : 0), dy = Math.sign(y - h / 2) * (y < e || y > h - e ? 1 : 0);
    trou(x + dx * e * .06, y + dy * e * .06, e * .13); for (let a = 0; a < 6; a++) trou(x + dx * e * .06 + Math.cos(a * 1.047) * e * .29, y + dy * e * .06 + Math.sin(a * 1.047) * e * .29, e * .045); });
  for (let x = e * 1.1; x < w - e; x += e * .24) { trou(x, e * 1.1, e * .05); trou(x, h - e * 1.1, e * .05); }
  for (let y = e * 1.1; y < h - e; y += e * .24) { trou(e * 1.1, y, e * .05); trou(w - e * 1.1, y, e * .05); }
  ctx.save(); ctx.shadowColor = 'rgba(38,40,29,.35)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3; ctx.drawImage(c, 0, 0, w, h); ctx.restore();
}

// ---------- bords de papier ----------
export function bordDechire(w: number, h: number, { rugosite = 5, seed = 9, pas = 5 } = {}) {   // Path2D à utiliser en clip ou en fill
  const r = rng(seed), p = new Path2D(); let v = 0, first = true;
  const cote = (x1: number, y1: number, x2: number, y2: number, nx: number, ny: number) => { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / pas));
    for (let i = 0; i < n; i++) { v = v * .72 + (r() - .5) * rugosite * .9; const d = Math.max(0, rugosite * .5 + v + (r() > .94 ? rugosite * .5 : 0)), t = i / n;
      const X = x1 + (x2 - x1) * t + nx * d, Y = y1 + (y2 - y1) * t + ny * d; if (first) p.moveTo(X, Y); else p.lineTo(X, Y); first = false; } };
  cote(0, 0, w, 0, 0, 1); cote(w, 0, w, h, -1, 0); cote(w, h, 0, h, 0, -1); cote(0, h, 0, 0, 1, 0); p.closePath(); return p;
}
export function bordDentele(w: number, h: number, { pas = 9, creux = 3 } = {}) {                  // tirages des années 60
  const p = new Path2D(); const nx = Math.round(w / pas), ny = Math.round(h / pas); p.moveTo(0, 0);
  for (let i = 0; i < nx; i++) p.quadraticCurveTo((i + .5) * w / nx, creux * 2, (i + 1) * w / nx, 0);
  for (let i = 0; i < ny; i++) p.quadraticCurveTo(w - creux * 2, (i + .5) * h / ny, w, (i + 1) * h / ny);
  for (let i = nx; i > 0; i--) p.quadraticCurveTo((i - .5) * w / nx, h - creux * 2, (i - 1) * w / nx, h);
  for (let i = ny; i > 0; i--) p.quadraticCurveTo(creux * 2, (i - .5) * h / ny, 0, (i - 1) * h / ny);
  p.closePath(); return p;
}
export function papier(ctx: Ctx, w: number, h: number, { teinte = '#F6F1E2', seed = 4, contour = null, age = .35 }: { teinte?: string; seed?: number; contour?: Path2D | null; age?: number } = {}) {
  ctx.save(); if (contour) { ctx.save(); ctx.shadowColor = 'rgba(38,40,29,.38)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; ctx.fillStyle = teinte; ctx.fill(contour); ctx.restore(); ctx.clip(contour); }
  ctx.fillStyle = teinte; ctx.fillRect(0, 0, w, h); const r = rng(seed);
  for (let i = 0; i < w * h / 90; i++) { ctx.strokeStyle = r() > .5 ? 'rgba(255,255,255,.22)' : `rgba(110,88,52,${.05 + r() * .08})`; ctx.lineWidth = .6; const x = r() * w, y = r() * h, a = r() * 6.3, l = 2 + r() * 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .6) * l * 1.5, y + Math.sin(a + .6) * l * 1.5); ctx.stroke(); }
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .55); g.addColorStop(0, 'rgba(150,112,58,0)'); g.addColorStop(1, `rgba(150,112,58,${age})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}

// ---------- dahlia : emblème et déclencheur ----------
// ferme : 0 (épanoui) à 1 (bouton). Quatre couronnes, la plus grande se referme en premier.
export function dahlia(ctx: Ctx, R: number, { ferme = 0, couleur = PALETTE.dahlia, sombre = '#4E120C', clair = '#E58A6C' } = {}) {
  const C = [[16, 1, .50], [14, .77, .42], [11, .55, .33], [8, .34, .24]];
  C.forEach(([n, d, l], i) => {
    const f = Math.min(1, Math.max(0, ferme * C.length - i)), dist = R * d * (1 - f * (.62 - i * .10)), lg = R * l * (1 - f * .25), lr = dist * Math.sin(Math.PI / n) * 1.28 + R * .02;
    for (let k = 0; k < n; k++) {
      ctx.save(); ctx.rotate((k + (i % 2) * .5) * 2 * Math.PI / n);
      const g = ctx.createLinearGradient(0, -(dist - lg), 0, -dist); g.addColorStop(0, sombre); g.addColorStop(.55, mix(couleur, sombre, .12 - i * .03 + .05)); g.addColorStop(1, mix(couleur, clair, .30 + i * .10));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -(dist - lg));
      ctx.bezierCurveTo(lr * 1.15, -(dist - lg * .62), lr, -(dist - lg * .10), 0, -dist); ctx.bezierCurveTo(-lr, -(dist - lg * .10), -lr * 1.15, -(dist - lg * .62), 0, -(dist - lg)); ctx.fill();
      ctx.strokeStyle = alpha(sombre, .45); ctx.lineWidth = Math.max(.4, R * .008); ctx.stroke(); ctx.restore();
    }
  });
  const g = ctx.createRadialGradient(0, -R * .03, 0, 0, 0, R * .16); g.addColorStop(0, mix(couleur, clair, .75)); g.addColorStop(1, mix(couleur, sombre, .4)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * .15, 0, 7); ctx.fill();
}

// ---------- Noël ----------
export function guirlande(ctx: Ctx, points: number[][], { par = 7, fleche = 26, seed = 2, eclat = null }: { par?: number; fleche?: number; seed?: number; eclat?: ((n: number) => number) | null } = {}) {
  const r = rng(seed); let n = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i], [x2, y2] = points[i + 1], P = (t: number) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + fleche * 4 * t * (1 - t)];
    ctx.strokeStyle = '#2B3224'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let t = 0; t <= 1.001; t += .05) { const [x, y] = P(t); if (t) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
    for (let k = 1; k <= par; k++) {
      const [x, y] = P(k / (par + 1)), f = eclat ? eclat(n) : .8 + r() * .2; n++;
      ctx.fillStyle = '#2B3224'; ctx.fillRect(x - 1.8, y - 1, 3.6, 5);
      const g = ctx.createRadialGradient(x, y + 9, 0, x, y + 9, 21); g.addColorStop(0, `rgba(255,214,130,${.62 * f})`); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(x - 21, y - 12, 42, 42);
      ctx.fillStyle = mix('#C99B4E', '#FFF6DC', f); ctx.beginPath(); ctx.ellipse(x, y + 9, 3.6, 5.4, 0, 0, 7); ctx.fill();
    }
  }
}
export function couronne(ctx: Ctx, R: number, { seed = 11 } = {}) {
  const r = rng(seed);
  for (let i = 0; i < 900; i++) {
    const a = r() * 6.2832, d = R * (.74 + (r() + r() - 1) * .25), x = Math.cos(a) * d, y = Math.sin(a) * d, t = a + Math.PI / 2 + (r() - .5) * 1.7, l = R * (.12 + r() * .13);
    ctx.strokeStyle = mix(PALETTE.sapin, r() > .5 ? '#8FA36B' : '#12200F', r() * .62); ctx.lineWidth = R * .026; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); ctx.stroke();
  }
  for (let i = 0; i < 15; i++) { const a = i * 2.399, d = R * (.68 + r() * .16), x = Math.cos(a) * d, y = Math.sin(a) * d, q = R * .05; const g = ctx.createRadialGradient(x - q * .3, y - q * .4, 0, x, y, q); g.addColorStop(0, '#F0937C'); g.addColorStop(.5, PALETTE.dahlia); g.addColorStop(1, '#4E120C'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, q, 0, 7); ctx.fill(); }
  for (const [a, k] of [[1.95, .30], [1.25, .24], [1.62, .34]]) { ctx.save(); ctx.translate(Math.cos(a) * R * .76, Math.sin(a) * R * .76); dahlia(ctx, R * k); ctx.restore(); }
}
