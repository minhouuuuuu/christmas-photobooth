const encodeInPlace = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error('toBlob'))), type, q));
let worker: Worker | null | undefined, n = 0;
const waiting = new Map<number, (b?: Blob) => void>();
function startWorker() {
  if (worker !== undefined) return worker;
  try {
    if (typeof OffscreenCanvas === 'undefined' || !('convertToBlob' in OffscreenCanvas.prototype)) return (worker = null);
    const w = new Worker(new URL('./encoder.worker.ts', import.meta.url)); w.onmessage = (e: MessageEvent<{ n: number; blob?: Blob }>) => { waiting.get(e.data.n)?.(e.data.blob); waiting.delete(e.data.n); };
    w.onerror = () => { worker = null; for (const f of waiting.values()) f(); waiting.clear(); }; return (worker = w);
  } catch { return (worker = null); }
}
/** A canvas turned into a file, without blocking the page. Where that is impossible, the browser encodes it on the spot. */
export async function toBlobAsync(c: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  const w = startWorker(); if (!w) return encodeInPlace(c, type, quality);
  try {
    const image = await createImageBitmap(c), k = ++n, b = await new Promise<Blob | undefined>((ok) => { waiting.set(k, ok); w.postMessage({ n: k, image, type, quality }, [image]); });
    return b ?? (await encodeInPlace(c, type, quality));
  } catch { return encodeInPlace(c, type, quality); }
}
