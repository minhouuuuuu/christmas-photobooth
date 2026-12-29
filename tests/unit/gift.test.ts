import { describe, expect, it } from 'vitest';
import { giftDate, decode, encode, LINK_MAX, type Gift } from '@/lib/gift';

const base: Gift = { name: 'Thùy Dương', message: 'Thược dược ở Đà Lạt, trời đẹp lắm.\nNắng ấm, gió nhẹ.', painting: 'bg-4', date: '2027-02-06' };
const raw = (x: unknown) => `#t=${Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')}`;
const valid = { v: 1, n: 'Linh', m: 'Chào', p: 'bg-1', d: '2027-02-06' };

describe('round trip', () => {
  it('accents, lines, emoji', () => { expect(decode(encode(base)!)).toEqual(base); const e = { ...base, message: 'Yêu 🌸❤️ "toi" <b>\\' }; expect(decode(encode(e)!)).toEqual(e); });
  it('the link contains only safe characters', () => { for (let i = 0; i < 60; i++) expect(encode({ ...base, message: 'ế?>~ '.repeat(i % 50) })).toMatch(/^#t=[\w-]+$/); });
  it('without date or message', () => { const c = { ...base, message: '', date: null }; expect(decode(encode(c)!)).toEqual(c); });
  it('the longest accepted message fits the link limit', () => { const l = encode({ ...base, name: 'ễ'.repeat(24), message: 'ễ'.repeat(280) })!; expect(l.length).toBeLessThan(LINK_MAX); expect(decode(l)?.message).toHaveLength(280); });
  it('recomposes accents typed as two characters', () => { expect(decode(encode({ ...base, name: 'Thùy'.normalize('NFD') })!)?.name).toBe('Thùy'); });
  it('a link already sent still opens', () => { expect(decode('#t=eyJ2IjoxLCJuIjoiTGluaCIsIm0iOiJDaMOgbyIsInAiOiJiZy00IiwiZCI6IjIwMjctMDItMDYifQ')).toEqual({ name: 'Linh', message: 'Chào', painting: 'bg-4', date: '2027-02-06' }); });
  it('stamp date', () => { expect(giftDate(base)).toBe('06.02.2027'); expect(giftDate(null)).toBeNull(); });
});

describe('what the encoder refuses', () => {
  it.each([['empty name', { name: '   ' }], ['name too long', { name: 'a'.repeat(25) }], ['message too long', { message: 'a'.repeat(281) }], ['impossible date', { date: '2026-02-30' }]])('%s', (_, p) => { expect(encode({ ...base, ...p })).toBeNull(); });
  it('cleans hidden characters', () => { expect(decode(encode({ ...base, name: 'Li\u202Enh\t' })!)?.name).toBe('Li nh'); });
});

describe('damaged or booby-trapped link: always null, never an exception', () => {
  it('the reference link is good', () => { expect(decode(raw(valid))).not.toBeNull(); });
  it.each<[string, string]>([
    ['empty', ''], ['another anchor', '#photos'], ['no content', '#t='], ['not base64', '#t=%%%'], ['cut short', encode(base)!.slice(0, -9)], ['not JSON', raw('hello')], ['invalid UTF-8', `#t=${Buffer.from(JSON.stringify({ ...valid, n: 'Lÿnh' }), 'latin1').toString('base64url')}`], ['null', raw('null')], ['painting', raw([1])],
    ['unknown version', raw({ ...valid, v: 2 })], ['missing name', raw({ ...valid, n: undefined })], ['empty name', raw({ ...valid, n: ' ' })], ['25-character name', raw({ ...valid, n: 'a'.repeat(25) })], ['281-character message', raw({ ...valid, m: 'a'.repeat(281) })], ['name as an object', raw({ ...valid, n: { toString: 'x' } })],
    ['painting not on the list', raw({ ...valid, p: '../../secret' })], ['inherited painting', raw({ ...valid, p: 'constructor' })], ['impossible date', raw({ ...valid, d: '2026-13-01' })], ['date as text', raw({ ...valid, d: 'tomorrow' })], ['extra field', raw({ ...valid, url: 'https://example.test' })],
    ['reversed writing', raw({ ...valid, n: 'Li\u202Enh' })], ['null character', raw({ ...valid, m: 'a\u0000b' })], ['line break in the name', raw({ ...valid, n: 'Li\nnh' })], ['huge, but well formed', raw(JSON.stringify(valid) + ' '.repeat(LINK_MAX))], ['trailing text after the code', `${raw(valid)}&x=1`],
  ])('%s', (_, link) => { expect(decode(link)).toBeNull(); });
});
