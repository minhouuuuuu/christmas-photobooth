// Coupe le morceau de public/audio nommé dans src/lib/audio/carte.json et encode public/audio/extrait.m4a (macOS, afconvert).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { source, debut, duree } = JSON.parse(readFileSync('src/lib/audio/carte.json', 'utf8'));
const d = mkdtempSync(join(tmpdir(), 'extrait-')), a = join(d, 'a.wav'), b = join(d, 'b.wav');
execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@44100', '-c', '2', `public/audio/${source}`, a]);
const w = readFileSync(a); let o = 12; while (w.toString('ascii', o, o + 4) !== 'data') o += 8 + w.readUInt32LE(o + 4);
const pcm = w.subarray(o + 8 + Math.round(debut * 44100) * 4, o + 8 + Math.round((debut + duree) * 44100) * 4);
const t = Buffer.alloc(44); t.write('RIFF', 0); t.writeUInt32LE(36 + pcm.length, 4); t.write('WAVEfmt ', 8); t.writeUInt32LE(16, 16); t.writeUInt16LE(1, 20); t.writeUInt16LE(2, 22);
t.writeUInt32LE(44100, 24); t.writeUInt32LE(176400, 28); t.writeUInt16LE(4, 32); t.writeUInt16LE(16, 34); t.write('data', 36); t.writeUInt32LE(pcm.length, 40);
writeFileSync(b, Buffer.concat([t, pcm]));
execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '96000', b, 'public/audio/extrait.m4a']);
rmSync(d, { recursive: true });
