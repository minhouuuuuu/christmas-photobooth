import type { Photo } from '@/lib/film/film';
import { graineDe, reglage, type FilmId } from '@/lib/film/presets';
import { places, toile, visages, legendes } from './disposition';
import { FORMATS, type FormatId } from './formats';
import { semer } from './gestes';
import type { Item, Scene } from './schema';
import type { SilhouetteId } from './silhouettes';
import { ratioSticker, STICKER_IDS } from './stickers';

let n = 0;
export const nouvelId = () => `i${Date.now().toString(36)}${(n++).toString(36)}`;
/** Quatre assortiments. « Xếp lại » passe de l'un à l'autre. */
export const ASSORTIMENTS: SilhouetteId[][] = [
  ['no', 'cay-thong', 'bong-tuyet', 'nhua-ruoi', 'lap-lanh', 'keo-gay', 'qua'],
  ['thuoc-duoc', 'cuc-hoa-mi', 'canh-la', 'hoa-dao', 'bo-cuc', 'chum-lap-lanh'],
  ['no-dai', 'tim', 'tim-ren', 'cherry', 'khan-ren', 'lap-lanh', 'no-manh'],
  ['tho', 'gau', 'meo', 'hoa-cuoi', 'tra-sua', 'tim-nho', 'sao-tron'],
];

const T = ASSORTIMENTS.length, garniture = new WeakSet<Item>();
/** La graine suivante : autre disposition, assortiment suivant. */
export const graineSuivante = (seed: number) => ((seed * 31 + 7919) % 25000) * T + ((seed + 1) % T);
/** Autre format, autre sens, autre disposition : les bandes reprennent leur place. Tant qu'aucun sticker n'a été touché, la garniture est refaite ; sinon on garde le travail de la personne. */
export function mettreEnPage(s: Scene, p: Partial<Pick<Scene, 'canvas' | 'format' | 'layout'>>): Scene {
  const x = { ...s, ...p, devant: undefined, strips: s.strips.map((b) => ({ ...b, pose: undefined })) };
  return s.items.every((i) => i.kind === 'text' || garniture.has(i)) ? garnir(x, s.seed) : x;
}

/** « Giáng sinh bên sông » : velours, guirlande et silhouettes. La graine donne la disposition et l'assortiment. */
export function garnir(s: Scene, seed: number): Scene {
  const motifs = ASSORTIMENTS[seed % T];
  const [W, H] = toile(s), aspect = W / H, sticker = (ref: string, x: number, y: number, scale: number, rotation = 0, behindStrip = false): Item => ({ id: nouvelId(), kind: 'sticker', ref, x, y, scale, rotation, flip: false, behindStrip });
  const fixes = s.canvas === 'alone' ? [] : [sticker('day-den', 0.5, 0.036 + 0.026 * aspect, 1.04)];
  const zones = [...visages(s), ...legendes(s), { x: 0.36, y: 0.955, w: 0.28, h: 0.045 }], semes = semer(motifs, Object.fromEntries(STICKER_IDS.map((id) => [id, ratioSticker(id)])), { graine: seed, nombre: 8, tailles: [0.18, 0.13, 0.09], debord: 0.16, protegees: zones, aspect, occupes: [{ x: 0.5, y: 0, scale: 0.1, rotation: 0 }] });
  // les plus grands passent derrière la bande : c'est ce qui donne la profondeur
  const bandes = places(s), derriere = (x: number, scale: number) => scale > 0.15 && bandes.some((p) => Math.abs(x * W - p.x) < p.w / 2 + scale * W * 0.4);
  const poses = [...fixes, ...semes.map((p) => ({ ...sticker(p.id, p.x, p.y, p.scale, p.rotation, derriere(p.x, p.scale)), flip: p.flip }))]; for (const i of poses) garniture.add(i);
  return { ...s, seed, items: [...s.items.filter((i) => i.kind === 'text'), ...poses] };
}
export function creerScene(photos: Photo[], format: FormatId, film: FilmId, legende: string, message = ''): Scene {
  const f = FORMATS[format], seed = (graineDe(photos[0]?.id ?? 'x') % 25000) * T;
  return garnir({
    v: 1, format, canvas: '4:5', layout: f.bandes === 2 ? 'sideBySide' : 'tilted', film: reglage(film), background: { kind: 'texture', id: 'velours' },
    strips: Array.from({ length: f.bandes }, (_, i) => ({ photoIds: photos.slice(i * f.parBande, (i + 1) * f.parBande).map((p) => p.id), frame: 'vong-la-thong' as const, caption: legende, back: { message: i ? '' : message } })),
    items: [], signature: true, seed,
  }, seed);
}
