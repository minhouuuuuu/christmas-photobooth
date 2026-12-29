import { existsSync } from 'node:fs';
import { createTranslator } from 'next-intl';
import { expect, it } from 'vitest';
import { APP_NAME, SEASON } from '@/config';
import author from '@/content/author.json';
import questions from '@/content/questions.json';
import { ORDER, PAINTINGS } from '@/lib/paintings';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';
import vi from '@/messages/vi.json';
import { FILMS } from '@/lib/film/presets';
import { FRAMES, ORNAMENTS } from '@/lib/scene/frames';
import { TEXTURES } from '@/lib/scene/textures';
import { PATTERNS } from '@/lib/scene/patterns';
import { SILHOUETTES } from '@/lib/scene/silhouettes';

it('has the same keys in all three languages, never empty', () => {
  const keys = Object.keys(vi).sort();
  for (const m of [fr, en]) expect(Object.keys(m).sort()).toEqual(keys);
  for (const m of [vi, fr, en]) for (const v of Object.values(m)) expect(v.trim()).not.toBe('');
});

it('frames, films, backgrounds and stickers have a name in all three languages, with no Vietnamese in French or English', () => {
  const viet = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
  for (const l of [FILMS, FRAMES, ORNAMENTS, TEXTURES, PATTERNS, SILHOUETTES] as Record<string, { name: string[] }>[]) for (const [id, { name }] of Object.entries(l)) { expect(name, id).toHaveLength(3); for (const n of name) expect(n.trim(), id).not.toBe(''); for (const n of name.slice(1)) expect(n.replace(/phở/i, ''), id).not.toMatch(viet); }      // phở keeps its name everywhere
  for (const m of [fr, en]) for (const v of Object.values(m)) expect(v).not.toMatch(viet);
});
it('the questions are the same in all three languages, and quote buttons that exist', () => {
  const ids = questions.vi.map((q) => q.id); expect(questions.fr.map((q) => q.id)).toEqual(ids); expect(questions.en.map((q) => q.id)).toEqual(ids);
  for (const [l, m, cite] of [['vi', vi, /“([^”]+)”/g], ['fr', fr, /« ([^»]+) »/g], ['en', en, /“([^”]+)”/g]] as const)
    for (const q of questions[l]) for (const [, name] of `${q.q} ${q.a}`.matchAll(cite)) expect(Object.values(m).map((v) => v.replace('{site}', APP_NAME)), `${l}, ${q.id}`).toContain(name);
});
it('the site name follows the season, and no text keeps the other one', () => {
  const other = SEASON === 'tet' ? /no[eë]l|christmas|gi[aá]ng sinh/i : /t[eếê]t photobooth/i;
  for (const m of [vi, fr, en]) { expect(m.signature).toContain('{site}'); for (const [k, v] of Object.entries(m)) if (!['daysLeft', 'groupChristmas'].includes(k)) expect(v, k).not.toMatch(other); }
  for (const l of ['vi', 'fr', 'en'] as const) { expect(questions[l].find((q) => q.id === 'price')!.a).toContain(APP_NAME); expect(JSON.stringify([questions[l], author[l]])).not.toMatch(other); }
});
it('the Tết caption reads well in all three languages', () => {
  const read = (locale: 'vi' | 'fr' | 'en', messages: typeof vi) => { const t = createTranslator({ locale, messages }), day = (n: number) => t('tetDay', { n, lunarYear: 'Đinh Mùi', year: '2027' }); return [t('tetLeft', { n: 40 }), t('tetLeft', { n: 1 }), day(1), day(2), day(3)]; };
  expect(read('vi', vi)).toEqual(['Còn 40 ngày nữa là Tết', 'Mai là Tết rồi', 'Mùng 1 Tết Đinh Mùi', 'Mùng 2 Tết Đinh Mùi', 'Mùng 3 Tết Đinh Mùi']);
  expect(read('fr', fr)).toEqual(['Le Têt dans 40 jours', "Le Têt, c'est demain", '1er jour du Têt 2027', '2e jour du Têt 2027', '3e jour du Têt 2027']);
  expect(read('en', en)).toEqual(['40 days until Tet', 'Tet is tomorrow', '1st day of Tet 2027', '2nd day of Tet 2027', '3rd day of Tet 2027']);
});
it('the author: same fields everywhere, and no email address in the texts', () => {
  expect(author.fr.projects).toHaveLength(author.vi.projects.length); expect(Object.keys(author.en)).toEqual(Object.keys(author.vi)); expect(JSON.stringify([author, questions, vi, fr, en])).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
});
it('every painting has its files', () => {
  for (const id of ORDER) { expect(PAINTINGS[id].id).toBe(id); for (const f of ['900.avif', '900.webp', '1600.avif', '1600.webp', '2560.avif', '2560.webp', 'mini.webp']) expect(existsSync(`public/paintings/opt/${id}-${f}`), `${id}-${f}`).toBe(true); }
});
