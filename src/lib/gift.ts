import { create } from 'zustand';
import { z } from 'zod';
import { ORDER, type PaintingId } from './paintings';

// A gift fits entirely in the link's fragment (#t=…). A fragment is never sent to the server.
// On reading, the content is hostile by principle: at the slightest doubt we return `null`, and the ordinary booth opens.
export type Gift = { name: string; message: string; painting: PaintingId; date: string | null };      // date: YYYY-MM-DD

export const NAME_MAX = 24, MESSAGE_MAX = 280, LINK_MAX = 4096;
// control characters and writing-direction overrides: they are used to disguise a text
const HIDDEN = /[\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069]/u, HIDDEN_BUT_NEWLINE = /[^\P{Cc}\n]|[\u2028\u2029\u202A-\u202E\u2066-\u2069]/u;

const Packet = z.strictObject({
  v: z.literal(1),
  n: z.string().max(NAME_MAX).refine((s) => s.trim() !== '' && !HIDDEN.test(s)),
  m: z.string().max(MESSAGE_MAX).refine((s) => !HIDDEN_BUT_NEWLINE.test(s)),
  p: z.enum(ORDER),
  d: z.iso.date().optional(),
});

const clean = (s: string, pattern: RegExp) => s.normalize('NFC').replace(new RegExp(pattern.source, 'gu'), ' ').trim();

/** Returns the fragment, `#t=` included, or `null` if the content is not acceptable. */
export function encode(c: Gift): string | null {
  const p = Packet.safeParse({ v: 1, n: clean(c.name, HIDDEN), m: clean(c.message, HIDDEN_BUT_NEWLINE).replace(/\n{3,}/g, '\n\n'), p: c.painting, ...(c.date ? { d: c.date } : {}) });
  if (!p.success) return null;
  let raw = ''; for (const o of new TextEncoder().encode(JSON.stringify(p.data))) raw += String.fromCharCode(o);
  return `#t=${btoa(raw).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
}

export function decode(fragment: string): Gift | null {
  const code = /^#t=([\w-]+)$/.exec(fragment)?.[1];
  if (!code || code.length > LINK_MAX) return null;
  try {
    const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
    const p = Packet.safeParse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
    return p.success ? { name: p.data.n, message: p.data.m, painting: p.data.p, date: p.data.d ?? null } : null;
  } catch { return null; }
}

/** The gift of the opened link. Never stored: it lives in the address, and nowhere else. */
export const useGift = create<{ gift: Gift | null }>(() => ({ gift: null }));

export const giftDate = (c: Gift | null) => (c?.date ? c.date.split('-').reverse().join('.') : null);
