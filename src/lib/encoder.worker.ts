// Encodes an image away from the main thread: a story in JPEG would block it for nearly half a second.
type Job = { n: number; image: ImageBitmap; type: string; quality?: number };
const scope = self as unknown as { onmessage: (e: MessageEvent<Job>) => void; postMessage: (m: { n: number; blob?: Blob }) => void };
scope.onmessage = async ({ data: { n, image, type, quality } }) => {
  try {
    const c = new OffscreenCanvas(image.width, image.height); c.getContext('2d')!.drawImage(image, 0, 0); image.close();
    const blob = await c.convertToBlob({ type, quality: quality }); if (blob.type !== type) throw new Error(blob.type); scope.postMessage({ n, blob });
  } catch { scope.postMessage({ n }); }
};
export {};
