import { create } from 'zustand';
import { enBlob } from '@/lib/encoder';
import type { FilmId } from '@/lib/film/presets';
import { MODE_DEPART, nouvellePhoto, useStudio } from '@/lib/studio';
import { idValable, lireLien, nouveauLien, type Lien } from './lien';
import { assembler, enFace, extraire, MOITIE } from './moities';
import { chiffrer, deballer, dechiffrer, emballer, POIDS_MAX, POSES, type Cote, type Paquet, type Part } from './paquet';

/**
 * Deux personnes loin l'une de l'autre : chacune prend sa moitié des photos.
 * `premier` commence et reçoit un lien, `second` l'ouvre et complète, `fini` regarde les photos réunies.
 */
export type Duo = { role: 'premier' | 'second' | 'fini'; cote: Cote; autres: HTMLCanvasElement[]; lien: Lien | null };
/** `envoi` : où en est le retour des photos complètes vers la première personne. */
export const useDuo = create<{ duo: Duo | null; envoi: 'encours' | 'fait' | 'echec' | null }>(() => ({ duo: null, envoi: null }));

export const commencer = (cote: Cote) => { useStudio.setState({ format: 'pair4', mode: MODE_DEPART, piste: null, photos: [], cibles: null, auto: false, sauvee: false }); useDuo.setState({ duo: { role: 'premier', cote, autres: [], lien: null }, envoi: null }); };
export const quitter = () => useDuo.setState({ duo: null, envoi: null });
/** L'autre moitié de la pose `k`. Une photo déjà prise porte la sienne : elle a pu changer de place sur la planche. */
export function moitieEnFace(k: number): HTMLCanvasElement | null {
  const { duo } = useDuo.getState(), deja = useStudio.getState().photos[k]; if (duo?.role !== 'second') return null; return deja ? extraire(deja.image, enFace(duo.cote)) : (duo.autres[k] ?? null);
}
export const completer = (moi: HTMLCanvasElement, k: number) => { const { duo } = useDuo.getState(); return duo ? assembler(moi, moitieEnFace(k), duo.cote) : moi; };

// ---------- le lien qu'on attend, gardé sur l'appareil de la première personne ----------
const CLE = 'photobooth-duo';
export function lienAttendu(): Lien | null { try { const l = lireLien(localStorage.getItem(CLE) ?? ''); return l && idValable(l.id) ? l : null; } catch { return null; } }
export const attendre = (l: Lien | null) => { try { if (l) localStorage.setItem(CLE, `#d=${l.id}.${l.cle}`); else localStorage.removeItem(CLE); } catch { /* navigation privée : le lien reste dans la conversation */ } };

// ---------- le réseau ----------
const adresse = (l: Lien, part: Part) => `/api/duo/${l.id}/${part}`;
async function envoyer(l: Lien, part: Part, images: HTMLCanvasElement[], film: FilmId, cote: Cote) {
  let corps: Uint8Array<ArrayBuffer> | null = null;
  for (const q of [0.88, 0.75, 0.6]) {
    const photos: Uint8Array<ArrayBuffer>[] = []; for (const c of images) photos.push(new Uint8Array(await (await enBlob(c, 'image/jpeg', q)).arrayBuffer()));
    corps = await chiffrer(emballer({ film, cote, photos }), l, part); if (corps.length <= POIDS_MAX) break;
  }
  const r = await fetch(adresse(l, part), { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: corps }); if (!r.ok) throw new Error(String(r.status));
}
/** Envoie les moitiés de la première personne, et rend le lien à partager. */
export async function envoyerMoities(): Promise<Lien> {
  const { duo } = useDuo.getState(), { photos, film } = useStudio.getState(); if (duo?.role !== 'premier') throw new Error('duo'); if (duo.lien) return duo.lien;
  const lien = nouveauLien(); await envoyer(lien, 'a', photos.map((p) => extraire(p!.image, duo.cote)), film, duo.cote);
  attendre(lien); useDuo.setState({ duo: { ...duo, lien } }); useStudio.setState({ sauvee: true }); return lien;
}
/** Renvoie les photos réunies : le même lien les montre alors à tous les deux. */
export async function renvoyer() {
  const { duo, envoi } = useDuo.getState(), { photos, film } = useStudio.getState(); if (duo?.role !== 'second' || !duo.lien || envoi === 'encours') return; useDuo.setState({ envoi: 'encours' });
  try { await envoyer(duo.lien, 'b', photos.map((p) => p!.image), film, duo.cote); useDuo.setState({ envoi: 'fait' }); } catch { useDuo.setState({ envoi: 'echec' }); }
}
async function lire(l: Lien, part: Part): Promise<Paquet | null> {
  const r = await fetch(adresse(l, part), { cache: 'no-store' }); if (r.status === 404 || r.status === 410) return null; if (!r.ok) throw new Error(String(r.status));
  const clair = await dechiffrer(new Uint8Array(await r.arrayBuffer()), l, part); return clair && deballer(clair);
}
/** Les photos sont réunies ? Ne lit que l'existence du paquet. */
export const estComplet = async (l: Lien) => (await fetch(adresse(l, 'b'), { method: 'HEAD', cache: 'no-store' })).ok;

async function decoder(p: Paquet, w: number, h: number) {
  return Promise.all(p.photos.map(async (o) => { const b = await createImageBitmap(new Blob([o], { type: 'image/jpeg' })), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(b, 0, 0, w, h); b.close(); return c; }));
}
/** Ce que contient un lien : les moitiés à compléter, les photos réunies, ou rien s'il a expiré. */
export async function ouvrirLien(l: Lien): Promise<{ etat: 'invite' | 'complet'; paquet: Paquet; images: HTMLCanvasElement[] } | null> {
  if (!idValable(l.id)) return null; const [w, h] = MOITIE, b = (await estComplet(l)) ? await lire(l, 'b') : null; if (b) return { etat: 'complet', paquet: b, images: await decoder(b, 2 * w, h) };
  const a = await lire(l, 'a'); return a && { etat: 'invite', paquet: a, images: await decoder(a, w, h) };
}
export function repondre(l: Lien, p: Paquet, autres: HTMLCanvasElement[]) {
  useStudio.setState({ format: 'pair4', mode: MODE_DEPART, piste: null, film: p.film, photos: [], cibles: null, auto: false, sauvee: false }); useDuo.setState({ duo: { role: 'second', cote: enFace(p.cote), autres, lien: l }, envoi: null });
}
export function montrer(l: Lien, p: Paquet, images: HTMLCanvasElement[]) {
  attendre(null); useStudio.setState({ format: 'pair4', film: p.film, photos: images.slice(0, POSES).map(nouvellePhoto), cibles: null, auto: false, sauvee: false }); useDuo.setState({ duo: { role: 'fini', cote: p.cote, autres: [], lien: l }, envoi: null });
}
