import { describe, expect, it, vi } from 'vitest';
import { writeLink, isValidId, DAYS, readLink, newLink } from '@/lib/distance/link';
import { encrypt, unpack, decrypt, pack, POSES, type Packet } from '@/lib/distance/packet';

const photos = Array.from({ length: POSES }, (_, k) => Uint8Array.from({ length: 200 + k }, (_, i) => (i * 7 + k) % 256)), packet: Packet = { film: 'nang-san' as Packet['film'], side: 'right', photos };

describe('the link', () => {
  it('reads back, and fits in a message', () => { const l = newLink(), f = writeLink(l); expect(readLink(f)).toEqual(l); expect(f.length).toBeLessThan(60); });
  it('refuses what is not one', () => { for (const f of ['', '#d=', '#t=abc', '#d=../../etc.passwd', `#d=${'a'.repeat(30)}.${'b'.repeat(22)}`, `${writeLink(newLink())}x`]) expect(readLink(f)).toBeNull(); });
  it('expires after seven days, and cannot be dated in the future', () => {
    const l = newLink(), t = Date.now(); expect(isValidId(l.id)).toBe(true); vi.useFakeTimers();
    try { vi.setSystemTime(t + DAYS * 864e5); expect(isValidId(l.id)).toBe(true); vi.setSystemTime(t + (DAYS + 1) * 864e5); expect(isValidId(l.id)).toBe(false); vi.setSystemTime(t - 3 * 864e5); expect(isValidId(l.id)).toBe(false); } finally { vi.useRealTimers(); }
    for (const x of ['../a', 'zzzzz-abcdefghijklmnop', '', 'a']) expect(isValidId(x)).toBe(false);
  });
});

describe('the packet', () => {
  it('packs and unpacks', () => expect(unpack(pack(packet))).toEqual(packet));
  it('refuses truncated, lengthened or made-up content', () => {
    const o = pack(packet); expect(unpack(o.slice(0, -1))).toBeNull(); expect(unpack(new Uint8Array([...o, 0]))).toBeNull(); expect(unpack(new Uint8Array(3))).toBeNull(); expect(unpack(new Uint8Array(5000).fill(255))).toBeNull();
    expect(unpack(pack({ ...packet, photos: photos.slice(1) }))).toBeNull(); expect(unpack(pack({ ...packet, film: 'other' as Packet['film'] }))).toBeNull();
  });
  it('opens only with the link key, in its place, intact', async () => {
    const l = newLink(), o = await encrypt(pack(packet), l, 'a'); expect(unpack((await decrypt(o, l, 'a'))!)).toEqual(packet);
    expect(await decrypt(o, { ...l, key: newLink().key }, 'a')).toBeNull(); expect(await decrypt(o, l, 'b')).toBeNull(); expect(await decrypt(o, { ...l, id: newLink().id }, 'a')).toBeNull();
    const corrupted = o.slice(); corrupted[40] ^= 1; expect(await decrypt(corrupted, l, 'a')).toBeNull();
    expect(new TextDecoder('latin1').decode(o)).not.toContain('nang-san');      // nothing readable in what the server keeps
  });
  // the header words of the first version are the ones on the wire: a link sent before the code was in English must still open, and the other way round
  it('opens a link sent by the first version of the site', async () => {
    const l = readLink('#d=g1z-AAECAwQFBgcICQoL.AAECAwQFBgcICQoLDA0ODw')!, sizes = photos.map((x) => x.length);
    for (const [cote, side] of [['droite', 'right'], ['gauche', 'left']] as const) {
      const head = new TextEncoder().encode(JSON.stringify({ v: 1, film: 'nang-san', cote, tailles: sizes })), old = new Uint8Array(4 + head.length + sizes.reduce((a, b) => a + b, 0));
      new DataView(old.buffer).setUint32(0, head.length); old.set(head, 4); let k = 4 + head.length; for (const x of photos) { old.set(x, k); k += x.length; }
      expect(unpack((await decrypt(await encrypt(old, l, 'a'), l, 'a'))!)).toEqual({ ...packet, side }); expect(pack({ ...packet, side })).toEqual(old);
    }
  });
});
