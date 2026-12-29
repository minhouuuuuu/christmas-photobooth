import carte from './carte.json';
import { calendrier, estimerTempo, RYTHME, type Carte } from './tempo';

export type Piste = { id: 'principal' | 'perso'; tampon: AudioBuffer | null; decalage: number; carte: Carte; droitsConfirmes: boolean };

/** Le morceau nommé dans carte.json. À `false`, le site en ligne joue un battement à sa place : passer à `true` quand Minh confirme ses droits sur ce morceau. */
export const DROITS_CONFIRMES: boolean = false;
const enLigne = process.env.NEXT_PUBLIC_VERCEL_ENV === 'production';

async function lire(ctx: BaseAudioContext, url: string) {
  const r = await fetch(url);
  if (!r.ok || !/audio|octet/.test(r.headers.get('content-type') ?? '')) throw new Error(url);
  return ctx.decodeAudioData(await r.arrayBuffer());
}
let principale: Promise<Piste> | null = null;

/** L'extrait, sinon le fichier entier, sinon le métronome seul : la séance a toujours un rythme. */
export function pistePrincipale(ctx: BaseAudioContext): Promise<Piste> {
  const base = { id: 'principal' as const, droitsConfirmes: DROITS_CONFIRMES, carte };
  if (enLigne && !DROITS_CONFIRMES) return Promise.resolve({ ...base, tampon: null, decalage: 0 });
  principale ??= lire(ctx, '/audio/extrait.m4a').then((tampon) => ({ ...base, tampon, decalage: 0 }))
    .catch(() => lire(ctx, `/audio/${carte.source}`).then((tampon) => ({ ...base, tampon, decalage: carte.debut })))
    .catch(() => { principale = null; return { ...base, tampon: null, decalage: 0 }; });
  return principale;
}

/** Le fichier de l'utilisateur, lu sur place : il n'est envoyé nulle part. */
export async function pistePerso(ctx: BaseAudioContext, fichier: File): Promise<Piste> {
  const tampon = await ctx.decodeAudioData(await fichier.arrayBuffer()), sr = tampon.sampleRate;
  const debut = tampon.duration > 75 ? tampon.duration * 0.3 : 0, a = Math.floor(debut * sr), b = Math.min(tampon.length, a + Math.floor(40 * sr));
  const canaux = Array.from({ length: tampon.numberOfChannels }, (_, i) => tampon.getChannelData(i)), mono = new Float32Array(b - a);
  for (const c of canaux) for (let i = a; i < b; i++) mono[i - a] += c[i] / canaux.length;
  const { bpm, premierTemps } = estimerTempo(mono, sr);
  const c: Carte = { bpm, tempsParMesure: 4, premierTemps: debut + premierTemps, debut };
  if (tampon.duration - debut < calendrier(c, RYTHME).fin) throw new Error('trop court');
  return { id: 'perso', tampon, decalage: debut, carte: c, droitsConfirmes: false };
}
