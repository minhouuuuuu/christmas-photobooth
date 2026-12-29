import { describe, expect, it } from 'vitest';
import { SEASON } from '@/config';
import { setting } from '@/lib/film/presets';
import { changeStyle, createScene, DEFAULTS, layOut, adorn, nextSeed, ASSORTMENTS } from '@/lib/scene/create';
import { ORNAMENTS, SHOWN_ORNAMENTS } from '@/lib/scene/frames';
import { SHAPE_IDS, FORMATS, formatOf, directionOf, possibleDirections } from '@/lib/scene/formats';
import { PATTERN_IDS, PATTERNS } from '@/lib/scene/patterns';
import { Scene, type Background } from '@/lib/scene/schema';
import { GROUPS, SHOWN_GROUPS, SILHOUETTE_IDS, SILHOUETTES, SHOWN_STICKERS } from '@/lib/scene/silhouettes';
import { lightness, autoColor } from '@/lib/scene/stickers';

const base: Scene = {
  v: 1, format: 'pair4', canvas: '4:5', layout: 'sideBySide', film: setting(), background: { kind: 'texture', id: 'velvet' },
  strips: [0, 1].map((i) => ({ photoIds: [0, 1, 2, 3].map((j) => `p${i}${j}`), frame: 'trang' as const, caption: '', back: { message: '' } })), items: [], signature: true, seed: 0,
};
const refs = (s: Scene) => s.items.flatMap((i) => (i.kind === 'sticker' ? [i.ref] : []));

