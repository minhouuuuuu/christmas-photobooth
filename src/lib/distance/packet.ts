import { z } from 'zod';
import { FILM_IDS, type FilmId } from '@/lib/film/presets';
import { toBytes, type Link } from './link';

export type Side = 'left' | 'right';
/** `a`: the first person's halves. `b`: the complete photos, once the other has been. */
export type Part = 'a' | 'b';
export const POSES = 8, WEIGHT_MAX = 4_200_000;      // Vercel refuses requests over 4.5 MB
/** `photos`: JPEGs, in the order of the poses. */
export type Packet = { film: FilmId; side: Side; photos: Uint8Array<ArrayBuffer>[] };

// Received content: hostile by principle, even when properly encrypted.
// The header keeps the words of its first version, `cote`, `gauche`, `droite` and `tailles`: links live for seven days, and two people may be running two versions of the site.
const WIRE_SIDE = { left: 'gauche', right: 'droite' } as const;
const Head = z.strictObject({ v: z.literal(1), film: z.enum(FILM_IDS as [FilmId, ...FilmId[]]), cote: z.enum(['gauche', 'droite']), tailles: z.array(z.int().min(100).max(1_500_000)).length(POSES) });

/** Length of the header on four bytes, the header, then the images end to end. */
export function pack(p: Packet): Uint8Array<ArrayBuffer> {
  const head = new TextEncoder().encode(JSON.stringify({ v: 1, film: p.film, cote: WIRE_SIDE[p.side], tailles: p.photos.map((x) => x.length) })), out = new Uint8Array(4 + head.length + p.photos.reduce((s, x) => s + x.length, 0));
  new DataView(out.buffer).setUint32(0, head.length); out.set(head, 4); let k = 4 + head.length; for (const x of p.photos) { out.set(x, k); k += x.length; } return out;
}
export function unpack(o: Uint8Array<ArrayBuffer>): Packet | null {
  try {
    const n = new DataView(o.buffer, o.byteOffset).getUint32(0); if (n > 2000) return null; const t = Head.safeParse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(o.subarray(4, 4 + n)))); if (!t.success) return null;
    if (4 + n + t.data.tailles.reduce((a, b) => a + b, 0) !== o.length) return null; let k = 4 + n;
    return { film: t.data.film, side: t.data.cote === WIRE_SIDE.left ? 'left' : 'right', photos: t.data.tailles.map((x) => o.slice(k, (k += x))) };
  } catch { return null; }
}

const keyOf = (l: Link) => crypto.subtle.importKey('raw', toBytes(l.key), 'AES-GCM', false, ['encrypt', 'decrypt']);
// the address is sealed with the content: a packet moved elsewhere no longer opens
const seal = (l: Link, part: Part) => new TextEncoder().encode(`${l.id}/${part}`);
export async function encrypt(plain: Uint8Array<ArrayBuffer>, l: Link, part: Part): Promise<Uint8Array<ArrayBuffer>> {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: seal(l, part) }, await keyOf(l), plain)), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return out;
}
/** `null` if the key is not the right one or if a single byte has changed. */
export async function decrypt(o: Uint8Array<ArrayBuffer>, l: Link, part: Part): Promise<Uint8Array<ArrayBuffer> | null> {
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.subarray(0, 12), additionalData: seal(l, part) }, await keyOf(l), o.subarray(12))); } catch { return null; }
}
