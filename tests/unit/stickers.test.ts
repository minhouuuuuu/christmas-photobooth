import { describe, expect, it } from 'vitest';
import { SAISON } from '@/config';
import { reglage } from '@/lib/film/presets';
import { changerStyle, creerScene, DEPART, mettreEnPage, garnir, graineSuivante, ASSORTIMENTS } from '@/lib/scene/creer';
import { ORNEMENTS, ORNEMENTS_VUS } from '@/lib/scene/cadres';
import { FORME_IDS, FORMATS, formatDe, sensDe, sensPossibles } from '@/lib/scene/formats';
import { MOTIF_IDS, MOTIFS } from '@/lib/scene/motifs';
import { Scene, type Fond } from '@/lib/scene/schema';
import { GROUPES, GROUPES_VUS, SILHOUETTE_IDS, SILHOUETTES, STICKERS_VUS } from '@/lib/scene/silhouettes';
import { clarte, couleurAuto } from '@/lib/scene/stickers';

const base: Scene = {
  v: 1, format: 'pair4', canvas: '4:5', layout: 'sideBySide', film: reglage(), background: { kind: 'texture', id: 'velours' },
  strips: [0, 1].map((i) => ({ photoIds: [0, 1, 2, 3].map((j) => `p${i}${j}`), frame: 'trang' as const, caption: '', back: { message: '' } })), items: [], signature: true, seed: 0,
};
const refs = (s: Scene) => s.items.flatMap((i) => (i.kind === 'sticker' ? [i.ref] : []));

