import { create } from 'zustand';
import { toBlobAsync } from '@/lib/encoder';
import type { FilmId } from '@/lib/film/presets';
import { START_MODE, newPhoto, useStudio } from '@/lib/studio';
import { isValidId, readLink, newLink, type Link } from './link';
import { joinHalves, opposite, extract, HALF } from './halves';
import { encrypt, unpack, decrypt, pack, WEIGHT_MAX, POSES, type Side, type Packet, type Part } from './packet';

/**
 * Two people far from each other: each takes their half of the photos.
 * `first` begins and gets a link, `second` opens it and completes, `done` looks at the joined photos.
 */
export type Duo = { role: 'first' | 'second' | 'done'; side: Side; others: HTMLCanvasElement[]; link: Link | null };
/** `sending`: where the return of the complete photos to the first person stands. */
export const useDuo = create<{ duo: Duo | null; sending: 'sending' | 'sent' | 'failed' | null }>(() => ({ duo: null, sending: null }));

export const beginDuo = (side: Side) => { useStudio.setState({ format: 'pair4', mode: START_MODE, track: null, photos: [], targets: null, auto: false, saved: false }); useDuo.setState({ duo: { role: 'first', side, others: [], link: null }, sending: null }); };
export const quit = () => useDuo.setState({ duo: null, sending: null });
/** The other half of pose `k`. A photo already taken carries its own: it may have changed place on the board. */
export function otherHalf(k: number): HTMLCanvasElement | null {
  const { duo } = useDuo.getState(), already = useStudio.getState().photos[k]; if (duo?.role !== 'second') return null; return already ? extract(already.image, opposite(duo.side)) : (duo.others[k] ?? null);
}
export const completeHalf = (mine: HTMLCanvasElement, k: number) => { const { duo } = useDuo.getState(); return duo ? joinHalves(mine, otherHalf(k), duo.side) : mine; };

// ---------- the link we are waiting for, kept on the first person's device ----------
const KEY = 'photobooth-duo';
export function awaitedLink(): Link | null { try { const l = readLink(localStorage.getItem(KEY) ?? ''); return l && isValidId(l.id) ? l : null; } catch { return null; } }
export const setAwaitedLink = (l: Link | null) => { try { if (l) localStorage.setItem(KEY, `#d=${l.id}.${l.key}`); else localStorage.removeItem(KEY); } catch { /* private browsing: the link stays in the conversation */ } };

// ---------- the network ----------
const address = (l: Link, part: Part) => `/api/duo/${l.id}/${part}`;
async function send(l: Link, part: Part, images: HTMLCanvasElement[], film: FilmId, side: Side) {
  let body: Uint8Array<ArrayBuffer> | null = null;
  for (const q of [0.88, 0.75, 0.6]) {
    const photos: Uint8Array<ArrayBuffer>[] = []; for (const c of images) photos.push(new Uint8Array(await (await toBlobAsync(c, 'image/jpeg', q)).arrayBuffer()));
    body = await encrypt(pack({ film, side, photos }), l, part); if (body.length <= WEIGHT_MAX) break;
  }
  const r = await fetch(address(l, part), { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: body }); if (!r.ok) throw new Error(String(r.status));
}
/** Sends the first person's halves, and returns the link to share. */
export async function sendHalves(): Promise<Link> {
  const { duo } = useDuo.getState(), { photos, film } = useStudio.getState(); if (duo?.role !== 'first') throw new Error('duo'); if (duo.link) return duo.link;
  const link = newLink(); await send(link, 'a', photos.map((p) => extract(p!.image, duo.side)), film, duo.side);
  setAwaitedLink(link); useDuo.setState({ duo: { ...duo, link } }); useStudio.setState({ saved: true }); return link;
}
/** Sends the joined photos back: the same link then shows them to both. */
export async function sendBack() {
  const { duo, sending } = useDuo.getState(), { photos, film } = useStudio.getState(); if (duo?.role !== 'second' || !duo.link || sending === 'sending') return; useDuo.setState({ sending: 'sending' });
  try { await send(duo.link, 'b', photos.map((p) => p!.image), film, duo.side); useDuo.setState({ sending: 'sent' }); } catch { useDuo.setState({ sending: 'failed' }); }
}
async function read(l: Link, part: Part): Promise<Packet | null> {
  const r = await fetch(address(l, part), { cache: 'no-store' }); if (r.status === 404 || r.status === 410) return null; if (!r.ok) throw new Error(String(r.status));
  const plain = await decrypt(new Uint8Array(await r.arrayBuffer()), l, part); return plain && unpack(plain);
}
/** Are the photos joined? Only reads whether the packet exists. */
export const isComplete = async (l: Link) => (await fetch(address(l, 'b'), { method: 'HEAD', cache: 'no-store' })).ok;

async function decode(p: Packet, w: number, h: number) {
  return Promise.all(p.photos.map(async (o) => { const b = await createImageBitmap(new Blob([o], { type: 'image/jpeg' })), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(b, 0, 0, w, h); b.close(); return c; }));
}
/** What a link contains: the halves to complete, the joined photos, or nothing if it has expired. */
export async function openLink(l: Link): Promise<{ state: 'invite' | 'complete'; packet: Packet; images: HTMLCanvasElement[] } | null> {
  if (!isValidId(l.id)) return null; const [w, h] = HALF, b = (await isComplete(l)) ? await read(l, 'b') : null; if (b) return { state: 'complete', packet: b, images: await decode(b, 2 * w, h) };
  const a = await read(l, 'a'); return a && { state: 'invite', packet: a, images: await decode(a, w, h) };
}
export function answer(l: Link, p: Packet, others: HTMLCanvasElement[]) {
  useStudio.setState({ format: 'pair4', mode: START_MODE, track: null, film: p.film, photos: [], targets: null, auto: false, saved: false }); useDuo.setState({ duo: { role: 'second', side: opposite(p.side), others, link: l }, sending: null });
}
export function show(l: Link, p: Packet, images: HTMLCanvasElement[]) {
  setAwaitedLink(null); useStudio.setState({ format: 'pair4', film: p.film, photos: images.slice(0, POSES).map(newPhoto), targets: null, auto: false, saved: false }); useDuo.setState({ duo: { role: 'done', side: p.side, others: [], link: l }, sending: null });
}
