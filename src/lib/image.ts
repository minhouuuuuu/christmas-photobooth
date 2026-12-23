/**
 * Pixels de toile par pixel CSS. Un écran de téléphone en a trois : une toile faite à deux y est agrandie, donc floue, avec des marches sur les obliques.
 * Entier au-dessus de 2, pour que la toile tombe juste. `w` × `h` : sa taille affichée. Une très grande toile reste à 2, pour la mémoire de Safari.
 */
const SURFACE = 4e6;
export function densite(w: number, h: number, max = 3) { const d = devicePixelRatio || 1; return d < 2.5 ? Math.min(2, d) : w * h * 9 > SURFACE ? 2 : Math.min(3, max); }

/**
 * Réduit une image de plus de moitié sans marches. Safari ne lit que quatre points par pixel, même avec `imageSmoothingQuality` : au-delà de deux fois plus petit, il en saute.
 * On passe donc par des moitiés. `w` : la largeur voulue, ce qui est rendu fait au moins cela.
 */
export function parMoities(im: CanvasImageSource, x: number, y: number, sw: number, sh: number, w: number): HTMLCanvasElement {
  let c: HTMLCanvasElement | null = null, l = sw, h = sh;
  do {
    const n = document.createElement('canvas'), g = n.getContext('2d')!; n.width = Math.max(1, Math.round(l / 2)); n.height = Math.max(1, Math.round(h / 2)); g.imageSmoothingQuality = 'high';
    if (c) g.drawImage(c, 0, 0, n.width, n.height); else g.drawImage(im, x, y, sw, sh, 0, 0, n.width, n.height);
    c = n; l = n.width; h = n.height;
  } while (l >= 2 * w);
  return c;
}
const reductions = new WeakMap<CanvasImageSource, Map<number, HTMLCanvasElement>>();
/** Un dessin fait en grand, prêt à être posé à `w` pixels de large. Par paliers, trois par doublement, gardés tant que le dessin existe. */
export function reduite<T extends HTMLCanvasElement | HTMLImageElement>(im: T, w: number): T | HTMLCanvasElement {
  const n = Math.ceil(Math.log2(Math.max(8, w)) * 3 - 1e-6), l = 2 ** (n / 3); if (l * 1.5 > im.width) return im;
  let p = reductions.get(im); if (!p) reductions.set(im, (p = new Map())); const deja = p.get(n); if (deja) return deja;
  const de = im.width >= 2 * l ? parMoities(im, 0, 0, im.width, im.height, l) : im, c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = Math.round(l); c.height = Math.max(1, Math.round((l * im.height) / im.width)); g.imageSmoothingQuality = 'high'; g.drawImage(de, 0, 0, c.width, c.height); p.set(n, c); return c;
}

// Lecture d'une image choisie par la personne, HEIC compris. Tout se passe dans le navigateur.
async function ouvrir(f: File): Promise<ImageBitmap> {
  try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch (e) {
    if (!/hei[cf]/i.test(f.type + f.name)) throw e;
    const { heicTo } = await import('heic-to/next');      // lourd, chargé seulement si le navigateur ne sait pas lire le HEIC
    return heicTo({ blob: f, type: 'bitmap' });
  }
}
/** Un canvas devenu image affichable et dessinable, en JPEG pour ménager la mémoire. */
export async function enImage(c: HTMLCanvasElement) {
  const b = await new Promise<Blob>((ok, non) => c.toBlob((x) => (x ? ok(x) : non(new Error('toBlob'))), 'image/jpeg', 0.92)), url = URL.createObjectURL(b), image = new Image();
  image.src = url; await image.decode(); return { image, url };
}
export function quartDeTour(im: HTMLImageElement) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = im.height; c.height = im.width; x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(im, 0, 0); return c;
}
/** L'image redressée, son plus grand côté ramené à `max` pixels. */
export async function lireImage(f: File, max: number): Promise<HTMLCanvasElement> {
  const b = await ouvrir(f), e = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
  const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
  return c;
}
