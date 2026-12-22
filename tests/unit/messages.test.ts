import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import auteur from '@/contenu/auteur.json';
import questions from '@/contenu/questions.json';
import { ORDRE, TABLEAUX } from '@/lib/paintings';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';
import vi from '@/messages/vi.json';

it('a les mêmes clés dans les trois langues, jamais vides', () => {
  const cles = Object.keys(vi).sort();
  for (const m of [fr, en]) expect(Object.keys(m).sort()).toEqual(cles);
  for (const m of [vi, fr, en]) for (const v of Object.values(m)) expect(v.trim()).not.toBe('');
});

it('les questions sont les mêmes dans les trois langues, et citent des boutons qui existent', () => {
  const ids = questions.vi.map((q) => q.id); expect(questions.fr.map((q) => q.id)).toEqual(ids); expect(questions.en.map((q) => q.id)).toEqual(ids);
  for (const [l, m, cite] of [['vi', vi, /“([^”]+)”/g], ['fr', fr, /« ([^»]+) »/g], ['en', en, /“([^”]+)”/g]] as const)
    for (const q of questions[l]) for (const [, nom] of `${q.q} ${q.r}`.matchAll(cite)) expect(Object.values(m), `${l}, ${q.id}`).toContain(nom);
});
it('l’auteur : mêmes champs partout, et aucune adresse email dans les textes', () => {
  expect(auteur.fr.projets).toHaveLength(auteur.vi.projets.length); expect(Object.keys(auteur.en)).toEqual(Object.keys(auteur.vi)); expect(JSON.stringify([auteur, questions, vi, fr, en])).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
});
it('chaque tableau a ses fichiers', () => {
  for (const id of ORDRE) { expect(TABLEAUX[id].id).toBe(id); for (const f of ['900.avif', '900.webp', '1600.avif', '1600.webp', '2560.avif', '2560.webp', 'mini.webp']) expect(existsSync(`public/paintings/opt/${id}-${f}`), `${id}-${f}`).toBe(true); }
});
