import { expect, it } from 'vitest';
import { readLrc, verseAt } from '@/lib/audio/lyrics';

// text made up for the test: the real lyrics are not in the repository
const LRC = '[ar:test]\r\n[00:12.50]second\n[00:05]first\n[01:02:25]fourth\n[00:20.000][00:40.5]chorus <00:20.40>again\n[00:30.00]\nline without a cue';
it('reads an LRC file, in order, repeated choruses included', () => {
  expect(readLrc(LRC)).toEqual([{ t: 5, text: 'first' }, { t: 12.5, text: 'second' }, { t: 20, text: 'chorus again' }, { t: 30, text: '' }, { t: 40.5, text: 'chorus again' }, { t: 62.25, text: 'fourth' }]);
});
it('gives the line sung at any moment, nothing before the first or during a silence', () => {
  const v = readLrc(LRC); expect([0, 5, 12.49, 12.5, 31, 41, 500].map((t) => verseAt(v, t))).toEqual(['', 'first', 'first', 'second', '', 'chorus again', 'fourth']); expect(verseAt([], 3)).toBe('');
});
it('applies the file’s offset', () => { expect(readLrc('[offset:+500]\n[00:10.00]a')[0].t).toBe(9.5); expect(readLrc('[offset:-250]\n[00:10.00]a')[0].t).toBe(10.25); });
it('an empty or unknown file gives no line', () => { expect(readLrc('')).toEqual([]); expect(readLrc('<html>404</html>')).toEqual([]); });
