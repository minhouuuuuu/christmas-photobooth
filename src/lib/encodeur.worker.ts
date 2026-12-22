// Encode une image loin du fil principal : une story en JPEG le bloquerait près d'une demi-seconde.
type Travail = { n: number; image: ImageBitmap; type: string; qualite?: number };
const ici = self as unknown as { onmessage: (e: MessageEvent<Travail>) => void; postMessage: (m: { n: number; blob?: Blob }) => void };
ici.onmessage = async ({ data: { n, image, type, qualite } }) => {
  try {
    const c = new OffscreenCanvas(image.width, image.height); c.getContext('2d')!.drawImage(image, 0, 0); image.close();
    const blob = await c.convertToBlob({ type, quality: qualite }); if (blob.type !== type) throw new Error(blob.type); ici.postMessage({ n, blob });
  } catch { ici.postMessage({ n }); }
};
export {};
