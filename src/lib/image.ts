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
