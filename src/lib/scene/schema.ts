import { z } from 'zod';
import { FILM_IDS, type FilmId } from '@/lib/film/presets';
import { ZOOM_MAX } from '@/lib/crop';
import { ORDER } from '@/lib/paintings';
import { FRAME_IDS, type FrameId } from './frames';
import { SHAPE_IDS } from './formats';
import { TEXTURE_BACKGROUNDS } from './textures';
import { PATTERN_IDS, type PatternId } from './patterns';

const rel = z.number().min(-0.6).max(1.6), unit = z.number().min(0).max(2);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);

const base = { id: z.string(), x: rel, y: rel, scale: z.number().min(0.03).max(1.6), rotation: z.number(), flip: z.boolean(), behindStrip: z.boolean() };
export const Item = z.discriminatedUnion('kind', [
  z.object({ ...base, kind: z.literal('sticker'), ref: z.string(), color: color.optional() }),
  // older compositions still carry a `police` (font): zod discards it on reading
  z.object({ ...base, kind: z.literal('text'), text: z.string().max(140), color, outline: z.boolean() }),
]);
export type Item = z.infer<typeof Item>;

// a sticker without a colour takes the one that stands out on the background; a strip without a pose follows the layout
const Pose = z.object({ x: rel, y: rel, scale: z.number().min(0.03).max(1.6), rotation: z.number() });
/** A whole composition, serialisable. Positions from 0 to 1, never pixels. `scale`: width as a share of the canvas. */
export const Scene = z.object({
  v: z.literal(1),
  format: z.enum(SHAPE_IDS),
  canvas: z.enum(['alone', '4:5', '9:16', '1:1']),
  layout: z.enum(['straight', 'tilted', 'sideBySide', 'crossed', 'fan']),
  film: z.object({ id: z.enum(FILM_IDS as [FilmId, ...FilmId[]]), strength: z.number().min(0).max(1), grain: unit, exposure: z.number().min(-1).max(1), leak: unit, dust: unit }),
  background: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('painting'), id: z.enum(ORDER) }),
    z.object({ kind: z.literal('texture'), id: z.enum(TEXTURE_BACKGROUNDS) }),
    z.object({ kind: z.literal('pattern'), id: z.enum(PATTERN_IDS as [PatternId, ...PatternId[]]) }),
    z.object({ kind: z.literal('color'), id: color }),
    z.object({ kind: z.literal('image'), id: z.string(), crop: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), zoom: z.number().min(1).max(ZOOM_MAX) }).optional() }),            // imported: the image stays in the tab
  ]),
  strips: z.array(z.object({ photoIds: z.array(z.string()), frame: z.enum(FRAME_IDS as unknown as [FrameId, ...FrameId[]]), caption: z.string().max(60), back: z.object({ message: z.string().max(280) }), pose: Pose.optional() })).min(1).max(2),
  front: z.number().int().min(0).max(1).optional(),            // the last strip moved goes in front of the other
  items: z.array(Item).max(80),
  signature: z.boolean(),
  seed: z.number().int(),
});
export type Scene = z.infer<typeof Scene>;
export type Strip = Scene['strips'][number];
export type Background = Scene['background'];
