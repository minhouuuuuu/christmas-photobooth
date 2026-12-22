import decoupes from '@/lib/paintings/decoupes.json';
import { ORNEMENTS } from './cadres';
import tailles from './stickers.json';

type DecoupeId = keyof typeof tailles;
export const DECOUPES = decoupes.map((d) => ({ id: d.id as DecoupeId, nom: d.nom, tableau: d.tableau }));
export const STICKER_IDS = [...DECOUPES.map((d) => d.id as string), ...Object.keys(ORNEMENTS)];
export const estDecoupe = (id: string): id is DecoupeId => id in tailles;
export const ratioSticker = (id: string) => { const [w, h] = estDecoupe(id) ? tailles[id] : ORNEMENTS[id] ? [ORNEMENTS[id].w, ORNEMENTS[id].h] : [1, 1]; return h / w; };
