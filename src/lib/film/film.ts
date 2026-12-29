// Film rendering in WebGL2: a single context for the viewfinder, the thumbnails and the export.
// Ported from the film-rendering skill, plus a Canvas 2D fallback when WebGL2 is missing.
import { byHalves } from '../image';
import { FRAG } from './shader';
import { FILMS, seedOf, type FilmId, type Preset, type FilmSetting } from './presets';
import { developPixels } from './fallback';

const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FIELDS = ['exposure', 'contrast', 'fade', 'saturation', 'temp', 'tint', 'split', 'mono', 'grain', 'grainSize', 'grainChroma', 'halation', 'bloom', 'vignette', 'leak', 'dust'] as const;
const uniformName = (c: string) => 'u' + c[0].toUpperCase() + c.slice(1);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export type Source = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageBitmap;
const size = (s: Source): [number, number] =>
  s instanceof HTMLVideoElement ? [s.videoWidth, s.videoHeight] : s instanceof HTMLImageElement ? [s.naturalWidth, s.naturalHeight] : [s.width, s.height];

/** “cover” cropping, with mirror. */
export function cover(target: HTMLCanvasElement, source: Source, w: number, h: number, mirror = false) {
  const [sw, sh] = size(source);
  if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
  const x = target.getContext('2d')!, e = Math.max(w / sw, h / sh);
  x.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? w : 0, 0); x.imageSmoothingQuality = 'high';
  x.drawImage(source, (w - sw * e) / 2, (h - sh * e) / 2, sw * e, sh * e); x.setTransform(1, 0, 0, 1, 0, 0);
  return target;
}

type Options = { width: number; height: number; seed: number; mirror?: boolean };

function createGL() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  let u: Record<string, WebGLUniformLocation | null> = {}, tex: WebGLTexture[] = [], lost = false;
  const full = document.createElement('canvas'), minis = [4, 16, 32].map(() => document.createElement('canvas'));
  const prepare = () => {
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? 'shader');
      return o;
    };
    const prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'program');
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ['uSrc', 'uBlur', 'uRes', 'uSeed', 'uShadowTone', 'uHighTone', ...FIELDS.map(uniformName)]) u[n] = gl.getUniformLocation(prog, n);
    tex = [0, 1].map((i) => {
      const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      return t;
    });
    gl.uniform1i(u.uSrc, 0); gl.uniform1i(u.uBlur, 1);
  };
  try { prepare(); } catch { return null; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { prepare(); lost = false; });

  return {
    render(ctx: CanvasRenderingContext2D, source: Source, preset: Preset, r: FilmSetting, { width, height, seed, mirror }: Options) {
      if (lost || gl.isContextLost()) return false;
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      cover(full, source, width, height, mirror);
      let previous = full; [4, 16, 32].forEach((d, i) => { previous = cover(minis[i], previous, Math.max(2, (width / d) | 0), Math.max(2, (height / d) | 0)); });
      [full, previous].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
      const v = { ...preset, exposure: preset.exposure + r.exposure, grain: preset.grain * r.grain, leak: preset.leak * r.leak, dust: preset.dust * r.dust };
      for (const c of FIELDS) gl.uniform1f(u[uniformName(c)], v[c]);
      gl.uniform3fv(u.uShadowTone, rgb(preset.shadow)); gl.uniform3fv(u.uHighTone, rgb(preset.high));
      gl.uniform2f(u.uRes, width, height); gl.uniform1f(u.uSeed, (seed % 997) * 0.37 + 1);
      gl.viewport(0, 0, width, height); gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(canvas, 0, 0, width, height);
      if (r.strength < 1) { ctx.globalAlpha = 1 - r.strength; ctx.drawImage(full, 0, 0, width, height); ctx.globalAlpha = 1; }
      return true;
    },
  };
}

let gl: ReturnType<typeof createGL> | undefined;
/** True if the viewfinder can be rendered live. Otherwise it shows the raw video, and only the photos are developed. */
export const canRenderLive = () => { gl ??= createGL(); return gl !== null; };

