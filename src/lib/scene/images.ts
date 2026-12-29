/** Images ready to draw, shared by all scenes. Keys: `s:` sticker, `t:` painting, `f:` imported background. */
export type Image_ = HTMLImageElement | HTMLCanvasElement;
export const images = new Map<string, Image_>();
