import { SEASON } from '@/config';

// x: start, in % of the width. t: size in px. d: duration of the fall, b: of one sway, r: head start, in seconds. v: wind drift in px. a: angle, f: shape, o: opacity
type Petal = { x: number; t: number; d: number; b: number; r: number; v: number; a: number; f: 0 | 1 | 2; o: number };
// Placed by hand: a random draw makes clumps and holes. The smallest are the slowest, so the farthest. The head starts are spread out enough for only a few to pass at a time
const PLANS: Record<'background' | 'front', Petal[]> = {
  background: [
    { x: 3, t: 15, d: 19, b: 3.1, r: 4, v: 60, a: 20, f: 0, o: 0.95 },
    { x: 15, t: 10, d: 27, b: 3.9, r: 19, v: 90, a: 140, f: 1, o: 0.8 },
    { x: 26, t: 17, d: 17, b: 2.8, r: 11, v: 70, a: 250, f: 2, o: 0.95 },
    { x: 38, t: 12, d: 24, b: 3.6, r: 2, v: 110, a: 80, f: 0, o: 0.85 },
    { x: 47, t: 14, d: 21, b: 3.3, r: 15, v: 80, a: 310, f: 1, o: 0.9 },
    { x: 72, t: 10, d: 28, b: 4.1, r: 9, v: 60, a: 190, f: 2, o: 0.8 },
    { x: 91, t: 15, d: 20, b: 3.2, r: 13, v: 30, a: 45, f: 0, o: 0.9 },
  ],
  front: [
    { x: 9, t: 18, d: 16, b: 2.9, r: 7, v: 40, a: 110, f: 1, o: 0.95 },
    { x: 60, t: 13, d: 20, b: 3.5, r: 16, v: 50, a: 280, f: 0, o: 0.9 },
    { x: 82, t: 16, d: 18, b: 3, r: 1, v: 36, a: 15, f: 2, o: 0.9 },
  ],
};
// three outlines: open with the notch at the tip, folded on the side, almost in profile. Claw at the bottom, where it was attached to the flower
const SHAPES = [
  'M12 23C7 20 2.4 14.6 2.8 8.6 3.1 4 6.6 1.4 10.2 2 11 2.2 11.6 2.9 12 3.7 12.5 2.8 13.2 2 14.2 1.8 18 1.2 21.2 4.4 21.2 9 21.2 15 16.800 20.400 12 23Z',
  'M11 23C6.400 19.400 3.600 13.600 4.800 8 5.700 3.800 9 1.300 12.400 1.800 17.300 2.600 20.200 7 19.200 12.200 18.400 16.600 15.200 21 11 23Z',
  'M12 23C8.600 18.600 7 13.200 7.800 8 8.400 4.200 10.400 1.500 12.600 1.500 15.400 1.600 17.200 5.200 17 10 16.800 15 15 19.800 12 23Z',
];

/** A few peach petals on the home screen. `background` goes behind the booth, `front` only under the sign. Silent for screen readers, transparent to gestures, absent if reduced motion was asked for. */
export function Petals({ plan, active }: { plan: 'background' | 'front'; active: boolean }) {
  if (SEASON !== 'tet') return null;
  return (
    <div aria-hidden className="petals" data-plane={plan} data-active={active}>
      {PLANS[plan].map((p) => (
        <span key={p.x} className="petal" style={{ '--x': `${p.x}%`, '--t': `${p.t}px`, '--duration': `${p.d}s`, '--sway': `${p.b}s`, '--delay': `${-p.r}s`, '--wind': `${p.v}px`, '--a': `${p.a}deg`, '--o': p.o } as React.CSSProperties}>
          <svg viewBox="0 0 24 24">
            <path d={SHAPES[p.f]} fill="#F3BCC6" />
            <path d="M12 23C9.200 20.600 7.800 17.600 8.400 15 10.400 16.200 13.600 16.200 15.400 14.800 16 17.600 14.600 20.800 12 23Z" fill="#D9758A" opacity=".55" />
            <path d="M12 21.500C11.600 16 11.700 11 12.300 6.500" fill="none" stroke="#FBE3E7" strokeWidth=".8" strokeLinecap="round" opacity=".8" />
          </svg>
        </span>
      ))}
    </div>
  );
}