it('chaque silhouette a trois noms, un groupe connu, et aucun nom en double', () => {
  for (const l of [0, 1, 2]) { const noms = SILHOUETTE_IDS.map((id) => SILHOUETTES[id].nom[l].trim()); expect(noms.every(Boolean)).toBe(true); expect(new Set(noms).size).toBe(noms.length); }
  for (const g of GROUPES) expect(SILHOUETTE_IDS.filter((id) => SILHOUETTES[id].groupe === g).length).toBeGreaterThan(2);
  expect(SILHOUETTE_IDS.every((id) => GROUPES.includes(SILHOUETTES[id].groupe))).toBe(true);
});
it('la couleur automatique ressort sur le fond', () => {
  for (const id of ['#F6F2E6', '#D9DCC8', '#E9DCC3', '#E5C9B4', '#E9AFB4', '#C4552F', '#9A2F22', '#D8B25A', '#B9C7CC', '#3A5C9B', '#1E2B4A', '#3F4A34', '#26281D']) { const f = { kind: 'color', id } as Fond; expect(Math.abs(clarte(couleurAuto(f)) - clarte(id))).toBeGreaterThan(0.3); }
  for (const id of MOTIF_IDS) expect(Math.abs(clarte(MOTIFS[id].encre) - clarte(MOTIFS[id].fond))).toBeGreaterThan(id === 'gach-bong' ? 0.1 : 0.3);
});
it.runIf(SAISON === 'tet')('le catalogue de la saison reste court, sans doublon, en trois rayons', () => {
  const ids = Object.values(STICKERS_VUS).flat(); expect(new Set(ids).size).toBe(ids.length); expect(GROUPES_VUS).toHaveLength(3); expect(ids.length + ORNEMENTS_VUS.length).toBeLessThanOrEqual(24); expect(ids.length).toBeGreaterThan(12);
  for (const a of ASSORTIMENTS.tet) for (const id of a.motifs) expect(ids).toContain(id);      // ce qui est posé au départ se retrouve dans le panneau
});
describe('la garniture', () => {
  it('le Tết pose peu : un ornement, deux silhouettes au plus, jamais une miette', () => {
    for (const format of FORME_IDS.filter((f) => sensPossibles(f).includes(sensDe(f)))) for (const canvas of ['4:5', '9:16', '1:1'] as const) for (const layout of FORMATS[formatDe(format)].bandes === 2 ? (['sideBySide', 'crossed', 'fan'] as const) : (['tilted', 'straight'] as const)) for (let g = 0; g < 8; g++) {
      const strips = base.strips.slice(0, FORMATS[formatDe(format)].bandes), l = refs(garnir({ ...base, format, canvas, layout, strips }, g, 'tet')), o = l.filter((r) => r in ORNEMENTS); expect(o.length, `${format} ${canvas} ${layout} ${g}`).toBe(1); expect(l.length - o.length).toBeLessThanOrEqual(2);
      expect(new Set(l).size).toBe(l.length);
    }
    expect(refs(garnir({ ...base, canvas: 'alone' }, 1, 'tet'))).toEqual([]);
  });
  it('la première composition porte le cadre et le fond de la saison', () => { const s = creerScene([], 'strip4', reglage().id, ''); expect(Scene.shape.background.safeParse(s.background).success).toBe(true); expect(s.strips[0].frame).toBe(DEPART[SAISON].cadre); expect(s.background).toEqual(DEPART[SAISON].fond); });
  it('« Đổi kiểu » passe par les quatre assortiments, sans répéter une disposition', () => {
    let g = 0; const themes = new Set<number>(), graines = new Set<number>(); for (let i = 0; i < 40; i++) { themes.add(g % 4); graines.add(g); g = graineSuivante(g); }
    expect(themes.size).toBe(4); expect(graines.size).toBe(40);
    for (let i = 0; i < 4; i++) {
      const tet = ASSORTIMENTS.tet[i], noel: string[] = ASSORTIMENTS.noel[i].motifs;
      expect(refs(garnir(base, i, 'tet')).every((r) => r === tet.ornement || r === 'day-long-den' || (tet.motifs as string[]).includes(r))).toBe(true);
      expect(refs(garnir(base, i, 'noel')).every((r) => r === 'day-den' || noel.includes(r))).toBe(true);
    }
  });
  it('changer de format refait une garniture intacte, jamais un travail commencé', () => {
    const s = garnir(base, 8), autre = mettreEnPage(s, { canvas: '9:16' }); expect(autre.canvas).toBe('9:16'); expect(autre.items).not.toEqual(s.items);
    const touchee = { ...s, items: s.items.map((i, k) => (k === 0 ? { ...i, x: 0.4 } : i)) }; expect(mettreEnPage(touchee, { canvas: '9:16' }).items).toBe(touchee.items);
  });
  it('un sticker retiré ne revient pas, une bande seule retrouve sa garniture', () => {
    const s = garnir(base, 9, 'noel'), moins = { ...s, items: s.items.slice(1) }; expect(mettreEnPage(moins, { canvas: '9:16' }).items).toBe(moins.items); expect(mettreEnPage({ ...s, items: [] }, { canvas: '9:16' }).items).toEqual([]);
    const t = garnir(base, 8, 'tet'), vide = { ...t, items: t.items.filter((i) => i.kind === 'text') }; expect(mettreEnPage(vide, { canvas: '1:1' }).items).toEqual([]);
  });
  it.runIf(SAISON === 'tet')('au départ, quatre appuis sur « Đổi kiểu » donnent quatre images différentes, puis la cinquième reprend la première', () => {
    let s = creerScene([], 'pair4', reglage().id, ''); const vues: string[] = [], une = () => `${s.background.id} ${s.strips.map((b) => b.frame)}`; for (let i = 0; i < 4; i++) { vues.push(une()); s = changerStyle(s); } expect(new Set(vues).size).toBe(4); expect(une()).toBe(vues[0]); expect(vues.join()).toContain('dong-ho');
  });
  it('« Đổi kiểu » garde le fond et le cadre choisis à la main', () => { const s = changerStyle({ ...creerScene([], 'pair4', reglage().id, ''), background: { kind: 'color', id: '#F6F2E6' } as Fond }); expect(s.background.id).toBe('#F6F2E6'); const c = creerScene([], 'pair4', reglage().id, ''); c.strips[1].frame = 'trang'; expect(changerStyle(c).strips[1].frame).toBe('trang'); });
  it('garde les textes', () => { const texte = { id: 't', kind: 'text' as const, texte: 'Thương', couleur: '#26281D', contour: true, x: 0.5, y: 0.5, scale: 0.3, rotation: 0, flip: false, behindStrip: false }; expect(garnir({ ...base, items: [texte] }, 5).items).toContain(texte); });
});
it('la scène accepte un sticker coloré et un fond personnel, pas une couleur inventée', () => {
  const st = { id: 'a', kind: 'sticker', ref: 'no', couleur: '#3A5C9B', x: 0.5, y: 0.5, scale: 0.1, rotation: 0, flip: false, behindStrip: false };
  expect(Scene.safeParse({ ...base, items: [st], background: { kind: 'image', id: 'u1' } }).success).toBe(true);
  expect(Scene.safeParse({ ...base, items: [{ ...st, couleur: 'url(x)' }] }).success).toBe(false);
});
