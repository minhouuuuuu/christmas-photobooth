/**
 * Canvas pixels per CSS pixel. A phone screen has three: a canvas made at two is enlarged there, so blurred, with steps on the slanted lines.
 * An integer above 2, so that the canvas falls exactly. `w` × `h`: its displayed size. A very large canvas stays at 2, for Safari's memory.
 */
const SURFACE = 4e6;
export function density(w: number, h: number, max = 3) { const d = devicePixelRatio || 1; return d < 2.5 ? Math.min(2, d) : w * h * 9 > SURFACE ? 2 : Math.min(3, max); }

/**
 * Reduces an image by more than half without steps. Safari only reads four points per pixel, even with `imageSmoothingQuality`: beyond twice as small, it skips some.
 * So we go through halves. `w`: the wanted width, what is returned is at least that.
 */
export function byHalves(im: CanvasImageSource, x: number, y: number, sw: number, sh: number, w: number): HTMLCanvasElement {
  let c: HTMLCanvasElement | null = null, l = sw, h = sh;
  do {
    const n = document.createElement('canvas'), g = n.getContext('2d')!; n.width = Math.max(1, Math.round(l / 2)); n.height = Math.max(1, Math.round(h / 2)); g.imageSmoothingQuality = 'high';
    if (c) g.drawImage(c, 0, 0, n.width, n.height); else g.drawImage(im, x, y, sw, sh, 0, 0, n.width, n.height);
    c = n; l = n.width; h = n.height;
  } while (l >= 2 * w);
  return c;
}
const reductions = new WeakMap<CanvasImageSource, Map<number, HTMLCanvasElement>>();
/** A drawing made large, ready to be laid at `w` pixels wide. In tiers, three per doubling, kept as long as the drawing exists. */
export function reduced<T extends HTMLCanvasElement | HTMLImageElement>(im: T, w: number): T | HTMLCanvasElement {
  const n = Math.ceil(Math.log2(Math.max(8, w)) * 3 - 1e-6), l = 2 ** (n / 3); if (l * 1.5 > im.width) return im;
  let p = reductions.get(im); if (!p) reductions.set(im, (p = new Map())); const already = p.get(n); if (already) return already;
  const from = im.width >= 2 * l ? byHalves(im, 0, 0, im.width, im.height, l) : im, c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = Math.round(l); c.height = Math.max(1, Math.round((l * im.height) / im.width)); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, c.width, c.height); p.set(n, c); return c;
}

// Reading an image chosen by the person, HEIC included. Everything happens in the browser.
async function open(f: File): Promise<ImageBitmap> {
  try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch (e) {
    if (!/hei[cf]/i.test(f.type + f.name)) throw e;
    const { heicTo } = await import('heic-to/next');      // heavy, loaded only if the browser cannot read HEIC
    return heicTo({ blob: f, type: 'bitmap' });
  }
}
/** A canvas turned into an image that can be shown and drawn, as JPEG to spare memory. */
export async function toImage(c: HTMLCanvasElement) {
  const b = await new Promise<Blob>((ok, fail) => c.toBlob((x) => (x ? ok(x) : fail(new Error('toBlob'))), 'image/jpeg', 0.92)), url = URL.createObjectURL(b), image = new Image();
  image.src = url; await image.decode(); return { image, url };
}
export function quarterTurn(im: HTMLImageElement) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = im.height; c.height = im.width; x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(im, 0, 0); return c;
}
/** The image set upright, its longest side brought to `max` pixels. */
export async function readImage(f: File, max: number): Promise<HTMLCanvasElement> {
  const b = await open(f), e = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
  const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
  return c;
}
