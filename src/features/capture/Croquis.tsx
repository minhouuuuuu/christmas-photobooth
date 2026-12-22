import type { Pose, Tete } from './poses';

const BOUCHE: Record<Tete[4], string> = { s: 'M-5 5Q0 11 5 5', o: 'M-2.5 7a2.5 3 0 1 0 5 0a2.5 3 0 1 0-5 0', k: 'M-1 5q4 1 0 3q4 1 0 3', t: 'M-5 5Q0 9 5 5M-1 7v4q2 3 4 0V7', n: 'M-3 7h6', j: 'M-5 8l3-3 3 3 3-3 2 2' };
const oeil = (x: number, t: 'o' | 'c' | 'h') => (t === 'o' ? `M${x} -2v1.5` : t === 'c' ? `M${x - 2.5} -1q2.5 2.5 5 0` : `M${x - 2.5} 0q2.5 -4 5 0`);

/** Étude au crayon : deux passes légèrement décalées, comme un trait repris. */
export function Croquis({ pose, className }: { pose: Pose; className?: string }) {
  const dessin = (
    <>
      {pose.tetes.map(([x, y, r, a, b, y2], i) => {
        const k = r / 14, yeux = y2 === 'w' ? oeil(-5, 'o') + oeil(5, 'c') : oeil(-5, y2) + oeil(5, y2);
        return (
          <g key={i}>
            <path d={`M${x - r * 1.5} 76C${x - r * 1.4} ${y + r * 1.75} ${x - r * 0.5} ${y + r * 1.55} ${x - r * 0.3} ${y + r * 1.05}M${x + r * 1.5} 76C${x + r * 1.4} ${y + r * 1.75} ${x + r * 0.5} ${y + r * 1.55} ${x + r * 0.3} ${y + r * 1.05}`} opacity={pose.id === 'g4' && i < 2 ? 0 : 1} />
            <g transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}>
              <path d="M0-14C9-14 12-7 12 0C12 8 6 15 0 15C-6 15-12 8-12 0C-12-7-9-14 0-14Z" fill="var(--papier)" />
              <path d="M-12-1C-9-9-2-8 3-10C7-9 10-5 12-1" />
              <path d={yeux + BOUCHE[b]} />
            </g>
          </g>
        );
      })}
      {pose.traits && <path d={pose.traits} />}
    </>
  );
  return (
    <svg viewBox="0 0 100 80" aria-hidden className={className} fill="none" stroke="var(--encre)" strokeLinecap="round" strokeLinejoin="round">
      <g strokeWidth="1.3">{dessin}</g>
      <g strokeWidth=".6" opacity=".45" transform="translate(.9 -.6) rotate(.7)" style={{ fill: 'none' }}>{pose.traits && <path d={pose.traits} />}</g>
    </svg>
  );
}
