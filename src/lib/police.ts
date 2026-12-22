import type { PoliceTexte } from './scene/schema';

type Variable = '--police-titre' | '--police-enseigne' | '--police-tampon' | '--police-ui' | '--police-windsong' | '--police-dancing' | '--police-patrick' | '--police-yeseva';
/** Nom réel d'une police next/font, utilisable dans un canvas. */
export const famille = (v: Variable) => getComputedStyle(document.documentElement).getPropertyValue(v).split(',')[0].trim().replace(/^["']|["']$/g, '');

export const TEXTES: Record<PoliceTexte, { nom: string; variable: Variable; style?: 'italic'; graisse?: number }> = {
  pinyon: { nom: 'Pinyon Script', variable: '--police-enseigne' }, windsong: { nom: 'WindSong', variable: '--police-windsong', graisse: 500 }, dancing: { nom: 'Dancing Script', variable: '--police-dancing', graisse: 500 },
  patrick: { nom: 'Patrick Hand', variable: '--police-patrick' }, yeseva: { nom: 'Yeseva One', variable: '--police-yeseva' }, standard: { nom: 'Old Standard', variable: '--police-titre', style: 'italic' }, xanh: { nom: 'Xanh Mono', variable: '--police-tampon' },
};
export const fonte = (p: PoliceTexte, taille: number) => { const t = TEXTES[p]; return `${t.style ?? 'normal'} ${t.graisse ?? 400} ${taille}px "${famille(t.variable)}"`; };
