import { describe, expect, it } from 'vitest';
import { legendes, places, toile, visages } from '@/lib/scene/disposition';
import { FORMATS, nombre, type FormatId } from '@/lib/scene/formats';
import { geste, poignee, semer, toucher } from '@/lib/scene/gestes';
import { annuler, debuter, pousser, retablir } from '@/lib/scene/historique';
import { Scene } from '@/lib/scene/schema';
import { garnir } from '@/lib/scene/creer';
import { ratioSticker } from '@/lib/scene/stickers';
import { reglage } from '@/lib/film/presets';

const scene = (format: FormatId, p: Partial<Scene> = {}): Scene => ({
  v: 1, format, canvas: '4:5', layout: FORMATS[format].bandes === 2 ? 'sideBySide' : 'tilted', film: reglage(), background: { kind: 'texture', id: 'velours' },
  strips: Array.from({ length: FORMATS[format].bandes }, (_, i) => ({ photoIds: Array.from({ length: FORMATS[format].parBande }, (_, j) => `p${i}${j}`), frame: 'trang' as const, caption: '', back: { message: '' } })), items: [], signature: true, seed: 1, ...p,
});
const formats: FormatId[] = ['pair4', 'strip4', 'strip3', 'sheet6'], toiles = ['alone', '4:5', '9:16', '1:1'] as const;

describe('scène', () => {
  it('survit à un aller-retour JSON', () => { const s = scene('pair4', { items: [{ id: 'a', kind: 'text', texte: 'Thương', police: 'dancing', couleur: '#26281D', contour: true, x: 0.5, y: 0.5, scale: 0.3, rotation: 0.1, flip: false, behindStrip: false }] }); expect(Scene.parse(JSON.parse(JSON.stringify(s)))).toEqual(s); });
  it('refuse une scène abîmée', () => { expect(Scene.safeParse({ ...scene('pair4'), layout: 'x' }).success).toBe(false); });
  it.each(formats)('%s : export sous 16 Mpx et bandes dans la toile', (f) => {
    for (const canvas of toiles) {
      const s = scene(f, { canvas }), [W, H] = toile(s); expect(W * H).toBeLessThanOrEqual(16_777_216); expect(nombre(f)).toBe(s.strips.flatMap((b) => b.photoIds).length);
      for (const p of places(s)) { const c = Math.abs(Math.cos(p.a)), n = Math.abs(Math.sin(p.a)), l = (p.w * c + p.h * n) / 2, h = (p.w * n + p.h * c) / 2; expect(p.x - l).toBeGreaterThanOrEqual(0); expect(p.x + l).toBeLessThanOrEqual(W); expect(p.y - h).toBeGreaterThanOrEqual(0); expect(p.y + h).toBeLessThanOrEqual(H); }
    }
  });
});
it('la composition par défaut ne cache ni la légende ni la signature', () => {
  for (const f of formats) for (let graine = 1; graine < 60; graine++) {
    const s = garnir(scene(f), graine), [W, H] = toile(s), z = [...legendes(s), { x: 0.36, y: 0.955, w: 0.28, h: 0.045 }];
    for (const p of s.items) if (p.kind === 'sticker' && p.ref !== 'day-den') { const h = p.scale * ratioSticker(p.ref) * (W / H); expect(z.some((q) => p.x + p.scale / 2 > q.x && p.x - p.scale / 2 < q.x + q.w && p.y + h / 2 > q.y && p.y - h / 2 < q.y + q.h)).toBe(false); }
  }
});
describe('gestes', () => {
  const it0 = { x: 0.5, y: 0.5, scale: 0.4, rotation: Math.PI / 2 };
  it('touche un élément tourné selon sa vraie forme', () => { expect(toucher([it0], [0.25], 500, 650, 1000, 1000)).toBe(0); expect(toucher([it0], [0.25], 650, 500, 1000, 1000)).toBe(-1); });
  it('un élément minuscule garde 44 px, le plus haut gagne', () => { const p = { x: 0.5, y: 0.5, scale: 0.01, rotation: 0 }; expect(toucher([p, p], [1, 1], 520, 500, 1000, 1000)).toBe(1); expect(toucher([p], [1], 525, 500, 1000, 1000)).toBe(-1); });
  it('pincer double la taille et tourne sans déplacer le milieu', () => { const r = geste({ item: { x: 0.5, y: 0.5, scale: 0.2, rotation: 0 }, pointeurs: [[450, 500], [550, 500]] }, [[500, 400], [500, 600]], 1000, 1000); expect(r.scale).toBeCloseTo(0.4); expect(r.rotation).toBeCloseTo(Math.PI / 2); expect(r.x).toBeCloseTo(0.5); expect(r.y).toBeCloseTo(0.5); });
  it('la poignée reste sous le doigt', () => { const r = poignee({ x: 0.5, y: 0.5, scale: 0.2, rotation: 0 }, [600, 600], [700, 700], 1000, 1000); expect(r.scale).toBeCloseTo(0.4); expect(r.rotation).toBeCloseTo(0); });
});
it('les stickers semés évitent les visages', () => {
  for (const f of formats) for (let graine = 1; graine < 40; graine++) {
    const s = scene(f), z = visages(s), [W, H] = toile(s), l = semer(['a', 'b', 'c', 'd'], { a: 1, b: 1, c: 1, d: 1 }, { graine, nombre: 8, tailles: [0.18, 0.13, 0.09], debord: 0.16, protegees: z, aspect: W / H });
    for (const p of l) { const h = p.scale * (W / H); expect(z.some((q) => p.x + p.scale / 2 > q.x && p.x - p.scale / 2 < q.x + q.w && p.y + h / 2 > q.y && p.y - h / 2 < q.y + q.h)).toBe(false); }
  }
});
it('historique : annuler, rétablir, puis une nouvelle action efface le futur', () => {
  let h = debuter(1); h = pousser(h, 2); h = pousser(h, 3); h = annuler(h); expect(h.present).toBe(2); expect(retablir(h).present).toBe(3); h = pousser(h, 9); expect(h.futur).toHaveLength(0); expect(annuler(annuler(annuler(h))).present).toBe(1);
});
