/** iPhone and iPad: a download ends up in Files. The system sheet puts the image in Photos. */
const onIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
export function shareable(files: File[]) { try { return !!navigator.canShare?.({ files: files }); } catch { return false; } }      // partial API depending on the browser

/** Saves the images. Returns false if the person closed the sheet without keeping anything. To be called inside a gesture. */
export async function saveFiles(files: File[]): Promise<boolean> {
  if (onIOS() && shareable(files)) { try { await navigator.share({ files: files }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; } }
  files.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20_000); }, i * 350));
  return true;
}
