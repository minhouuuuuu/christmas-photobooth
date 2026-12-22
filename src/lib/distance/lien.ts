// Un lien « à distance » : #d=<id>.<clé>. L'id dit où est le paquet chiffré. La clé ne quitte jamais le fragment, que le navigateur n'envoie pas : le serveur garde des photos qu'il ne peut pas voir.
export type Lien = { id: string; cle: string };
export const JOURS = 7;
const ID = /^([0-9a-z]{3,5})-[\w-]{16}$/, aujourdhui = () => Math.floor(Date.now() / 864e5);

const enTexte = (o: Uint8Array) => btoa(String.fromCharCode(...o)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
export const enOctets = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
const hasard = (n: number) => enTexte(crypto.getRandomValues(new Uint8Array(n)));

/** L'id porte son jour de création : un lien périmé est refusé sans rien aller lire. */
export const nouveauLien = (): Lien => ({ id: `${aujourdhui().toString(36)}-${hasard(12)}`, cle: hasard(16) });
export function idValable(id: string) { const j = ID.exec(id)?.[1], age = j ? aujourdhui() - parseInt(j, 36) : -9; return age >= -1 && age <= JOURS; }
export const ecrireLien = (l: Lien) => `#d=${l.id}.${l.cle}`;
export function lireLien(fragment: string): Lien | null { const m = /^#d=([\w-]{20,24})\.([\w-]{22})$/.exec(fragment); return m ? { id: m[1], cle: m[2] } : null; }