it('every silhouette has three names, a known group, and no duplicate name', () => {
  for (const l of [0, 1, 2]) { const names = SILHOUETTE_IDS.map((id) => SILHOUETTES[id].name[l].trim()); expect(names.every(Boolean)).toBe(true); expect(new Set(names).size).toBe(names.length); }
  for (const g of GROUPS) expect(SILHOUETTE_IDS.filter((id) => SILHOUETTES[id].group === g).length).toBeGreaterThan(2);
  expect(SILHOUETTE_IDS.every((id) => GROUPS.includes(SILHOUETTES[id].group))).toBe(true);
});
it('the automatic colour stands out on the background', () => {
  for (const id of ['#F6F2E6', '#D9DCC8', '#E9DCC3', '#E5C9B4', '#E9AFB4', '#C4552F', '#9A2F22', '#D8B25A', '#B9C7CC', '#3A5C9B', '#1E2B4A', '#3F4A34', '#26281D']) { const f = { kind: 'color', id } as Background; expect(Math.abs(lightness(autoColor(f)) - lightness(id))).toBeGreaterThan(0.3); }
  for (const id of PATTERN_IDS) expect(Math.abs(lightness(PATTERNS[id].ink) - lightness(PATTERNS[id].background))).toBeGreaterThan(id === 'gach-bong' ? 0.1 : 0.3);
});
it.runIf(SEASON === 'tet')('the season’s catalogue stays short, without duplicates, on three shelves', () => {
  const ids = Object.values(SHOWN_STICKERS).flat(); expect(new Set(ids).size).toBe(ids.length); expect(SHOWN_GROUPS).toHaveLength(3); expect(ids.length + SHOWN_ORNAMENTS.length).toBeLessThanOrEqual(24); expect(ids.length).toBeGreaterThan(12);
  for (const a of ASSORTMENTS.tet) for (const id of a.patterns) expect(ids).toContain(id);      // what is placed at the start is found again in the panel
});
describe('the adornments', () => {
  it('Tết places little: one ornament, two silhouettes at most, never a crumb', () => {
    for (const format of SHAPE_IDS.filter((f) => possibleDirections(f).includes(directionOf(f)))) for (const canvas of ['4:5', '9:16', '1:1'] as const) for (const layout of FORMATS[formatOf(format)].strips === 2 ? (['sideBySide', 'crossed', 'fan'] as const) : (['tilted', 'straight'] as const)) for (let g = 0; g < 8; g++) {
      const strips = base.strips.slice(0, FORMATS[formatOf(format)].strips), l = refs(adorn({ ...base, format, canvas, layout, strips }, g, 'tet')), o = l.filter((r) => r in ORNAMENTS); expect(o.length, `${format} ${canvas} ${layout} ${g}`).toBe(1); expect(l.length - o.length).toBeLessThanOrEqual(2);
      expect(new Set(l).size).toBe(l.length);
    }
    expect(refs(adorn({ ...base, canvas: 'alone' }, 1, 'tet'))).toEqual([]);
  });
  it('the first composition wears the season’s frame and background', () => { const s = createScene([], 'strip4', setting().id, ''); expect(Scene.shape.background.safeParse(s.background).success).toBe(true); expect(s.strips[0].frame).toBe(DEFAULTS[SEASON].frame); expect(s.background).toEqual(DEFAULTS[SEASON].background); });
  it('“Đổi kiểu” goes through the four assortments, without repeating a layout', () => {
    let g = 0; const themes = new Set<number>(), seeds = new Set<number>(); for (let i = 0; i < 40; i++) { themes.add(g % 4); seeds.add(g); g = nextSeed(g); }
    expect(themes.size).toBe(4); expect(seeds.size).toBe(40);
    for (let i = 0; i < 4; i++) {
      const tet = ASSORTMENTS.tet[i], christmas: string[] = ASSORTMENTS.christmas[i].patterns;
      expect(refs(adorn(base, i, 'tet')).every((r) => r === tet.ornament || r === 'day-long-den' || (tet.patterns as string[]).includes(r))).toBe(true);
      expect(refs(adorn(base, i, 'christmas')).every((r) => r === 'day-den' || christmas.includes(r))).toBe(true);
    }
  });
  it('changing format redoes pristine adornments, never work already begun', () => {
    const s = adorn(base, 8), other = layOut(s, { canvas: '9:16' }); expect(other.canvas).toBe('9:16'); expect(other.items).not.toEqual(s.items);
    const touched = { ...s, items: s.items.map((i, k) => (k === 0 ? { ...i, x: 0.4 } : i)) }; expect(layOut(touched, { canvas: '9:16' }).items).toBe(touched.items);
  });
  it('a removed sticker does not come back, a single strip gets its adornments again', () => {
    const s = adorn(base, 9, 'christmas'), fewer = { ...s, items: s.items.slice(1) }; expect(layOut(fewer, { canvas: '9:16' }).items).toBe(fewer.items); expect(layOut({ ...s, items: [] }, { canvas: '9:16' }).items).toEqual([]);
    const t = adorn(base, 8, 'tet'), empty = { ...t, items: t.items.filter((i) => i.kind === 'text') }; expect(layOut(empty, { canvas: '1:1' }).items).toEqual([]);
  });
  it.runIf(SEASON === 'tet')('at the start, four taps on “Đổi kiểu” give four different images, then the fifth goes back to the first', () => {
    let s = createScene([], 'pair4', setting().id, ''); const views: string[] = [], lookOf = () => `${s.background.id} ${s.strips.map((b) => b.frame)}`; for (let i = 0; i < 4; i++) { views.push(lookOf()); s = changeStyle(s); } expect(new Set(views).size).toBe(4); expect(lookOf()).toBe(views[0]); expect(views.join()).toContain('dong-ho');
  });
  it('“Đổi kiểu” keeps the background and the frame chosen by hand', () => { const s = changeStyle({ ...createScene([], 'pair4', setting().id, ''), background: { kind: 'color', id: '#F6F2E6' } as Background }); expect(s.background.id).toBe('#F6F2E6'); const c = createScene([], 'pair4', setting().id, ''); c.strips[1].frame = 'trang'; expect(changeStyle(c).strips[1].frame).toBe('trang'); });
  it('keeps the texts', () => { const text = { id: 't', kind: 'text' as const, text: 'Thương', color: '#26281D', outline: true, x: 0.5, y: 0.5, scale: 0.3, rotation: 0, flip: false, behindStrip: false }; expect(adorn({ ...base, items: [text] }, 5).items).toContain(text); });
});
it('the scene accepts a coloured sticker and an own background, not a made-up colour', () => {
  const st = { id: 'a', kind: 'sticker', ref: 'no', color: '#3A5C9B', x: 0.5, y: 0.5, scale: 0.1, rotation: 0, flip: false, behindStrip: false };
  expect(Scene.safeParse({ ...base, items: [st], background: { kind: 'image', id: 'u1' } }).success).toBe(true);
  expect(Scene.safeParse({ ...base, items: [{ ...st, color: 'url(x)' }] }).success).toBe(false);
});
