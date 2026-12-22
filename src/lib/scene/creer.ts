import type { Photo } from '@/lib/film/film';
import { graineDe, reglage, type FilmId } from '@/lib/film/presets';
import { places, toile, visages, legendes } from './disposition';
import { FORMATS, type FormatId } from './formats';
import { semer } from './gestes';
import type { Item, Scene } from './schema';
import { ratioSticker, STICKER_IDS } from './stickers';

let n = 0;
export const nouvelId = () => `i${Date.now().toString(36)}${(n++).toString(36)}`;
const FLEURS = ['dahlia-rouge', 'dahlia-grenat', 'dahlia-orange', 'dahlia-jaune', 'bouquet', 'rameau'];

/** « Giáng sinh bên sông » : velours, guirlande, couronne et dahlias. La graine change la disposition. */
export function garnir(s: Scene, seed: number): Scene {
  const [W, H] = toile(s), aspect = W / H, sticker = (ref: string, x: number, y: number, scale: number, rotation = 0, behindStrip = false): Item => ({ id: nouvelId(), kind: 'sticker', ref, x, y, scale, rotation, flip: false, behindStrip });
  const fixes = s.canvas === 'alone' ? [] : [sticker('day-den', 0.5, 0.036 + 0.026 * aspect, 1.04)];
  const zones = [...visages(s), ...legendes(s), { x: 0.36, y: 0.955, w: 0.28, h: 0.045 }], semes = semer(FLEURS, Object.fromEntries(STICKER_IDS.map((id) => [id, ratioSticker(id)])), { graine: seed, nombre: 8, tailles: [0.18, 0.13, 0.09], debord: 0.16, protegees: zones, aspect, occupes: [{ x: 0.5, y: 0, scale: 0.1, rotation: 0 }] });
  // les plus grands passent derrière la bande : c'est ce qui donne la profondeur
  const bandes = places(s), derriere = (x: number, scale: number) => scale > 0.15 && bandes.some((p) => Math.abs(x * W - p.x) < p.w / 2 + scale * W * 0.4);
  return { ...s, seed, items: [...s.items.filter((i) => i.kind === 'text'), ...fixes, ...semes.map((p) => ({ ...sticker(p.id, p.x, p.y, p.scale, p.rotation, derriere(p.x, p.scale)), flip: p.flip }))] };
}
export function creerScene(photos: Photo[], format: FormatId, film: FilmId, legende: string, message = ''): Scene {
  const f = FORMATS[format], seed = graineDe(photos[0]?.id ?? 'x') % 100000;
  return garnir({
    v: 1, format, canvas: '4:5', layout: f.bandes === 2 ? 'sideBySide' : 'tilted', film: reglage(film), background: { kind: 'texture', id: 'velours' },
    strips: Array.from({ length: f.bandes }, (_, i) => ({ photoIds: photos.slice(i * f.parBande, (i + 1) * f.parBande).map((p) => p.id), frame: 'vong-la-thong' as const, caption: legende, back: { message: i ? '' : message } })),
    items: [], signature: true, seed,
  }, seed);
}
