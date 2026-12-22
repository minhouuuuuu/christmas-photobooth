import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BlobNotFoundError, get, head, put } from '@vercel/blob';
import { JOURS } from './lien';
import type { Part } from './paquet';

// Où dorment les paquets chiffrés, sept jours au plus. En ligne : un magasin privé Vercel Blob, qui efface seul. Sur un ordinateur : un dossier temporaire.
const enLigne = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export const depotPret = () => enLigne() || !process.env.VERCEL;
const chemin = (id: string, part: Part) => `duo/${id}/${part}`, DOSSIER = join(tmpdir(), 'christmas-photobooth-duo'), fichier = (id: string, part: Part) => join(DOSSIER, `${id}.${part}`);

/** Faux si la place est déjà prise : les moitiés envoyées ne se remplacent pas. Les photos réunies, elles, peuvent être renvoyées. */
export async function ecrire(id: string, part: Part, octets: Buffer): Promise<boolean> {
  if (enLigne()) {
    if (part === 'a' && (await existe(id, 'a'))) return false;
    await put(chemin(id, part), octets, { access: 'private', contentType: 'application/octet-stream', allowOverwrite: part === 'b', ttlDays: JOURS, cacheControlMaxAge: 60 }); return true;
  }
  await mkdir(DOSSIER, { recursive: true }); for (const f of await readdir(DOSSIER)) { const c = join(DOSSIER, f), s = await stat(c).catch(() => null); if (s && Date.now() - s.mtimeMs > JOURS * 864e5) await rm(c, { force: true }); }
  try { await writeFile(fichier(id, part), octets, { flag: part === 'a' ? 'wx' : 'w' }); return true; } catch (e) { if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false; throw e; }
}
export async function lire(id: string, part: Part): Promise<ReadableStream | Buffer<ArrayBuffer> | null> {
  if (enLigne()) return (await get(chemin(id, part), { access: 'private', useCache: false }))?.stream ?? null;
  return readFile(fichier(id, part)).catch(() => null) as Promise<Buffer<ArrayBuffer> | null>;
}
export async function existe(id: string, part: Part): Promise<boolean> {
  if (!enLigne()) return !!(await stat(fichier(id, part)).catch(() => null));
  try { await head(chemin(id, part)); return true; } catch (e) { if (e instanceof BlobNotFoundError) return false; throw e; }
}
