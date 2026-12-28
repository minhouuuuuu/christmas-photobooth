import { SAISON } from '@/config';

// x : départ, en % de la largeur. t : taille en px. d : durée de la chute, b : d'un balancement, r : avance au départ, en secondes. v : dérive du vent en px. a : angle, f : forme, o : opacité
type Petale = { x: number; t: number; d: number; b: number; r: number; v: number; a: number; f: 0 | 1 | 2; o: number };
// Placés à la main : un tirage au hasard fait des paquets et des trous. Les plus petits sont les plus lents, donc les plus loin. Les avances sont assez espacées pour qu'il n'en passe jamais plus de quelques-uns à la fois
const PLANS: Record<'fond' | 'devant', Petale[]> = {
  fond: [
    { x: 3, t: 15, d: 19, b: 3.1, r: 4, v: 60, a: 20, f: 0, o: 0.95 },
    { x: 15, t: 10, d: 27, b: 3.9, r: 19, v: 90, a: 140, f: 1, o: 0.8 },
    { x: 26, t: 17, d: 17, b: 2.8, r: 11, v: 70, a: 250, f: 2, o: 0.95 },
    { x: 38, t: 12, d: 24, b: 3.6, r: 2, v: 110, a: 80, f: 0, o: 0.85 },
    { x: 47, t: 14, d: 21, b: 3.3, r: 15, v: 80, a: 310, f: 1, o: 0.9 },
    { x: 72, t: 10, d: 28, b: 4.1, r: 9, v: 60, a: 190, f: 2, o: 0.8 },
    { x: 91, t: 15, d: 20, b: 3.2, r: 13, v: 30, a: 45, f: 0, o: 0.9 },
  ],
  devant: [
    { x: 9, t: 18, d: 16, b: 2.9, r: 7, v: 40, a: 110, f: 1, o: 0.95 },
    { x: 60, t: 13, d: 20, b: 3.5, r: 16, v: 50, a: 280, f: 0, o: 0.9 },
    { x: 82, t: 16, d: 18, b: 3, r: 1, v: 36, a: 15, f: 2, o: 0.9 },
  ],
};
// trois contours : ouvert avec l'encoche du bout, replié sur le côté, presque de profil. Onglet en bas, là où il tenait à la fleur
const FORMES = [
  'M12 23C7 20 2.4 14.6 2.8 8.6 3.1 4 6.6 1.4 10.2 2 11 2.2 11.6 2.9 12 3.7 12.5 2.8 13.2 2 14.2 1.8 18 1.2 21.2 4.4 21.2 9 21.2 15 16.800 20.400 12 23Z',
  'M11 23C6.400 19.400 3.600 13.600 4.800 8 5.700 3.800 9 1.300 12.400 1.800 17.300 2.600 20.200 7 19.200 12.200 18.400 16.600 15.200 21 11 23Z',
  'M12 23C8.600 18.600 7 13.200 7.800 8 8.400 4.200 10.400 1.500 12.600 1.500 15.400 1.600 17.200 5.200 17 10 16.800 15 15 19.800 12 23Z',
];

/** Quelques pétales de pêcher, à l'accueil. `fond` passe derrière la cabine, `devant` seulement sous l'enseigne. Muets pour les lecteurs d'écran, transparents aux gestes, absents si on a demandé moins de mouvement. */
export function Petales({ plan, actif }: { plan: 'fond' | 'devant'; actif: boolean }) {
  if (SAISON !== 'tet') return null;
  return (
    <div aria-hidden className="petales" data-plan={plan} data-actif={actif}>
      {PLANS[plan].map((p) => (
        <span key={p.x} className="petale" style={{ '--x': `${p.x}%`, '--t': `${p.t}px`, '--duree': `${p.d}s`, '--balance': `${p.b}s`, '--retard': `${-p.r}s`, '--vent': `${p.v}px`, '--a': `${p.a}deg`, '--o': p.o } as React.CSSProperties}>
          <svg viewBox="0 0 24 24">
            <path d={FORMES[p.f]} fill="#F3BCC6" />
            <path d="M12 23C9.200 20.600 7.800 17.600 8.400 15 10.400 16.200 13.600 16.200 15.400 14.800 16 17.600 14.600 20.800 12 23Z" fill="#D9758A" opacity=".55" />
            <path d="M12 21.500C11.600 16 11.700 11 12.300 6.500" fill="none" stroke="#FBE3E7" strokeWidth=".8" strokeLinecap="round" opacity=".8" />
          </svg>
        </span>
      ))}
    </div>
  );
}
