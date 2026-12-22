import { z } from 'zod';

export const MOT_MAX = 1500, CONTACT_MAX = 120;
export const HUMEURS = ['love', 'ok', 'bad'] as const;
export type Humeur = (typeof HUMEURS)[number];
const SANS_CONTROLE = /^[^\p{Cc}\u202A-\u202E\u2066-\u2069]*$/u;

/** Ce que le formulaire envoie, et rien d'autre : ni photo, ni prénom du lien cadeau, ni mesure de l'appareil. */
export const Avis = z.strictObject({
  mot: z.string().max(MOT_MAX),
  humeur: z.enum(HUMEURS).nullable(),
  contact: z.string().max(CONTACT_MAX).regex(SANS_CONTROLE),
  langue: z.enum(['vi', 'fr', 'en']),
  site: z.string().max(200),                 // champ caché : seul un robot le remplit
}).refine((a) => a.mot.trim() !== '' || a.humeur !== null);
export type Avis = z.infer<typeof Avis>;

const LIBELLE: Record<Humeur, string> = { love: 'adore', ok: 'pas mal', bad: 'à revoir' };
/** Le courriel, en texte brut : rien de ce qu'écrit un visiteur n'est interprété. */
export function lettre(a: Avis) {
  const contact = a.contact.trim(), courriel = z.email().safeParse(contact);
  return {
    subject: `Photobooth, un avis${a.humeur ? ` : ${LIBELLE[a.humeur]}` : ''}`,
    text: [a.mot.trim() || '(pas de message)', '', `Avis : ${a.humeur ? LIBELLE[a.humeur] : 'non précisé'}`, `Contact : ${contact || 'non laissé'}`, `Langue : ${a.langue}`].join('\n'),
    ...(courriel.success ? { reply_to: courriel.data } : {}),
  };
}

/** Freine les rafales : `max` envois par `duree` et par adresse. En mémoire, donc par instance : un ralentisseur, pas un mur. */
export function limiteur(max: number, duree: number) {
  const vus = new Map<string, number[]>();
  return (qui: string, maintenant = Date.now()) => {
    const l = (vus.get(qui) ?? []).filter((t) => maintenant - t < duree); if (l.length >= max) { vus.set(qui, l); return false; }
    l.push(maintenant); vus.delete(qui); vus.set(qui, l); if (vus.size > 500) vus.delete(vus.keys().next().value!); return true;
  };
}
