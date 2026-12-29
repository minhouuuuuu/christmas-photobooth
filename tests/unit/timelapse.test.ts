import { expect, it } from 'vitest';
import { timeline, IPS } from '@/lib/timelapse/video';

it('the film shows each image once, fills the slots in order and ends on the whole strip', () => {
  const l = timeline([33, 0, 20]); expect(l[0]).toEqual({ filled: 3 }); expect(l.at(-1)).toEqual({ filled: 3 });
  expect(l.filter((x) => x.pose === 0 && x.image !== undefined).map((x) => x.image)).toEqual(Array.from({ length: 33 }, (_, i) => i)); expect(l.some((x) => x.pose === 1 && x.image !== undefined)).toBe(false);
  const order = l.filter((x) => x.pose !== undefined).map((x) => x.pose!); expect(order).toEqual([...order].sort());
  expect(timeline(Array(8).fill(33)).length / IPS).toBeLessThan(15);      // short enough for a story
});
