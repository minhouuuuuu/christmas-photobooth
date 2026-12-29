/** Copies a text. Fallback for in-app browsers without a clipboard; `host`: the open dialog, otherwise the selection is refused. */
export async function copy(text: string, host: HTMLElement) {
  try { await navigator.clipboard.writeText(text); }
  catch { const z = document.createElement('textarea'); z.value = text; host.append(z); z.select(); document.execCommand('copy'); z.remove(); }
}
