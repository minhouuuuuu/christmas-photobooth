/** Images prêtes à dessiner, partagées par toutes les scènes. Clés : `s:` sticker, `t:` tableau, `f:` fond importé. */
export type Image_ = HTMLImageElement | HTMLCanvasElement;
export const images = new Map<string, Image_>();
