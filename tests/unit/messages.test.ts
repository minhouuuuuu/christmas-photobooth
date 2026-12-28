import { existsSync } from 'node:fs';
import { createTranslator } from 'next-intl';
import { expect, it } from 'vitest';
import { APP_NAME, SAISON } from '@/config';
import auteur from '@/contenu/auteur.json';
import questions from '@/contenu/questions.json';
import { ORDRE, TABLEAUX } from '@/lib/paintings';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';
import vi from '@/messages/vi.json';
import { FILMS } from '@/lib/film/presets';
import { CADRES, ORNEMENTS } from '@/lib/scene/cadres';
import { MATIERES } from '@/lib/scene/matieres';
import { MOTIFS } from '@/lib/scene/motifs';
import { SILHOUETTES } from '@/lib/scene/silhouettes';

it('a les mêmes clés dans les trois langues, jamais vides', () => {
  const cles = Object.keys(vi).sort();
  for (const m of [fr, en]) expect(Object.keys(m).sort()).toEqual(cles);
  for (const m of [vi, fr, en]) for (const v of Object.values(m)) expect(v.trim()).not.toBe('');
});

it('cadres, pellicules, fonds et stickers portent un nom dans les trois langues, sans vietnamien en français ni en anglais', () => {
  const viet = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
  for (const l of [FILMS, CADRES, ORNEMENTS, MATIERES, MOTIFS, SILHOUETTES] as Record<string, { nom: string[] }>[]) for (const [id, { nom }] of Object.entries(l)) { expect(nom, id).toHaveLength(3); for (const n of nom) expect(n.trim(), id).not.toBe(''); for (const n of nom.slice(1)) expect(n.replace(/phở/i, ''), id).not.toMatch(viet); }      // le phở garde son nom partout
  for (const m of [fr, en]) for (const v of Object.values(m)) expect(v).not.toMatch(viet);
});
it('les questions sont les mêmes dans les trois langues, et citent des boutons qui existent', () => {
  const ids = questions.vi.map((q) => q.id); expect(questions.fr.map((q) => q.id)).toEqual(ids); expect(questions.en.map((q) => q.id)).toEqual(ids);
  for (const [l, m, cite] of [['vi', vi, /“([^”]+)”/g], ['fr', fr, /« ([^»]+) »/g], ['en', en, /“([^”]+)”/g]] as const)
    for (const q of questions[l]) for (const [, nom] of `${q.q} ${q.r}`.matchAll(cite)) expect(Object.values(m).map((v) => v.replace('{site}', APP_NAME)), `${l}, ${q.id}`).toContain(nom);
});
it('le nom du site suit la saison, et aucun texte ne garde celui de l’autre', () => {
  const autre = SAISON === 'tet' ? /no[eë]l|christmas|gi[aá]ng sinh/i : /t[eếê]t photobooth/i;
  for (const m of [vi, fr, en]) { expect(m.signature).toContain('{site}'); for (const [k, v] of Object.entries(m)) if (!['daysLeft', 'groupNoel'].includes(k)) expect(v, k).not.toMatch(autre); }
  for (const l of ['vi', 'fr', 'en'] as const) { expect(questions[l].find((q) => q.id === 'prix')!.r).toContain(APP_NAME); expect(JSON.stringify([questions[l], auteur[l]])).not.toMatch(autre); }
});
it('la légende du Tết se lit bien dans les trois langues', () => {
  const lire = (locale: 'vi' | 'fr' | 'en', messages: typeof vi) => { const t = createTranslator({ locale, messages }), jour = (n: number) => t('tetDay', { n, an: 'Đinh Mùi', annee: '2027' }); return [t('tetLeft', { n: 40 }), t('tetLeft', { n: 1 }), jour(1), jour(2), jour(3)]; };
  expect(lire('vi', vi)).toEqual(['Còn 40 ngày nữa là Tết', 'Mai là Tết rồi', 'Mùng 1 Tết Đinh Mùi', 'Mùng 2 Tết Đinh Mùi', 'Mùng 3 Tết Đinh Mùi']);
  expect(lire('fr', fr)).toEqual(['Le Têt dans 40 jours', "Le Têt, c'est demain", '1er jour du Têt 2027', '2e jour du Têt 2027', '3e jour du Têt 2027']);
  expect(lire('en', en)).toEqual(['40 days until Tet', 'Tet is tomorrow', '1st day of Tet 2027', '2nd day of Tet 2027', '3rd day of Tet 2027']);
});
it('l’auteur : mêmes champs partout, et aucune adresse email dans les textes', () => {
  expect(auteur.fr.projets).toHaveLength(auteur.vi.projets.length); expect(Object.keys(auteur.en)).toEqual(Object.keys(auteur.vi)); expect(JSON.stringify([auteur, questions, vi, fr, en])).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
});
it('chaque tableau a ses fichiers', () => {
  for (const id of ORDRE) { expect(TABLEAUX[id].id).toBe(id); for (const f of ['900.avif', '900.webp', '1600.avif', '1600.webp', '2560.avif', '2560.webp', 'mini.webp']) expect(existsSync(`public/paintings/opt/${id}-${f}`), `${id}-${f}`).toBe(true); }
});
