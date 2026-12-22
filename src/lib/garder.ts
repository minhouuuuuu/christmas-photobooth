/** iPhone et iPad : un téléchargement finit dans Fichiers. La feuille du système, elle, range l'image dans Photos. */
const surIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
export function partageable(fichiers: File[]) { try { return !!navigator.canShare?.({ files: fichiers }); } catch { return false; } }      // API partielle selon les navigateurs

/** Enregistre les images. Rend faux si la personne a refermé la feuille sans rien garder. À appeler dans un geste. */
export async function garderFichiers(fichiers: File[]): Promise<boolean> {
  if (surIOS() && partageable(fichiers)) { try { await navigator.share({ files: fichiers }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; } }
  fichiers.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20_000); }, i * 350));
  return true;
}
