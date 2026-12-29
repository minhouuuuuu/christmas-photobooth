import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BlobNotFoundError, get, head, put } from '@vercel/blob';
import { DAYS } from './link';
import type { Part } from './packet';

// Where the encrypted packets sleep, seven days at most. Online: a private Vercel Blob store, which erases by itself. On a computer: a temporary folder.
const online = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export const storeReady = () => online() || !process.env.VERCEL;
const path = (id: string, part: Part) => `duo/${id}/${part}`, FOLDER = join(tmpdir(), 'christmas-photobooth-duo'), file = (id: string, part: Part) => join(FOLDER, `${id}.${part}`);

/** False if the place is already taken: sent halves cannot be replaced. The joined photos, however, can be sent again. */
export async function write(id: string, part: Part, bytes: Buffer): Promise<boolean> {
  if (online()) {
    if (part === 'a' && (await exists(id, 'a'))) return false;
    await put(path(id, part), bytes, { access: 'private', contentType: 'application/octet-stream', allowOverwrite: part === 'b', ttlDays: DAYS, cacheControlMaxAge: 60 }); return true;
  }
  await mkdir(FOLDER, { recursive: true }); for (const f of await readdir(FOLDER)) { const c = join(FOLDER, f), s = await stat(c).catch(() => null); if (s && Date.now() - s.mtimeMs > DAYS * 864e5) await rm(c, { force: true }); }
  try { await writeFile(file(id, part), bytes, { flag: part === 'a' ? 'wx' : 'w' }); return true; } catch (e) { if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false; throw e; }
}
export async function read(id: string, part: Part): Promise<ReadableStream | Buffer<ArrayBuffer> | null> {
  if (online()) return (await get(path(id, part), { access: 'private', useCache: false }))?.stream ?? null;
  return readFile(file(id, part)).catch(() => null) as Promise<Buffer<ArrayBuffer> | null>;
}
export async function exists(id: string, part: Part): Promise<boolean> {
  if (!online()) return !!(await stat(file(id, part)).catch(() => null));
  try { await head(path(id, part)); return true; } catch (e) { if (e instanceof BlobNotFoundError) return false; throw e; }
}
