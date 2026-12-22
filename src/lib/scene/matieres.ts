// Fonds de matière, dessinés une fois à demi-taille puis agrandis : le même grain à l'écran et à l'export.
import { laque, papier, rideau, rng, tisser, type Ctx } from '@/lib/skins/skins';

/** `parPas` : le même dessin en tranches, pour ce qui se calcule point par point. */
type Matiere = { nom: [vi: string, fr: string, en: string]; clair: boolean; dessiner: (c: Ctx, w: number, h: number) => void; parPas?: (c: Ctx, w: number, h: number) => Generator<void, void> };
const velours = (couleur: string, seed = 5) => { const o = { plis: 4.2, seed, res: 1, couleur }; return { dessiner: (c: Ctx, w: number, h: number) => rideau(c, w, h + 14, o), parPas: (c: Ctx, w: number, h: number) => tisser(c, w, h + 14, o) }; };
const degrade = (arrets: [number, string][], dx = 0.35) => (c: Ctx, w: number, h: number) => {
  const g = c.createLinearGradient(w * dx, 0, w * (1 - dx), h); for (const [t, k] of arrets) g.addColorStop(t, k); c.fillStyle = g; c.fillRect(0, 0, w, h);
  // un grain léger : sans lui, un dégradé fait des marches une fois compressé par les réseaux
  const r = rng(9), t = document.createElement('canvas'); t.width = t.height = 128; const x = t.getContext('2d')!, d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = r() * 255; d.data[i + 3] = 15; } x.putImageData(d, 0, 0); c.fillStyle = c.createPattern(t, 'repeat')!; c.fillRect(0, 0, w, h);
};
/** Lumières de Noël hors foyer, sur une nuit de sapin. */
const lumieres = (c: Ctx, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16261F'); g.addColorStop(1, '#0E1814'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rng(21);
  for (let i = 0; i < 90; i++) { const R = w * (0.012 + r() * r() * 0.075), x = r() * w, y = r() * h, [a, b, k] = [[255, 205, 120], [255, 170, 92], [238, 92, 74], [255, 232, 190]][Math.floor(r() * 4)], o = 0.1 + r() * 0.3, f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, `rgba(${a},${b},${k},${o * 0.7})`); f.addColorStop(0.82, `rgba(${a},${b},${k},${o})`); f.addColorStop(1, `rgba(${a},${b},${k},0)`); c.fillStyle = f; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); }
};

const M = {
  velours: { nom: ['Nhung đỏ', 'Velours rouge', 'Red velvet'], clair: false, ...velours('#9A2F22') },
  'velours-hong': { nom: ['Nhung hồng', 'Velours rose', 'Pink velvet'], clair: false, ...velours('#C9707C', 8) },
  'velours-xanh': { nom: ['Nhung xanh lá', 'Velours vert', 'Green velvet'], clair: false, ...velours('#2F5A41', 12) },
  'velours-lam': { nom: ['Nhung xanh lam', 'Velours bleu', 'Blue velvet'], clair: false, ...velours('#2B4C86', 3) },
  'den-dem': { nom: ['Đèn đêm', 'Lumières de nuit', 'Night lights'], clair: false, dessiner: lumieres },
  'hoang-hon': { nom: ['Hoàng hôn', 'Crépuscule', 'Sunset'], clair: false, dessiner: degrade([[0, '#3B4A78'], [0.45, '#B77A8C'], [0.75, '#E9A27C'], [1, '#F2C78F']]) },
  'suong-mai': { nom: ['Sương mai', 'Brume du matin', 'Morning mist'], clair: true, dessiner: degrade([[0, '#C9D9E6'], [0.5, '#EFE3E4'], [1, '#F3D9CE']]) },
  laque: { nom: ['Sơn mài', 'Laque', 'Lacquer'], clair: false, dessiner: (c, w, h) => laque(c, w, h, { seed: 4 }) },
  papier: { nom: ['Giấy', 'Papier', 'Paper'], clair: true, dessiner: (c, w, h) => papier(c, w, h, { teinte: '#EFE9D8', seed: 4 }) },
} satisfies Record<string, Matiere>;
export type MatiereId = keyof typeof M;
export const MATIERES: Record<MatiereId, Matiere> = M;
export const FONDS_MATIERE = Object.keys(M) as [MatiereId, ...MatiereId[]];
