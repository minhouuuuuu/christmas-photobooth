/** Copie un texte. Repli pour les navigateurs intégrés sans presse-papiers ; `hote` : la boîte de dialogue ouverte, sinon la sélection est refusée. */
export async function copier(texte: string, hote: HTMLElement) {
  try { await navigator.clipboard.writeText(texte); }
  catch { const z = document.createElement('textarea'); z.value = texte; hote.append(z); z.select(); document.execCommand('copy'); z.remove(); }
}
