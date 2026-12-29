export type Season = 'tet' | 'christmas';
/** The current dressing: booth, frames, stickers, backgrounds, caption. The rest of the catalogue keeps both seasons, going back to Christmas means changing this word. */
export const SEASON = 'tet' as Season;
/** True for what serves all year round and for what belongs to the current season. */
export const inSeason = (x: { season?: Season }) => !x.season || x.season === SEASON;
export const APP_NAME = { tet: 'Tết Photobooth', christmas: 'Christmas Photobooth' }[SEASON];
/** Start of the names of saved files. */
export const FILE_NAME = { tet: 'tet-photobooth', christmas: 'christmas-photobooth' }[SEASON];
/** The music of the session: the song, its lyrics, and picking one's own file. When `false`, the session keeps its eight timed poses and nothing else changes. */
export const MUSIC: boolean = true;
export const CREDIT = { name: 'Nguyen Minh', url: 'https://nguyen-minh.dev' } as const;
export const INSTAGRAM = { profile: 'https://www.instagram.com/nguyen__minh/', message: 'https://ig.me/m/nguyen__minh' } as const;
/** Where the buttons of the about page lead. */
export const LINKS = { portfolio: { vi: CREDIT.url, en: CREDIT.url, fr: `${CREDIT.url}/fr` }, linkedin: 'https://www.linkedin.com/in/nguyen-minh-dev', github: 'https://github.com/minhouuuuuu', instagram: INSTAGRAM.profile } as const;
