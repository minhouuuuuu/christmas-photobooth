import type { Ctx } from './skins/skins';

let stack = '';
/** The site's only font, written in tokens.css. `spacing`: letter spacing, as a share of the size. */
export function setFont(c: Ctx, size: number, weight = 500, spacing = 0) {
  stack ||= getComputedStyle(document.documentElement).getPropertyValue('--font').trim();
  c.font = `${weight} ${size}px ${stack || 'system-ui, sans-serif'}`; c.letterSpacing = `${size * spacing}px`;      // an old Safari ignores letter spacing, without an error
}
/** The same, reduced until the text fits the width. */
export function fitText(c: Ctx, text: string, width: number, size: number, weight = 500, spacing = 0, smallest = 10) {
  for (let t = size; ; t--) { setFont(c, t, weight, spacing); if (t <= smallest || c.measureText(text).width <= width) return; }
}
