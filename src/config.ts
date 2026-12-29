export type Saison = 'tet' | 'noel';
/** L'habillage en cours : cabine, cadres, stickers, fonds, légende. Le reste du catalogue garde les deux saisons, on revient à Noël en changeant ce mot. */
export const SAISON = 'tet' as Saison;
/** Vrai pour ce qui sert toute l'année et pour ce qui est de la saison en cours. */
export const deSaison = (x: { saison?: Saison }) => !x.saison || x.saison === SAISON;
export const APP_NAME = { tet: 'Tết Photobooth', noel: 'Christmas Photobooth' }[SAISON];
/** Début du nom des fichiers enregistrés. */
export const FICHIER = { tet: 'tet-photobooth', noel: 'christmas-photobooth' }[SAISON];
/** La musique de la séance : le morceau, ses paroles, et le choix d'un fichier à soi. Retirée le 29 décembre 2026 par Minh, parce que le morceau parle de Noël. Pour la remettre : `true` ici, et enlever l'extrait et les paroles de `.vercelignore`. */
export const MUSIQUE: boolean = false;
export const CREDIT = { nom: 'Nguyen Minh', url: 'https://nguyen-minh.dev' } as const;
export const INSTAGRAM = { profil: 'https://www.instagram.com/nguyen__minh/', message: 'https://ig.me/m/nguyen__minh' } as const;
/** Où mènent les boutons de la présentation. */
export const LIENS = { portfolio: { vi: CREDIT.url, en: CREDIT.url, fr: `${CREDIT.url}/fr` }, linkedin: 'https://www.linkedin.com/in/nguyen-minh-dev', github: 'https://github.com/minhouuuuuu', instagram: INSTAGRAM.profil } as const;
