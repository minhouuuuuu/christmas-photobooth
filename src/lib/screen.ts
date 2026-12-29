import { useSyncExternalStore } from 'react';

// The size comes from a 100svh box, never from `innerHeight`: on iPhone the latter loses the height of the keyboard, and Safari does not say when the keyboard closes.
type Size = { w: number; h: number; /** What must be left free at the very bottom: the iPhone's home gesture. */ bottom: number };
const SERVER: Size = { w: 390, h: 844, bottom: 0 }, subscribers = new Set<() => void>();
let size: Size | null = null, witness: HTMLElement | null = null;
function measureUp(): Size {
  if (!witness) {
    witness = document.createElement('div'); witness.ariaHidden = 'true'; witness.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100svh;visibility:hidden;pointer-events:none;z-index:-1'; document.body.append(witness);
    new ResizeObserver(() => { const a = size!, n = read(); if (n.w === a.w && n.h === a.h && n.bottom === a.bottom) return; size = n; for (const f of subscribers) f(); }).observe(witness);
    // once the keyboard is gone, Safari sometimes leaves the page shifted upwards
    document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement?.matches('input, textarea')) scrollTo(0, 0); }, 60));
  }
  return (size ??= read());
}
const read = (): Size => ({ w: witness!.clientWidth, h: witness!.clientHeight, bottom: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bottom')) || 0 });
const subscribe = (f: () => void) => { subscribers.add(f); return () => { subscribers.delete(f); }; };
/** The size of the screen, keyboard closed, kept up to date. */
export const useScreen = () => useSyncExternalStore(subscribe, measureUp, () => SERVER);
