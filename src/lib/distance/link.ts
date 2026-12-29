// A “from afar” link: #d=<id>.<key>. The id says where the encrypted packet is. The key never leaves the fragment, which the browser does not send: the server keeps photos it cannot see.
export type Link = { id: string; key: string };
export const DAYS = 7;
const ID = /^([0-9a-z]{3,5})-[\w-]{16}$/, today = () => Math.floor(Date.now() / 864e5);

const toText = (o: Uint8Array) => btoa(String.fromCharCode(...o)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
export const toBytes = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
const random = (n: number) => toText(crypto.getRandomValues(new Uint8Array(n)));

/** The id carries its creation day: an expired link is refused without reading anything. */
export const newLink = (): Link => ({ id: `${today().toString(36)}-${random(12)}`, key: random(16) });
export function isValidId(id: string) { const j = ID.exec(id)?.[1], age = j ? today() - parseInt(j, 36) : -9; return age >= -1 && age <= DAYS; }
export const writeLink = (l: Link) => `#d=${l.id}.${l.key}`;
export function readLink(fragment: string): Link | null { const m = /^#d=([\w-]{20,24})\.([\w-]{22})$/.exec(fragment); return m ? { id: m[1], key: m[2] } : null; }
