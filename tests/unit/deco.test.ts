import { describe, expect, it } from 'vitest';
import { empilement, legendes, places, toile, visages } from '@/lib/scene/disposition';
import { emplacements, formatDe, FORMATS, FORME_IDS, FORMES, nombre, sensDe, sensPossibles, tourner, type FormatId, type FormeId } from '@/lib/scene/formats';
import { boite, dansBoite, geste, placerPoignee, poignee, semer, toucher } from '@/lib/scene/gestes';
import { annuler, debuter, pousser, retablir } from '@/lib/scene/historique';
import { Scene } from '@/lib/scene/schema';
import { garnir, mettreEnPage } from '@/lib/scene/creer';
import { changerPose, defaire, ouvrirScene, quartDeTour, replacer, scene as presente } from '@/lib/deco';
import { estSilhouette } from '@/lib/scene/silhouettes';
import { ratioSticker } from '@/lib/scene/stickers';
import { reglage } from '@/lib/film/presets';

const scene = (forme: FormeId, p: Partial<Scene> = {}): Scene => { const format = formatDe(forme); return ({
  v: 1, format: forme, canvas: '4:5', layout: FORMATS[format].bandes === 2 ? 'sideBySide' : 'tilted', film: reglage(), background: { kind: 'texture', id: 'velours' },
  strips: Array.from({ length: FORMATS[format].bandes }, (_, i) => ({ photoIds: Array.from({ length: FORMATS[format].parBande }, (_, j) => `p${i}${j}`), frame: 'trang' as const, caption: '', back: { message: '' } })), items: [], signature: true, seed: 1, ...p,
}); };
const formats: FormatId[] = ['pair4', 'strip4', 'strip3', 'sheet6'], toiles = ['alone', '4:5', '9:16', '1:1'] as const;

