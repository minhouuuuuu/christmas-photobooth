import { create } from 'zustand';
import { z } from 'zod';
import { ORDRE, type TableauId } from './paintings';

// Un cadeau tient tout entier dans le fragment du lien (#t=…). Un fragment n'est jamais envoyé au serveur.
// À la lecture, le contenu est hostile par principe : au moindre doute on rend `null`, et la cabine normale s'ouvre.
export type Cadeau = { nom: string; message: string; tableau: TableauId; date: string | null };      // date : AAAA-MM-JJ

export const NOM_MAX = 24, MESSAGE_MAX = 280, LIEN_MAX = 4096;
// caractères de contrôle et inversions de sens d'écriture : ils servent à maquiller un texte
const CACHES = /[\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069]/u, CACHES_SAUF_LIGNE = /[^\P{Cc}\n]|[\u2028\u2029\u202A-\u202E\u2066-\u2069]/u;

const Paquet = z.strictObject({
  v: z.literal(1),
  n: z.string().max(NOM_MAX).refine((s) => s.trim() !== '' && !CACHES.test(s)),
  m: z.string().max(MESSAGE_MAX).refine((s) => !CACHES_SAUF_LIGNE.test(s)),
  p: z.enum(ORDRE as [TableauId, ...TableauId[]]),
  d: z.iso.date().optional(),
});

const nettoyer = (s: string, motif: RegExp) => s.normalize('NFC').replace(new RegExp(motif.source, 'gu'), ' ').trim();

/** Rend le fragment, `#t=` compris, ou `null` si le contenu n'est pas acceptable. */
export function encoder(c: Cadeau): string | null {
  const p = Paquet.safeParse({ v: 1, n: nettoyer(c.nom, CACHES), m: nettoyer(c.message, CACHES_SAUF_LIGNE).replace(/\n{3,}/g, '\n\n'), p: c.tableau, ...(c.date ? { d: c.date } : {}) });
  if (!p.success) return null;
  let brut = ''; for (const o of new TextEncoder().encode(JSON.stringify(p.data))) brut += String.fromCharCode(o);
  return `#t=${btoa(brut).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
}

export function decoder(fragment: string): Cadeau | null {
  const code = /^#t=([\w-]+)$/.exec(fragment)?.[1];
  if (!code || code.length > LIEN_MAX) return null;
  try {
    const octets = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
    const p = Paquet.safeParse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(octets)));
    return p.success ? { nom: p.data.n, message: p.data.m, tableau: p.data.p, date: p.data.d ?? null } : null;
  } catch { return null; }
}

/** Le cadeau du lien ouvert. Jamais enregistré : il vit dans l'adresse, et nulle part ailleurs. */
export const useCadeau = create<{ cadeau: Cadeau | null }>(() => ({ cadeau: null }));

export const dateCadeau = (c: Cadeau | null) => (c?.date ? c.date.split('-').reverse().join('.') : null);
