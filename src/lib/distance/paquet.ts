import { z } from 'zod';
import { FILM_IDS, type FilmId } from '@/lib/film/presets';
import { enOctets, type Lien } from './lien';

export type Cote = 'gauche' | 'droite';
/** `a` : les moitiés de la première personne. `b` : les photos complètes, une fois l'autre passée. */
export type Part = 'a' | 'b';
export const POSES = 8, POIDS_MAX = 4_200_000;      // Vercel refuse au-delà de 4,5 Mo par requête
/** `photos` : des JPEG, dans l'ordre des poses. */
export type Paquet = { film: FilmId; cote: Cote; photos: Uint8Array<ArrayBuffer>[] };

// Contenu reçu : hostile par principe, même bien chiffré.
const Tete = z.strictObject({ v: z.literal(1), film: z.enum(FILM_IDS as [FilmId, ...FilmId[]]), cote: z.enum(['gauche', 'droite']), tailles: z.array(z.int().min(100).max(1_500_000)).length(POSES) });

/** Longueur de l'en-tête sur quatre octets, l'en-tête, puis les images bout à bout. */
export function emballer(p: Paquet): Uint8Array<ArrayBuffer> {
  const tete = new TextEncoder().encode(JSON.stringify({ v: 1, film: p.film, cote: p.cote, tailles: p.photos.map((x) => x.length) })), out = new Uint8Array(4 + tete.length + p.photos.reduce((s, x) => s + x.length, 0));
  new DataView(out.buffer).setUint32(0, tete.length); out.set(tete, 4); let k = 4 + tete.length; for (const x of p.photos) { out.set(x, k); k += x.length; } return out;
}
export function deballer(o: Uint8Array<ArrayBuffer>): Paquet | null {
  try {
    const n = new DataView(o.buffer, o.byteOffset).getUint32(0); if (n > 2000) return null; const t = Tete.safeParse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(o.subarray(4, 4 + n)))); if (!t.success) return null;
    if (4 + n + t.data.tailles.reduce((a, b) => a + b, 0) !== o.length) return null; let k = 4 + n;
    return { film: t.data.film, cote: t.data.cote, photos: t.data.tailles.map((x) => o.slice(k, (k += x))) };
  } catch { return null; }
}

const cleDe = (l: Lien) => crypto.subtle.importKey('raw', enOctets(l.cle), 'AES-GCM', false, ['encrypt', 'decrypt']);
// l'adresse est scellée avec le contenu : un paquet déplacé ailleurs ne s'ouvre plus
const sceau = (l: Lien, part: Part) => new TextEncoder().encode(`${l.id}/${part}`);
export async function chiffrer(clair: Uint8Array<ArrayBuffer>, l: Lien, part: Part): Promise<Uint8Array<ArrayBuffer>> {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: sceau(l, part) }, await cleDe(l), clair)), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return out;
}
/** `null` si la clé n'est pas la bonne ou si un seul octet a changé. */
export async function dechiffrer(o: Uint8Array<ArrayBuffer>, l: Lien, part: Part): Promise<Uint8Array<ArrayBuffer> | null> {
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.subarray(0, 12), additionalData: sceau(l, part) }, await cleDe(l), o.subarray(12))); } catch { return null; }
}
