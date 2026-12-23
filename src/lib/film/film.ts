// Rendu de pellicule en WebGL2 : un seul contexte pour le viseur, les vignettes et l'export.
// Porté du skill pellicule-argentique, plus un repli Canvas 2D quand WebGL2 manque.
import { parMoities } from '../image';
import { FRAG } from './shader';
import { FILMS, graineDe, type FilmId, type Preset, type ReglageFilm } from './presets';
import { developperPixels } from './repli';

const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const CHAMPS = ['exposure', 'contrast', 'fade', 'saturation', 'temp', 'tint', 'split', 'mono', 'grain', 'grainSize', 'grainChroma', 'halation', 'bloom', 'vignette', 'leak', 'dust'] as const;
const uniforme = (c: string) => 'u' + c[0].toUpperCase() + c.slice(1);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export type Source = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageBitmap;
const taille = (s: Source): [number, number] =>
  s instanceof HTMLVideoElement ? [s.videoWidth, s.videoHeight] : s instanceof HTMLImageElement ? [s.naturalWidth, s.naturalHeight] : [s.width, s.height];

/** Recadrage « cover », avec miroir. */
export function couvrir(cible: HTMLCanvasElement, source: Source, w: number, h: number, miroir = false) {
  const [sw, sh] = taille(source);
  if (cible.width !== w || cible.height !== h) { cible.width = w; cible.height = h; }
  const x = cible.getContext('2d')!, e = Math.max(w / sw, h / sh);
  x.setTransform(miroir ? -1 : 1, 0, 0, 1, miroir ? w : 0, 0); x.imageSmoothingQuality = 'high';
  x.drawImage(source, (w - sw * e) / 2, (h - sh * e) / 2, sw * e, sh * e); x.setTransform(1, 0, 0, 1, 0, 0);
  return cible;
}

type Options = { largeur: number; hauteur: number; graine: number; miroir?: boolean };

function creerGL() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  let u: Record<string, WebGLUniformLocation | null> = {}, tex: WebGLTexture[] = [], perdu = false;
  const plein = document.createElement('canvas'), petits = [4, 16, 32].map(() => document.createElement('canvas'));
  const preparer = () => {
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? 'shader');
      return o;
    };
    const prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'programme');
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ['uSrc', 'uBlur', 'uRes', 'uSeed', 'uShadowTone', 'uHighTone', ...CHAMPS.map(uniforme)]) u[n] = gl.getUniformLocation(prog, n);
    tex = [0, 1].map((i) => {
      const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      return t;
    });
    gl.uniform1i(u.uSrc, 0); gl.uniform1i(u.uBlur, 1);
  };
  try { preparer(); } catch { return null; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdu = true; });
  canvas.addEventListener('webglcontextrestored', () => { preparer(); perdu = false; });

  return {
    rendre(ctx: CanvasRenderingContext2D, source: Source, preset: Preset, r: ReglageFilm, { largeur, hauteur, graine, miroir }: Options) {
      if (perdu || gl.isContextLost()) return false;
      if (canvas.width !== largeur || canvas.height !== hauteur) { canvas.width = largeur; canvas.height = hauteur; }
      couvrir(plein, source, largeur, hauteur, miroir);
      let avant = plein; [4, 16, 32].forEach((d, i) => { avant = couvrir(petits[i], avant, Math.max(2, (largeur / d) | 0), Math.max(2, (hauteur / d) | 0)); });
      [plein, avant].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
      const v = { ...preset, exposure: preset.exposure + r.exposure, grain: preset.grain * r.grain, leak: preset.leak * r.leak, dust: preset.dust * r.dust };
      for (const c of CHAMPS) gl.uniform1f(u[uniforme(c)], v[c]);
      gl.uniform3fv(u.uShadowTone, rgb(preset.shadow)); gl.uniform3fv(u.uHighTone, rgb(preset.high));
      gl.uniform2f(u.uRes, largeur, hauteur); gl.uniform1f(u.uSeed, (graine % 997) * 0.37 + 1);
      gl.viewport(0, 0, largeur, hauteur); gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(canvas, 0, 0, largeur, hauteur);
      if (r.strength < 1) { ctx.globalAlpha = 1 - r.strength; ctx.drawImage(plein, 0, 0, largeur, hauteur); ctx.globalAlpha = 1; }
      return true;
    },
  };
}

let gl: ReturnType<typeof creerGL> | undefined;
/** Vrai si le viseur peut être rendu en direct. Sinon il montre la vidéo brute, et seules les photos sont développées. */
export const enDirect = () => { gl ??= creerGL(); return gl !== null; };

