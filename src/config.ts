export const APP_NAME = 'Christmas Photobooth';
export const CREDIT = { nom: 'Nguyen Minh', url: 'https://nguyen-minh.dev' } as const;
export const INSTAGRAM = { profil: 'https://www.instagram.com/nguyen__minh/', message: 'https://ig.me/m/nguyen__minh' } as const;
/** Où mènent les boutons de la présentation. */
export const LIENS = { portfolio: { vi: CREDIT.url, en: CREDIT.url, fr: `${CREDIT.url}/fr` }, linkedin: 'https://www.linkedin.com/in/nguyen-minh-dev', github: 'https://github.com/minhouuuuuu', instagram: INSTAGRAM.profil } as const;

/** Habillage de saison. `null` retire guirlandes et couronne partout. */
export const SAISON: 'noel' | null = 'noel';
