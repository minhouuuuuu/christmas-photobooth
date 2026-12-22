import { describe, expect, it, vi } from 'vitest';
import { ecrireLien, idValable, JOURS, lireLien, nouveauLien } from '@/lib/distance/lien';
import { chiffrer, deballer, dechiffrer, emballer, POSES, type Paquet } from '@/lib/distance/paquet';

const photos = Array.from({ length: POSES }, (_, k) => Uint8Array.from({ length: 200 + k }, (_, i) => (i * 7 + k) % 256)), paquet: Paquet = { film: 'nang-san' as Paquet['film'], cote: 'droite', photos };

describe('le lien', () => {
  it('se relit, et tient dans un message', () => { const l = nouveauLien(), f = ecrireLien(l); expect(lireLien(f)).toEqual(l); expect(f.length).toBeLessThan(60); });
  it('refuse ce qui n’en est pas un', () => { for (const f of ['', '#d=', '#t=abc', '#d=../../etc.passwd', `#d=${'a'.repeat(30)}.${'b'.repeat(22)}`, `${ecrireLien(nouveauLien())}x`]) expect(lireLien(f)).toBeNull(); });
  it('périme au bout de sept jours, et ne se date pas dans le futur', () => {
    const l = nouveauLien(), t = Date.now(); expect(idValable(l.id)).toBe(true); vi.useFakeTimers();
    try { vi.setSystemTime(t + JOURS * 864e5); expect(idValable(l.id)).toBe(true); vi.setSystemTime(t + (JOURS + 1) * 864e5); expect(idValable(l.id)).toBe(false); vi.setSystemTime(t - 3 * 864e5); expect(idValable(l.id)).toBe(false); } finally { vi.useRealTimers(); }
    for (const x of ['../a', 'zzzzz-abcdefghijklmnop', '', 'a']) expect(idValable(x)).toBe(false);
  });
});

describe('le paquet', () => {
  it('s’emballe et se déballe', () => expect(deballer(emballer(paquet))).toEqual(paquet));
  it('refuse un contenu tronqué, allongé ou inventé', () => {
    const o = emballer(paquet); expect(deballer(o.slice(0, -1))).toBeNull(); expect(deballer(new Uint8Array([...o, 0]))).toBeNull(); expect(deballer(new Uint8Array(3))).toBeNull(); expect(deballer(new Uint8Array(5000).fill(255))).toBeNull();
    expect(deballer(emballer({ ...paquet, photos: photos.slice(1) }))).toBeNull(); expect(deballer(emballer({ ...paquet, film: 'autre' as Paquet['film'] }))).toBeNull();
  });
  it('ne s’ouvre qu’avec la clé du lien, à sa place, intact', async () => {
    const l = nouveauLien(), o = await chiffrer(emballer(paquet), l, 'a'); expect(deballer((await dechiffrer(o, l, 'a'))!)).toEqual(paquet);
    expect(await dechiffrer(o, { ...l, cle: nouveauLien().cle }, 'a')).toBeNull(); expect(await dechiffrer(o, l, 'b')).toBeNull(); expect(await dechiffrer(o, { ...l, id: nouveauLien().id }, 'a')).toBeNull();
    const abime = o.slice(); abime[40] ^= 1; expect(await dechiffrer(abime, l, 'a')).toBeNull();
    expect(new TextDecoder('latin1').decode(o)).not.toContain('nang-san');      // rien de lisible dans ce que garde le serveur
  });
});
