import { Dancing_Script, Patrick_Hand, WindSong, Yeseva_One } from 'next/font/google';

// Écritures décoratives : déclarées ici, téléchargées seulement quand on s'en sert.
const windsong = WindSong({ subsets: ['latin', 'vietnamese'], weight: '500', variable: '--police-windsong', preload: false });
const dancing = Dancing_Script({ subsets: ['latin', 'vietnamese'], weight: '500', variable: '--police-dancing', preload: false });
const patrick = Patrick_Hand({ subsets: ['latin', 'vietnamese'], weight: '400', variable: '--police-patrick', preload: false });
const yeseva = Yeseva_One({ subsets: ['latin', 'vietnamese'], weight: '400', variable: '--police-yeseva', preload: false });

export const policesTexte = [windsong, dancing, patrick, yeseva].map((p) => p.variable).join(' ');
