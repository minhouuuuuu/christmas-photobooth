import { Be_Vietnam_Pro, Old_Standard_TT, Pinyon_Script, Xanh_Mono } from 'next/font/google';

// Toutes ont le subset vietnamien. Vérifie-le avant d'en ajouter une.
const titre = Old_Standard_TT({ subsets: ['latin', 'vietnamese'], weight: '400', style: ['normal', 'italic'], variable: '--police-titre' });
const ui = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], weight: ['400', '500'], variable: '--police-ui' });
const enseigne = Pinyon_Script({ subsets: ['latin', 'vietnamese'], weight: '400', variable: '--police-enseigne' });
const tampon = Xanh_Mono({ subsets: ['latin', 'vietnamese'], weight: '400', variable: '--police-tampon', preload: false });

export const polices = [titre, ui, enseigne, tampon].map((p) => p.variable).join(' ');
