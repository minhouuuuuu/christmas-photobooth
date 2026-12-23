import { expect, it } from 'vitest';
import { derouleDe, IPS } from '@/lib/timelapse/video';

it('le film montre chaque image une fois, remplit les cases dans l’ordre et finit sur la bande entière', () => {
  const l = derouleDe([33, 0, 20]); expect(l[0]).toEqual({ faites: 3 }); expect(l.at(-1)).toEqual({ faites: 3 });
  expect(l.filter((x) => x.pose === 0 && x.image !== undefined).map((x) => x.image)).toEqual(Array.from({ length: 33 }, (_, i) => i)); expect(l.some((x) => x.pose === 1 && x.image !== undefined)).toBe(false);
  const ordre = l.filter((x) => x.pose !== undefined).map((x) => x.pose!); expect(ordre).toEqual([...ordre].sort());
  expect(derouleDe(Array(8).fill(33)).length / IPS).toBeLessThan(15);      // assez court pour une story
});
