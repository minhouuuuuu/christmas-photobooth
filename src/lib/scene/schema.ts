import { z } from 'zod';
import { FILM_IDS, type FilmId } from '@/lib/film/presets';
import { ZOOM_MAX } from '@/lib/cadrage';
import { ORDRE } from '@/lib/paintings';
import { CADRE_IDS, type CadreId } from './cadres';
import { FORME_IDS } from './formats';
import { FONDS_MATIERE } from './matieres';
import { MOTIF_IDS, type MotifId } from './motifs';

const rel = z.number().min(-0.6).max(1.6), unite = z.number().min(0).max(2);
export const POLICES_TEXTE = ['pinyon', 'windsong', 'dancing', 'patrick', 'yeseva', 'standard', 'xanh'] as const;
export type PoliceTexte = (typeof POLICES_TEXTE)[number];
const couleur = z.string().regex(/^#[0-9a-f]{6}$/i);

const base = { id: z.string(), x: rel, y: rel, scale: z.number().min(0.03).max(1.6), rotation: z.number(), flip: z.boolean(), behindStrip: z.boolean() };
export const Item = z.discriminatedUnion('kind', [
  z.object({ ...base, kind: z.literal('sticker'), ref: z.string(), couleur: couleur.optional() }),
  z.object({ ...base, kind: z.literal('text'), texte: z.string().max(140), police: z.enum(POLICES_TEXTE), couleur, contour: z.boolean() }),
]);
export type Item = z.infer<typeof Item>;

// un sticker sans couleur prend celle qui ressort sur le fond ; une bande sans pose suit la disposition
const Pose = z.object({ x: rel, y: rel, scale: z.number().min(0.03).max(1.6), rotation: z.number() });
/** Une composition entière, sérialisable. Positions de 0 à 1, jamais de pixels. `scale` : largeur en part de la toile. */
export const Scene = z.object({
  v: z.literal(1),
  format: z.enum(FORME_IDS),
  canvas: z.enum(['alone', '4:5', '9:16', '1:1']),
  layout: z.enum(['straight', 'tilted', 'sideBySide', 'crossed', 'fan']),
  film: z.object({ id: z.enum(FILM_IDS as [FilmId, ...FilmId[]]), strength: z.number().min(0).max(1), grain: unite, exposure: z.number().min(-1).max(1), leak: unite, dust: unite }),
  background: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('painting'), id: z.enum(ORDRE) }),
    z.object({ kind: z.literal('texture'), id: z.enum(FONDS_MATIERE) }),
    z.object({ kind: z.literal('pattern'), id: z.enum(MOTIF_IDS as [MotifId, ...MotifId[]]) }),
    z.object({ kind: z.literal('color'), id: couleur }),
    z.object({ kind: z.literal('image'), id: z.string(), cadrage: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), zoom: z.number().min(1).max(ZOOM_MAX) }).optional() }),            // importée : l'image reste dans l'onglet
  ]),
  strips: z.array(z.object({ photoIds: z.array(z.string()), frame: z.enum(CADRE_IDS as unknown as [CadreId, ...CadreId[]]), caption: z.string().max(60), back: z.object({ message: z.string().max(280) }), pose: Pose.optional() })).min(1).max(2),
  devant: z.number().int().min(0).max(1).optional(),            // la bande déplacée en dernier passe devant l'autre
  items: z.array(Item).max(80),
  signature: z.boolean(),
  seed: z.number().int(),
});
export type Scene = z.infer<typeof Scene>;
export type Bande = Scene['strips'][number];
export type Fond = Scene['background'];
