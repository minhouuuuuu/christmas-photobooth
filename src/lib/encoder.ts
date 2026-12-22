const surPlace = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error('toBlob'))), type, q));
let ouvrier: Worker | null | undefined, n = 0;
const attente = new Map<number, (b?: Blob) => void>();
function engager() {
  if (ouvrier !== undefined) return ouvrier;
  try {
    if (typeof OffscreenCanvas === 'undefined' || !('convertToBlob' in OffscreenCanvas.prototype)) return (ouvrier = null);
    const w = new Worker(new URL('./encodeur.worker.ts', import.meta.url)); w.onmessage = (e: MessageEvent<{ n: number; blob?: Blob }>) => { attente.get(e.data.n)?.(e.data.blob); attente.delete(e.data.n); };
    w.onerror = () => { ouvrier = null; for (const f of attente.values()) f(); attente.clear(); }; return (ouvrier = w);
  } catch { return (ouvrier = null); }
}
/** Une toile devenue fichier, sans bloquer la page. Là où c'est impossible, le navigateur l'encode sur place. */
export async function enBlob(c: HTMLCanvasElement, type = 'image/png', qualite?: number): Promise<Blob> {
  const w = engager(); if (!w) return surPlace(c, type, qualite);
  try {
    const image = await createImageBitmap(c), k = ++n, b = await new Promise<Blob | undefined>((ok) => { attente.set(k, ok); w.postMessage({ n: k, image, type, qualite }, [image]); });
    return b ?? (await surPlace(c, type, qualite));
  } catch { return surPlace(c, type, qualite); }
}
