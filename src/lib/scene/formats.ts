export type FormatId = 'pair4' | 'strip4' | 'strip3' | 'sheet6';
export type Format = {
  w: number; h: number; photo: [number, number]; columns: number; perStrip: number; strips: number;
  margin: number; gapX: number; gapY: number; bottom: number;
};
// Twice 300 DPI: a 2 × 6 inch strip is 1200 × 3600
export const FORMATS: Record<FormatId, Format> = {
  pair4: { w: 1200, h: 3600, photo: [1056, 792], columns: 1, perStrip: 4, strips: 2, margin: 72, gapX: 0, gapY: 36, bottom: 252 },
  strip4: { w: 1200, h: 3600, photo: [1056, 792], columns: 1, perStrip: 4, strips: 1, margin: 72, gapX: 0, gapY: 36, bottom: 252 },
  strip3: { w: 1200, h: 3600, photo: [1056, 1056], columns: 1, perStrip: 3, strips: 1, margin: 72, gapX: 0, gapY: 54, bottom: 252 },
  sheet6: { w: 2400, h: 3600, photo: [1092, 1092], columns: 2, perStrip: 6, strips: 1, margin: 72, gapX: 72, gapY: 36, bottom: 180 },
};
export const count = (id: FormatId) => FORMATS[id].perStrip * FORMATS[id].strips;

/** The direction of the strip: tall, wide, or a two-by-two square. Chosen while decorating, after printing. */
export type Direction = 'tall' | 'wide' | 'square';
export type ShapeId = FormatId | `${FormatId}-${'wide' | 'square'}`;
export const directionOf = (id: ShapeId): Direction => (id.endsWith('-wide') ? 'wide' : id.endsWith('-square') ? 'square' : 'tall');
export const formatOf = (id: ShapeId) => id.split('-')[0] as FormatId;
export const turn = (id: ShapeId, direction: Direction): ShapeId => (direction === 'tall' ? formatOf(id) : `${formatOf(id)}-${direction}`);
export const possibleDirections = (id: ShapeId): Direction[] => (FORMATS[formatOf(id)].perStrip === 4 ? ['tall', 'wide', 'square'] : ['tall', 'wide']);
/** Same photos, same margins, another number of columns. */
function unfold(id: FormatId, columns: number): Format {
  const f = FORMATS[id], [w, h] = f.photo, e = Math.max(f.gapX, f.gapY), rows = Math.ceil(f.perStrip / columns);
  return { ...f, columns, gapX: e, gapY: e, w: 2 * f.margin + columns * w + (columns - 1) * e, h: f.margin + rows * h + (rows - 1) * e + f.bottom };
}
const COLUMNS = { pair4: 4, strip4: 4, strip3: 3, sheet6: 3 };
export const SHAPES = Object.fromEntries((Object.keys(FORMATS) as FormatId[]).flatMap((id) => [[id, FORMATS[id]], [`${id}-wide`, unfold(id, COLUMNS[id])], [`${id}-square`, unfold(id, 2)]])) as Record<ShapeId, Format>;
export const SHAPE_IDS = Object.keys(SHAPES) as [ShapeId, ...ShapeId[]];

export function spots(id: ShapeId) {
  const f = SHAPES[id], [w, h] = f.photo;
  return Array.from({ length: f.perStrip }, (_, i) => ({ x: f.margin + (i % f.columns) * (w + f.gapX), y: f.margin + Math.floor(i / f.columns) * (h + f.gapY), w, h }));
}
/** Format closest to the number of imported photos. */
export const formatFor = (n: number): FormatId => (n >= 8 ? 'pair4' : n >= 6 ? 'sheet6' : n === 3 ? 'strip3' : 'strip4');