/** Développe `source` dans `cible`. Le canvas de sortie appartient à l'appelant. */
export function rendre(cible: HTMLCanvasElement, source: Source, r: ReglageFilm, o: Options) {
  if (cible.width !== o.largeur || cible.height !== o.hauteur) { cible.width = o.largeur; cible.height = o.hauteur; }
  const ctx = cible.getContext('2d')!, preset = FILMS[r.id];
  if (enDirect() && gl!.rendre(ctx, source, preset, r, o)) return cible;
  couvrir(cible, source, o.largeur, o.hauteur, o.miroir);
  const im = ctx.getImageData(0, 0, o.largeur, o.hauteur);
  developperPixels(im.data, o.largeur, o.hauteur, preset, r, o.graine); ctx.putImageData(im, 0, 0);
  return cible;
}

export type Cadrage = { x: number; y: number; zoom: number };       // centre de 0 à 1, zoom ≥ 1
export type Photo = { id: string; image: HTMLCanvasElement; cadrage: Cadrage };

/** Partie de l'image gardée, au format w/h. */
export function fenetre(iw: number, ih: number, ratio: number, { x, y, zoom }: Cadrage) {
  const w = Math.min(iw, ih * ratio) / zoom, h = w / ratio;
  return { x: Math.min(iw - w, Math.max(0, x * iw - w / 2)), y: Math.min(ih - h, Math.max(0, y * ih - h / 2)), w, h };
}

let brouillon: HTMLCanvasElement | null = null;        // réutilisé : pas d'allocation en pleine séance
/** Une photo, recadrée puis développée. Même identifiant, même grain, à toutes les tailles. */
export function tirer(photo: Photo, r: ReglageFilm, largeur: number, hauteur: number, cible = document.createElement('canvas')) {
  const f = fenetre(photo.image.width, photo.image.height, largeur / hauteur, photo.cadrage);
  const t = (brouillon ??= document.createElement('canvas')); if (t.width !== largeur || t.height !== hauteur) { t.width = largeur; t.height = hauteur; }
  const x = t.getContext('2d')!; x.imageSmoothingQuality = 'high'; if (f.w > 2 * largeur) x.drawImage(parMoities(photo.image, f.x, f.y, f.w, f.h, largeur), 0, 0, largeur, hauteur); else x.drawImage(photo.image, f.x, f.y, f.w, f.h, 0, 0, largeur, hauteur);
  return rendre(cible, t, r, { largeur, hauteur, graine: graineDe(photo.id) });
}

// ---------- tirages gardés ----------
// Développer coûte cher, surtout sous Safari : chaque photo est développée à quelques largeurs seulement, puis réduite d'un tiers au plus.
const PALIERS = [96, 136, 192, 272, 384, 448, 544, 768], BUDGET = 9e6;                       // en pixels : environ 36 Mo
const tirages = new Map<string, HTMLCanvasElement>(), derniers = new Map<string, { film: FilmId; c: HTMLCanvasElement }>(); let pixels = 0;
const palier = (w: number) => PALIERS.find((x) => x >= w);
const cleVue = (p: Photo, ratio: number) => `${p.id}|${p.cadrage.x},${p.cadrage.y},${p.cadrage.zoom}|${ratio.toFixed(2)}|`;
const cleFilm = (r: ReglageFilm) => `${r.id},${r.strength},${r.grain},${r.exposure},${r.leak},${r.dust}|`;
/** Une photo développée, d'au moins `largeur` pixels. Partagée : ne pas dessiner dessus. Au-delà du dernier palier, elle est faite sur mesure et n'est pas gardée. */
export function tirage(photo: Photo, r: ReglageFilm, largeur: number, hauteur: number): HTMLCanvasElement {
  const w = palier(largeur); if (!w) return tirer(photo, r, largeur, hauteur);
  const vue = cleVue(photo, largeur / hauteur), cle = vue + cleFilm(r) + w; let c = tirages.get(cle);
  if (c) tirages.delete(cle); else { c = tirer(photo, r, w, Math.round((w * hauteur) / largeur)); pixels += c.width * c.height; }
  tirages.set(cle, c); derniers.delete(vue); derniers.set(vue, { film: r.id, c }); if (derniers.size > 24) derniers.delete(derniers.keys().next().value!);
  for (const [k, v] of tirages) { if (pixels <= BUDGET || v === c) break; tirages.delete(k); pixels -= v.width * v.height; }
  return c;
}
/**
 * De quoi montrer quelque chose tout de suite quand le bon tirage n'est pas prêt : le même à une autre largeur, sinon la photo sur le film qu'on quitte.
 * Rien si le bon est prêt, ou si seul un réglage a bougé : un curseur se suit en direct.
 */
export function tirageVoisin(photo: Photo, r: ReglageFilm, largeur: number, hauteur: number) {
  const vue = cleVue(photo, largeur / hauteur), base = vue + cleFilm(r), w = palier(largeur); if (!w || tirages.has(base + w)) return null;
  const l = PALIERS.filter((x) => tirages.has(base + x)).sort((a, b) => Math.abs(Math.log(a / w)) - Math.abs(Math.log(b / w))); if (l.length) return tirages.get(base + l[0])!;
  const d = derniers.get(vue); return d && d.film !== r.id ? d.c : null;
}