/** Develops `source` into `target`. The output canvas belongs to the caller. */
export function render(target: HTMLCanvasElement, source: Source, r: FilmSetting, o: Options) {
  if (target.width !== o.width || target.height !== o.height) { target.width = o.width; target.height = o.height; }
  const ctx = target.getContext('2d')!, preset = FILMS[r.id];
  if (canRenderLive() && gl!.render(ctx, source, preset, r, o)) return target;
  cover(target, source, o.width, o.height, o.mirror);
  const im = ctx.getImageData(0, 0, o.width, o.height);
  developPixels(im.data, o.width, o.height, preset, r, o.seed); ctx.putImageData(im, 0, 0);
  return target;
}

export type Crop = { x: number; y: number; zoom: number };       // centre from 0 to 1, zoom ≥ 1
export type Photo = { id: string; image: HTMLCanvasElement; crop: Crop };

/** The part of the image kept, in w/h format. */
export function cropWindow(iw: number, ih: number, ratio: number, { x, y, zoom }: Crop) {
  const w = Math.min(iw, ih * ratio) / zoom, h = w / ratio;
  return { x: Math.min(iw - w, Math.max(0, x * iw - w / 2)), y: Math.min(ih - h, Math.max(0, y * ih - h / 2)), w, h };
}

let draft: HTMLCanvasElement | null = null;        // reused: no allocation in the middle of a session
/** A photo, cropped then developed. Same id, same grain, at every size. */
export function printPhoto(photo: Photo, r: FilmSetting, width: number, height: number, target = document.createElement('canvas')) {
  const f = cropWindow(photo.image.width, photo.image.height, width / height, photo.crop);
  const t = (draft ??= document.createElement('canvas')); if (t.width !== width || t.height !== height) { t.width = width; t.height = height; }
  const x = t.getContext('2d')!; x.imageSmoothingQuality = 'high'; if (f.w > 2 * width) x.drawImage(byHalves(photo.image, f.x, f.y, f.w, f.h, width), 0, 0, width, height); else x.drawImage(photo.image, f.x, f.y, f.w, f.h, 0, 0, width, height);
  return render(target, t, r, { width, height, seed: seedOf(photo.id) });
}

// ---------- kept prints ----------
// Developing is costly, especially in Safari: each photo is developed at a few widths only, then reduced by a third at most.
const TIERS = [96, 136, 192, 272, 384, 448, 544, 768], BUDGET = 9e6;                       // in pixels: about 36 MB
const prints = new Map<string, HTMLCanvasElement>(), latest = new Map<string, { film: FilmId; c: HTMLCanvasElement }>(); let pixels = 0;
const tier = (w: number) => TIERS.find((x) => x >= w);
const viewKey = (p: Photo, ratio: number) => `${p.id}|${p.crop.x},${p.crop.y},${p.crop.zoom}|${ratio.toFixed(2)}|`;
const filmKey = (r: FilmSetting) => `${r.id},${r.strength},${r.grain},${r.exposure},${r.leak},${r.dust}|`;
/** A developed photo, at least `width` pixels wide. Shared: do not draw on it. Beyond the last tier, it is made to measure and not kept. */
export function print(photo: Photo, r: FilmSetting, width: number, height: number): HTMLCanvasElement {
  const w = tier(width); if (!w) return printPhoto(photo, r, width, height);
  const view = viewKey(photo, width / height), key = view + filmKey(r) + w; let c = prints.get(key);
  if (c) prints.delete(key); else { c = printPhoto(photo, r, w, Math.round((w * height) / width)); pixels += c.width * c.height; }
  prints.set(key, c); latest.delete(view); latest.set(view, { film: r.id, c }); if (latest.size > 24) latest.delete(latest.keys().next().value!);
  for (const [k, v] of prints) { if (pixels <= BUDGET || v === c) break; prints.delete(k); pixels -= v.width * v.height; }
  return c;
}
/**
 * Something to show at once when the right print is not ready: the same at another width, or else the photo on the film being left.
 * Nothing if the right one is ready, or if only a setting has moved: a slider is followed live.
 */
export function neighbourPrint(photo: Photo, r: FilmSetting, width: number, height: number) {
  const view = viewKey(photo, width / height), base = view + filmKey(r), w = tier(width); if (!w || prints.has(base + w)) return null;
  const l = TIERS.filter((x) => prints.has(base + x)).sort((a, b) => Math.abs(Math.log(a / w)) - Math.abs(Math.log(b / w))); if (l.length) return prints.get(base + l[0])!;
  const d = latest.get(view); return d && d.film !== r.id ? d.c : null;
}
