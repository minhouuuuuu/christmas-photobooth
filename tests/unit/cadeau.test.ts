import { describe, expect, it } from 'vitest';
import { dateCadeau, decoder, encoder, LIEN_MAX, type Cadeau } from '@/lib/cadeau';

const base: Cadeau = { nom: 'Thùy Dương', message: 'Thược dược ở Đà Lạt, trời đẹp lắm.\nNắng ấm, gió nhẹ.', tableau: 'bg-4', date: '2026-12-25' };
const brut = (x: unknown) => `#t=${Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')}`;
const bon = { v: 1, n: 'Linh', m: 'Chào', p: 'bg-1', d: '2026-12-25' };

describe('aller-retour', () => {
  it('accents, lignes, emoji', () => { expect(decoder(encoder(base)!)).toEqual(base); const e = { ...base, message: 'Yêu 🎄❤️ "toi" <b>\\' }; expect(decoder(encoder(e)!)).toEqual(e); });
  it('le lien ne contient que des caractères sûrs', () => { for (let i = 0; i < 60; i++) expect(encoder({ ...base, message: 'ế?>~ '.repeat(i % 50) })).toMatch(/^#t=[\w-]+$/); });
  it('sans date ni message', () => { const c = { ...base, message: '', date: null }; expect(decoder(encoder(c)!)).toEqual(c); });
  it('le plus long message accepté tient dans la limite du lien', () => { const l = encoder({ ...base, nom: 'ễ'.repeat(24), message: 'ễ'.repeat(280) })!; expect(l.length).toBeLessThan(LIEN_MAX); expect(decoder(l)?.message).toHaveLength(280); });
  it('recompose les accents saisis en deux caractères', () => { expect(decoder(encoder({ ...base, nom: 'Thùy'.normalize('NFD') })!)?.nom).toBe('Thùy'); });
  it('date du tampon', () => { expect(dateCadeau(base)).toBe('25.12.2026'); expect(dateCadeau(null)).toBeNull(); });
});

describe('ce que l’encodeur refuse', () => {
  it.each([['prénom vide', { nom: '   ' }], ['prénom trop long', { nom: 'a'.repeat(25) }], ['message trop long', { message: 'a'.repeat(281) }], ['date impossible', { date: '2026-02-30' }]])('%s', (_, p) => { expect(encoder({ ...base, ...p })).toBeNull(); });
  it('nettoie les caractères cachés', () => { expect(decoder(encoder({ ...base, nom: 'Li\u202Enh\t' })!)?.nom).toBe('Li nh'); });
});

describe('lien abîmé ou piégé : toujours null, jamais une exception', () => {
  it('le lien de référence est bon', () => { expect(decoder(brut(bon))).not.toBeNull(); });
  it.each<[string, string]>([
    ['vide', ''], ['autre ancre', '#photos'], ['sans contenu', '#t='], ['pas du base64', '#t=%%%'], ['coupé', encoder(base)!.slice(0, -9)], ['pas du JSON', brut('bonjour')], ['UTF-8 invalide', `#t=${Buffer.from(JSON.stringify({ ...bon, n: 'Lÿnh' }), 'latin1').toString('base64url')}`], ['null', brut('null')], ['tableau', brut([1])],
    ['version inconnue', brut({ ...bon, v: 2 })], ['prénom absent', brut({ ...bon, n: undefined })], ['prénom vide', brut({ ...bon, n: ' ' })], ['prénom de 25', brut({ ...bon, n: 'a'.repeat(25) })], ['message de 281', brut({ ...bon, m: 'a'.repeat(281) })], ['prénom en objet', brut({ ...bon, n: { toString: 'x' } })],
    ['tableau hors liste', brut({ ...bon, p: '../../secret' })], ['tableau hérité', brut({ ...bon, p: 'constructor' })], ['date impossible', brut({ ...bon, d: '2026-13-01' })], ['date en texte', brut({ ...bon, d: 'demain' })], ['champ en trop', brut({ ...bon, url: 'https://exemple.test' })],
    ['écriture inversée', brut({ ...bon, n: 'Li\u202Enh' })], ['caractère nul', brut({ ...bon, m: 'a\u0000b' })], ['retour à la ligne dans le prénom', brut({ ...bon, n: 'Li\nnh' })], ['énorme, mais bien formé', brut(JSON.stringify(bon) + ' '.repeat(LIEN_MAX))], ['suite après le code', `${brut(bon)}&x=1`],
  ])('%s', (_, lien) => { expect(decoder(lien)).toBeNull(); });
});