describe('scène', () => {
  it('survit à un aller-retour JSON', () => { const s = scene('pair4', { items: [{ id: 'a', kind: 'text', texte: 'Thương', couleur: '#26281D', contour: true, x: 0.5, y: 0.5, scale: 0.3, rotation: 0.1, flip: false, behindStrip: false }] }); expect(Scene.parse(JSON.parse(JSON.stringify(s)))).toEqual(s); });
  it('ouvre une composition d’avant, qui portait une police', () => { const i = { id: 'a', kind: 'text', texte: 'Thương', couleur: '#26281D', contour: true, x: 0.5, y: 0.5, scale: 0.3, rotation: 0.1, flip: false, behindStrip: false }; for (const police of ['pinyon', 'windsong', 'dancing', 'patrick', 'yeseva', 'standard', 'xanh']) expect(Scene.parse({ ...scene('pair4'), items: [{ ...i, police }] }).items).toEqual([i]); });
  it('refuse une scène abîmée', () => { expect(Scene.safeParse({ ...scene('pair4'), layout: 'x' }).success).toBe(false); });
  it.each(FORME_IDS)('%s : export sous 16 Mpx et bandes dans la toile', (f) => {
    for (const canvas of toiles) for (const layout of ['straight', 'tilted', 'sideBySide', 'crossed', 'fan'] as const) {
      const s = scene(f, { canvas, layout: canvas === 'alone' || f.includes('-') ? layout : scene(f).layout }), [W, H] = toile(s); expect(W * H).toBeLessThanOrEqual(16_777_216); expect(nombre(formatDe(f))).toBe(s.strips.flatMap((b) => b.photoIds).length);
      for (const p of places(s)) { const c = Math.abs(Math.cos(p.a)), n = Math.abs(Math.sin(p.a)), l = (p.w * c + p.h * n) / 2, h = (p.w * n + p.h * c) / 2; expect(p.x - l).toBeGreaterThanOrEqual(0); expect(p.x + l).toBeLessThanOrEqual(W); expect(p.y - h).toBeGreaterThanOrEqual(0); expect(p.y + h).toBeLessThanOrEqual(H); }
    }
  });
});
describe.each(['tet', 'noel'] as const)('garniture %s', (saison) => {
  it('ne cache ni un visage, ni la légende, ni la signature', () => {
    for (const f of FORME_IDS) for (const canvas of ['4:5', '9:16', '1:1'] as const) for (let graine = 1; graine < 24; graine++) {
      const s = garnir(scene(f, { canvas }), graine, saison), [W, H] = toile(s), signature = { x: 0.36, y: 0.955, w: 0.28, h: 0.045 };
      for (const p of s.items) if (p.kind === 'sticker' && p.ref !== 'day-den') {
        // derrière une bande, un élément ne peut cacher ni visage ni légende ; à Noël il les évite quand même
        const h = p.scale * ratioSticker(p.ref) * (W / H), z = p.behindStrip && saison === 'tet' ? [signature] : [...visages(s), ...legendes(s), signature]; expect(z.some((q) => p.x + p.scale / 2 > q.x && p.x - p.scale / 2 < q.x + q.w && p.y + h / 2 > q.y && p.y - h / 2 < q.y + q.h)).toBe(false);
      }
    }
  });
});
it('au Tết, seul l’ornement passe derrière les bandes ; les silhouettes restent entières et ne touchent aucune bande', () => {
  for (const f of FORME_IDS) for (const canvas of ['4:5', '9:16', '1:1'] as const) for (let graine = 0; graine < 24; graine++) {
    const s = garnir(scene(f, { canvas }), graine, 'tet'), [W, H] = toile(s);
    for (const p of s.items) if (p.kind === 'sticker') {
      expect(p.behindStrip).toBe(!estSilhouette(p.ref)); if (p.behindStrip) continue; const b = boite(p, ratioSticker(p.ref), W / H); expect(Math.min(b.x, b.y, 1 - b.x - b.w, 1 - b.y - b.h)).toBeGreaterThan(0);
      for (let u = 0; u <= 1; u += 0.125) for (let v = 0; v <= 1; v += 0.125) for (const g of places(s)) expect(dansBoite(g, (b.x + b.w * u) * W, (b.y + b.h * v) * H)).toBe(false);
    }
  }
});
describe('gestes', () => {
  const it0 = { x: 0.5, y: 0.5, scale: 0.4, rotation: Math.PI / 2 };
  it('touche un élément tourné selon sa vraie forme', () => { expect(toucher([it0], [0.25], 500, 650, 1000, 1000)).toBe(0); expect(toucher([it0], [0.25], 650, 500, 1000, 1000)).toBe(-1); });
  it('un élément minuscule garde 44 px, le plus haut gagne', () => { const p = { x: 0.5, y: 0.5, scale: 0.01, rotation: 0 }; expect(toucher([p, p], [1, 1], 520, 500, 1000, 1000)).toBe(1); expect(toucher([p], [1], 525, 500, 1000, 1000)).toBe(-1); });
  it('pincer double la taille et tourne sans déplacer le milieu', () => { const r = geste({ item: { x: 0.5, y: 0.5, scale: 0.2, rotation: 0 }, pointeurs: [[450, 500], [550, 500]] }, [[500, 400], [500, 600]], 1000, 1000); expect(r.scale).toBeCloseTo(0.4); expect(r.rotation).toBeCloseTo(Math.PI / 2); expect(r.x).toBeCloseTo(0.5); expect(r.y).toBeCloseTo(0.5); });
  it('la poignée se pose sur un coin visible, sinon au bord de l’image', () => {
    const reel = (i: typeof it0, ratio: number) => { const m = placerPoignee(i, ratio, 1000, 1000), c = Math.cos(i.rotation), n = Math.sin(i.rotation); return [m.coin, i.x * 1000 + m.x * c - m.y * n, i.y * 1000 + m.x * n + m.y * c]; };
    expect(reel({ x: 0.5, y: 0.5, scale: 0.2, rotation: 0 }, 1)).toEqual([0, 605, 605]);
    for (const x of [0, 0.02, 0.5, 0.98, 1]) for (const y of [0, 0.5, 1]) for (const scale of [0.05, 0.3, 1.4]) for (const rotation of [0, 0.7, 2, 4]) for (const v of reel({ x, y, scale, rotation }, 3).slice(1)) { expect(v).toBeGreaterThanOrEqual(22 - 1e-6); expect(v).toBeLessThanOrEqual(978 + 1e-6); }
    expect(placerPoignee({ x: 0.98, y: 0.98, scale: 0.1, rotation: 0 }, 1, 1000, 1000).coin).toBe(3); expect(placerPoignee({ x: 0.98, y: 0.98, scale: 0.1, rotation: 0 }, 1, 1000, 1000, 0)).toEqual({ coin: 0, x: 55, y: 55 });      // un petit sticker dans l'angle garde son centre libre
  });
  it('la poignée reste sous le doigt', () => { const r = poignee({ x: 0.5, y: 0.5, scale: 0.2, rotation: 0 }, [600, 600], [700, 700], 1000, 1000); expect(r.scale).toBeCloseTo(0.4); expect(r.rotation).toBeCloseTo(0); });
});
it('les stickers semés évitent les visages', () => {
  for (const f of formats) for (let graine = 1; graine < 40; graine++) {
    const s = scene(f), z = visages(s), [W, H] = toile(s), l = semer(['a', 'b', 'c', 'd'], { a: 1, b: 1, c: 1, d: 1 }, { graine, nombre: 8, tailles: [0.18, 0.13, 0.09], debord: 0.16, protegees: z, aspect: W / H });
    for (const p of l) { const h = p.scale * (W / H); expect(z.some((q) => p.x + p.scale / 2 > q.x && p.x - p.scale / 2 < q.x + q.w && p.y + h / 2 > q.y && p.y - h / 2 < q.y + q.h)).toBe(false); }
  }
});
it.each(['tet', 'noel'] as const)('%s : les stickers ne se chevauchent pas, et il en reste assez', (saison) => {
  let total = 0, compositions = 0;
  for (const f of formats) for (let graine = 0; graine < 40; graine++) {
    const s = garnir(scene(f), graine, saison), [W, H] = toile(s), l = s.items.filter((p) => p.kind === 'sticker' && estSilhouette(p.ref)); total += l.length; compositions++;
    for (const [i, p] of l.entries()) for (const q of l.slice(i + 1)) expect(Math.hypot(p.x - q.x, ((p.y - q.y) * H) / W)).toBeGreaterThan((p.scale + q.scale) / 2);
  }
  expect(total / compositions).toBeGreaterThan(saison === 'noel' ? 5 : 0.8);
});
describe('sens et place des bandes', () => {
  it('le sens change la forme, jamais les photos ni leurs proportions', () => {
    for (const f of FORME_IDS) {
      const F = FORMES[f], e = emplacements(f); expect(e).toHaveLength(FORMATS[formatDe(f)].parBande); expect(F.photo).toEqual(FORMATS[formatDe(f)].photo); expect(tourner(f, sensDe(f))).toBe(f); if (sensDe(f) === 'large') expect(F.w).toBeGreaterThan(F.h);
      for (const [i, a] of e.entries()) { expect(a.x + a.w).toBeLessThanOrEqual(F.w - F.marge + 1); expect(a.y + a.h).toBeLessThanOrEqual(F.h - F.bas + 1); for (const b of e.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true); }
    }
    expect(sensPossibles('pair4-large')).toEqual(['haut', 'large', 'carre']); expect(sensPossibles('strip3')).toEqual(['haut', 'large']);
  });
  it('changer de sens remet les bandes en place et garde photos, cadre et mot du dos', () => {
    const s = scene('pair4'); s.strips[1].back.message = 'à bientôt'; s.strips[0].pose = { x: 0.2, y: 0.2, scale: 0.3, rotation: 1 }; const l = mettreEnPage(s, { format: tourner(s.format, 'large') });
    expect(l.format).toBe('pair4-large'); expect(l.strips[0].pose).toBeUndefined(); expect(l.strips.map((b) => b.photoIds)).toEqual(s.strips.map((b) => b.photoIds)); expect(l.strips[1].back.message).toBe('à bientôt'); expect(Scene.parse(JSON.parse(JSON.stringify(l))).format).toBe('pair4-large');
  });
  it('une bande se déplace, tourne d’un quart sans sortir de l’image, puis revient', () => {
    ouvrirScene(scene('strip4')); const depart = places(presente()!)[0]; changerPose('bande-0', (p) => ({ ...p, x: 0.3 })); expect(places(presente()!)[0].x).toBeCloseTo(0.3 * 2160); expect(places(presente()!)[0].w).toBeCloseTo(depart.w);
    defaire(); expect(places(presente()!)[0]).toEqual(depart); quartDeTour('bande-0', 1); const t = places(presente()!)[0]; expect(t.a).toBeCloseTo(depart.a + Math.PI / 2); expect(t.h).toBeLessThan(2160); expect(t.h / t.w).toBeCloseTo(3);
    replacer('bande-0'); expect(places(presente()!)[0]).toEqual(depart); expect(Scene.safeParse(presente()).success).toBe(true);
  });
});
it('la dernière bande touchée passe devant, et y reste jusqu’à ce qu’on la remette', () => {
  ouvrirScene(scene('pair4')); const l = () => empilement(presente()!); expect(l()).toEqual([0, 1]); changerPose('bande-0', (p) => ({ ...p, x: 0.6 })); expect(l()).toEqual([1, 0]); expect(Scene.parse(JSON.parse(JSON.stringify(presente()))).devant).toBe(0);
  quartDeTour('bande-1', 1); expect(l()).toEqual([0, 1]); defaire(); expect(l()).toEqual([1, 0]); replacer('bande-1'); expect(l()).toEqual([1, 0]); replacer('bande-0'); expect(l()).toEqual([0, 1]);
  changerPose('bande-0', (p) => p); expect(empilement(mettreEnPage(presente()!, { layout: 'crossed' }))).toEqual([0, 1]);
});
it('historique : annuler, rétablir, puis une nouvelle action efface le futur', () => {
  let h = debuter(1); h = pousser(h, 2); h = pousser(h, 3); h = annuler(h); expect(h.present).toBe(2); expect(retablir(h).present).toBe(3); h = pousser(h, 9); expect(h.futur).toHaveLength(0); expect(annuler(annuler(annuler(h))).present).toBe(1);
});
