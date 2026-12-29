import { density as recipient } from '@/lib/image';
import { canvasSize } from '@/lib/scene/layout';
import type { Scene } from '@/lib/scene/schema';

// Where everything goes in the editor. Shared with what prepares it ahead of time: at another size, the photos would have to be redone.
export const density = recipient;
/** The panel, and the room it leaves for the composition. `bottom`: the area reserved for the iPhone's home gesture. */
export function arrange(W: number, H: number, bottom: number) {
  const wide = W >= 900, top = 264 + bottom, panel = wide ? { left: W - 436, top: 16, width: 420, height: H - 32 } : { left: 0, top: H - top, width: W, height: top };
  return { wide, panel, place: wide ? { x: 24, y: 72, w: W - 436 - 48, h: H - 72 - 84 } : { x: 10, y: 64, w: W - 20, h: H - 64 - panel.height - 58 } };
}
/** The displayed size of a scene in the `w` × `h` space. */
export function fit(s: Scene, w: number, h: number) { const [tw, th] = canvasSize(s), k = Math.min(w / tw, h / th); return { tw, W: Math.round(tw * k), H: Math.round(th * k) }; }
