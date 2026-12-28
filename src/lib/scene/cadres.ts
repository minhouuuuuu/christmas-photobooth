// Un cadre est une donnée : papier, bord, liseré des photos, ornements, légende. Tout est dessiné en unités d'impression.
import { alpha, bordDentele, dahlia, guirlande, laque, mix, PALETTE, papier, rng, type Ctx } from '@/lib/skins/skins';
import { deSaison, type Saison } from '@/config';
import { CADRES_TET, ORNEMENTS_TET } from './cadres-tet';
import { emplacements, FORMES, type FormeId } from './formats';

export type Boite = { x: number; y: number; w: number; h: number };
export type Zone = { w: number; h: number; photos: Boite[]; bas: number; marge: number; colonnes: number };
export type Cadre = {
  nom: [vi: string, fr: string, en: string]; saison?: Saison;
  papier: (c: Ctx, z: Zone) => void;
  bord?: (z: Zone) => Path2D;
  dessus?: (c: Ctx, z: Zone) => void;
  /** `y` : part de la marge basse. `retrait` : largeur laissée aux ornements des coins, en unités d'impression. */
  legende: { couleur: string; taille?: number; graisse?: number; x?: number; y?: number; retrait?: number };
};

const uni = (couleur: string) => (c: Ctx, z: Zone) => { c.fillStyle = couleur; c.fillRect(0, 0, z.w, z.h); };
const lisere = (c: Ctx, z: Zone, couleur: string, e: number, ecart = 0) => { c.strokeStyle = couleur; c.lineWidth = e; for (const p of z.photos) c.strokeRect(p.x - ecart - e / 2, p.y - ecart - e / 2, p.w + 2 * ecart + e, p.h + 2 * ecart + e); };

/** Rameau de sapin, du pied vers la pointe, avec quelques baies. */
export function rameau(c: Ctx, x: number, y: number, long: number, angle: number, seed = 1, baies = 3) {
  const r = rng(seed); c.save(); c.translate(x, y); c.rotate(angle); c.lineCap = 'round';
  const tige = (L: number, larg: number, n: number) => {
    c.strokeStyle = '#4B3A28'; c.lineWidth = larg; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.5, -L * 0.06, L, 0); c.stroke();
    for (let i = 0; i < n; i++) {
      const t = i / n, px = L * (0.04 + t * 0.96), py = -4 * L * 0.03 * t * (1 - t), s = i % 2 ? 1 : -1, l = L * 0.2 * (1 - t * 0.55) * (0.8 + r() * 0.4), a = s * (0.62 + r() * 0.35);
      c.strokeStyle = mix(PALETTE.sapin, r() > 0.45 ? '#8FA36B' : '#14240F', r() * 0.55); c.lineWidth = larg * 0.6; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); c.stroke();
    }
  };
  tige(long, long * 0.018, 110);
  for (const [t, a, k] of [[0.16, 0.6, 0.52], [0.24, -0.62, 0.5], [0.46, 0.55, 0.38], [0.54, -0.55, 0.36]]) { c.save(); c.translate(long * t, -long * 0.03 * 4 * t * (1 - t)); c.rotate(a); tige(long * k, long * 0.013, 64); c.restore(); }
  for (let i = 0; i < baies; i++) { const bx = long * (0.07 + r() * 0.16), by = (r() - 0.5) * long * 0.13, q = long * 0.026; baie(c, bx, by, q); }
  c.restore();
}
function baie(c: Ctx, x: number, y: number, q: number) { const g = c.createRadialGradient(x - q * 0.3, y - q * 0.4, 0, x, y, q); g.addColorStop(0, '#F0937C'); g.addColorStop(0.5, PALETTE.dahlia); g.addColorStop(1, '#4E120C'); c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
function fleur(c: Ctx, x: number, y: number, R: number, couleur?: string) { c.save(); c.translate(x, y); c.shadowColor = 'rgba(38,40,29,.4)'; c.shadowBlur = R * 0.16; c.shadowOffsetY = R * 0.08; c.fillStyle = '#4E120C'; c.beginPath(); c.arc(0, 0, R * 0.8, 0, 7); c.fill(); c.shadowColor = 'transparent'; dahlia(c, R, couleur ? { couleur, sombre: mix(couleur, '#26281D', 0.6), clair: mix(couleur, '#FFFFFF', 0.5) } : {}); c.restore(); }

/** Filet de sucre glace : une vague régulière, avec son relief. */
function glacage(c: Ctx, b: Boite, pas: number, e: number) {
  const trait = (dx: number, dy: number, coul: string, l: number) => {
    c.strokeStyle = coul; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    const cote = (x1: number, y1: number, x2: number, y2: number, nx: number, ny: number, debut: boolean) => { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.round(L / pas); if (debut) c.moveTo(x1 + dx, y1 + dy); for (let i = 0; i < n; i++) { const m = (i + 0.5) / n, f = (i + 1) / n; c.quadraticCurveTo(x1 + (x2 - x1) * m + nx * e + dx, y1 + (y2 - y1) * m + ny * e + dy, x1 + (x2 - x1) * f + dx, y1 + (y2 - y1) * f + dy); } };
    const { x, y, w, h } = b; cote(x, y, x + w, y, 0, -1, true); cote(x + w, y, x + w, y + h, 1, 0, false); cote(x + w, y + h, x, y + h, 0, 1, false); cote(x, y + h, x, y, -1, 0, false); c.stroke();
  };
  trait(2, 5, 'rgba(60,30,12,.45)', 13); trait(0, 0, '#F4EFE4', 12); trait(-1, -2, '#FFFFFF', 5);
}
function berlingot(c: Ctx, x: number, y: number, R: number) {
  c.save(); c.translate(x, y); c.shadowColor = 'rgba(50,24,10,.5)'; c.shadowBlur = 8; c.shadowOffsetY = 4; c.fillStyle = '#F7F2E8'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = PALETTE.dahlia;
  for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(R * 0.62, -R * 0.05, R * 0.98, -R * 0.12); c.arc(0, 0, R, -0.12, 0.42); c.quadraticCurveTo(R * 0.5, R * 0.34, 0, 0); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-R * 0.35, -R * 0.45, R * 0.28, R * 0.14, -0.7, 0, 7); c.fill(); c.restore();
}
function houx(c: Ctx, x: number, y: number, R: number, angle: number) {
  c.save(); c.translate(x, y); c.rotate(angle);
  for (const [a, k] of [[-0.55, 1], [0.55, 1], [0, 0.82]]) {
    c.save(); c.rotate(a); const L = R * 1.5 * k, l = R * 0.42 * k; c.beginPath(); c.moveTo(0, 0);
    const n = 4; for (let i = 0; i < n; i++) { const t = (i + 1) / n, e = Math.sin(Math.PI * Math.min(0.94, t)) * l; c.quadraticCurveTo(L * (t - 0.13), -e * 0.42, L * t, i === n - 1 ? 0 : -e - l * 0.22); }
    for (let i = n - 1; i >= 0; i--) { const t = i / n, e = Math.sin(Math.PI * t) * l; c.quadraticCurveTo(L * (t + 0.13), e * 0.42, L * t, i ? e + l * 0.22 : 0); }
    const g = c.createLinearGradient(0, -l, L, l); g.addColorStop(0, '#3F5F3A'); g.addColorStop(1, '#223A24'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(217,220,200,.55)'; c.lineWidth = R * 0.03; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.92, 0); c.stroke(); c.restore();
  }
  for (const [bx, by] of [[-0.02, -0.16], [0.16, 0.05], [-0.12, 0.12]]) baie(c, bx * R, by * R, R * 0.17); c.restore();
}

/** Mailles de laine. `teinte` donne la couleur de la maille (colonne, rang). */
function tricot(c: Ctx, w: number, h: number, m: number, teinte: (i: number, j: number) => string) {
  const r = rng(6), hm = m * 0.82, nx = Math.ceil(w / m), ny = Math.ceil(h / hm) + 1; c.lineCap = 'round';
  c.fillStyle = mix(teinte(0, 0), '#26140F', 0.55); c.fillRect(0, 0, w, h);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * m + m / 2, y = j * hm, t = mix(teinte(i, j), r() > 0.5 ? '#FFFFFF' : '#26140F', r() * 0.09);
    for (const s of [-1, 1]) { c.strokeStyle = t; c.lineWidth = m * 0.4; c.beginPath(); c.moveTo(x + s * m * 0.29, y - hm * 0.36); c.lineTo(x + s * m * 0.1, y + hm * 0.42); c.stroke(); c.strokeStyle = alpha('#FFFFFF', 0.13); c.lineWidth = m * 0.09; c.beginPath(); c.moveTo(x + s * m * 0.33, y - hm * 0.3); c.lineTo(x + s * m * 0.16, y + hm * 0.3); c.stroke(); }
  }
}
const MOTIF = ['X.......', '.X.....X', '..X...X.', 'X..X.X..', '.X..X..X', 'X..X.X..', '..X...X.', '.X.....X'];

export const CADRES = {
  ...CADRES_TET,
  trang: { nom: ['Trắng', 'Blanc', 'White'], papier: uni('#FBFBF6'), legende: { couleur: PALETTE.encre } },
  'vong-la-thong': {
    nom: ['Vòng lá thông', 'Branches de sapin', 'Pine branches'], saison: 'noel', papier: (c, z) => papier(c, z.w, z.h, { teinte: '#F7F4E8', seed: 7, age: 0.12 }),
    dessus(c, z) {
      lisere(c, z, alpha(PALETTE.feuillage, 0.75), 4, 8);
      c.save(); c.shadowColor = 'rgba(38,40,29,.35)'; c.shadowBlur = 12; c.shadowOffsetY = 6;
      rameau(c, 10, 34, 400, 0.12, 3, 4); rameau(c, 30, 8, 420, 1.42, 5, 3); rameau(c, z.w - 10, z.h - 40, 390, Math.PI - 0.02, 8, 4); rameau(c, z.w - 34, z.h - 12, 440, -1.7, 9, 3); c.restore();
      fleur(c, 66, 62, 74); fleur(c, 150, 118, 44, '#C4552F'); fleur(c, z.w - 66, z.h - 66, 82); fleur(c, z.w - 166, z.h - 104, 46, '#C4552F');
    },
    legende: { couleur: PALETTE.feuillage, x: 0.43, y: 0.42, retrait: 330 },
  },
  'day-den': {
    nom: ['Dây đèn', 'Guirlande', 'Fairy lights'], saison: 'noel', papier: (c, z) => laque(c, z.w, z.h, { base: '#34402B', seed: 14 }),
    dessus(c, z) {
      lisere(c, z, '#B79A5B', 5);
      const rangs = [...new Set(z.photos.map((p) => p.y))];
      c.save(); rangs.forEach((y, i) => { c.save(); c.translate(0, y - 18); c.scale(3.4, 3.4); guirlande(c, [[-6, 0], [z.w / 6.8, -2], [z.w / 3.4 + 6, 0]], { par: 5, fleche: 13, seed: 3 + i }); c.restore(); }); c.restore();
    },
    legende: { couleur: '#FFE2A6' },
  },
  'banh-gung': {
    nom: ['Bánh gừng', 'Pain d’épices', 'Gingerbread'], saison: 'noel',
    papier(c, z) { c.fillStyle = '#9A6233'; c.fillRect(0, 0, z.w, z.h); const r = rng(12); for (let i = 0; i < (z.w * z.h) / 700; i++) { c.fillStyle = r() > 0.5 ? `rgba(70,36,12,${0.05 + r() * 0.12})` : `rgba(255,214,150,${0.04 + r() * 0.08})`; c.beginPath(); c.arc(r() * z.w, r() * z.h, 1 + r() * 5, 0, 7); c.fill(); } const g = c.createLinearGradient(0, 0, z.w, 0); g.addColorStop(0, 'rgba(60,28,8,.35)'); g.addColorStop(0.08, 'rgba(60,28,8,0)'); g.addColorStop(0.92, 'rgba(60,28,8,0)'); g.addColorStop(1, 'rgba(60,28,8,.35)'); c.fillStyle = g; c.fillRect(0, 0, z.w, z.h); },
    dessus(c, z) {
      for (const p of z.photos) { c.strokeStyle = '#F4EFE4'; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeRect(p.x, p.y, p.w, p.h); }
      glacage(c, { x: 30, y: 30, w: z.w - 60, h: z.h - 60 }, 44, 26);
      for (const [x, y] of [[72, 72], [z.w - 72, 72]]) berlingot(c, x, y, 54);
      const y = z.h - z.bas * 0.5; berlingot(c, 116, y, 50); berlingot(c, z.w - 116, y, 50);
    },
    legende: { couleur: '#FFF8EA', graisse: 600, retrait: 330 },
  },
  'len-dan': {
    nom: ['Len đan', 'Tricot', 'Knitwear'], saison: 'noel',
    papier(c, z) {
      const m = 30, hm = m * 0.82, bas = Math.floor((z.h - z.bas) / hm) + 1, fin = Math.floor(z.h / hm), rangs = z.bas < 220 ? 1 : 2;      // marge basse étroite : un seul rang clair, la légende reste sur le rouge
      tricot(c, z.w, z.h, m, (i, j) => { if (j >= bas && j < bas + rangs) return '#E9E5D6'; if (j >= fin - rangs && j < fin) return '#E9E5D6'; const cote = i < 2 || i >= Math.ceil(z.w / m) - 2; return cote && MOTIF[j % 8][i < 2 ? i : 7 - (Math.ceil(z.w / m) - 1 - i)] === 'X' ? '#E9E5D6' : '#8E2C22'; });
    },
    dessus(c, z) { lisere(c, z, '#E9E5D6', 10); },
    legende: { couleur: '#FBF7EA', graisse: 600 },
  },
  'dem-tuyet': {
    nom: ['Đêm tuyết', 'Nuit de neige', 'Snowy night'], saison: 'noel',
    papier(c, z) { const g = c.createLinearGradient(0, 0, 0, z.h); g.addColorStop(0, '#1E3344'); g.addColorStop(1, '#3E6079'); c.fillStyle = g; c.fillRect(0, 0, z.w, z.h); },
    dessus(c, z) {
      const r = rng(23);
      z.photos.forEach((p) => {              // congère posée au bas de chaque photo
        for (const [d, coul] of [[0, 'rgba(180,199,212,.95)'], [16, '#F3F5EC']] as const) { c.save(); c.beginPath(); c.rect(p.x - 14, p.y, p.w + 28, p.h + 14); c.clip(); c.fillStyle = coul; c.beginPath(); c.moveTo(p.x - 14, p.y + p.h + 14); let x = p.x - 14; c.lineTo(x, p.y + p.h - 44 + d); while (x < p.x + p.w + 14) { const l = 130 + r() * 190, a = 22 + r() * 56; c.quadraticCurveTo(x + l / 2, p.y + p.h - 30 - a + d, Math.min(p.x + p.w + 14, x + l), p.y + p.h - 34 + d + r() * 14); x += l; } c.lineTo(p.x + p.w + 14, p.y + p.h + 14); c.fill(); c.restore(); }
      });
      for (let i = 0; i < (z.w * z.h) / 15000; i++) { const x = r() * z.w, y = r() * z.h, R = 2 + r() ** 3 * 12; const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; const p = z.photos.find((q) => x > q.x + q.w * 0.16 && x < q.x + q.w * 0.84 && y > q.y + q.h * 0.08 && y < q.y + q.h * 0.8); if (!p) { c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); } }
    },
    legende: { couleur: '#F3F5EC' },
  },
  'thiep-cu': {
    nom: ['Thiệp Noel cũ', 'Carte ancienne', 'Vintage card'], saison: 'noel', bord: (z) => bordDentele(z.w, z.h, { pas: 40, creux: 8 }),
    papier: (c, z) => papier(c, z.w, z.h, { teinte: '#EFE3C4', seed: 31, age: 0.5 }),
    dessus(c, z) {
      c.strokeStyle = PALETTE.dahlia; c.lineWidth = 7; c.strokeRect(34, 34, z.w - 68, z.h - 68); c.strokeStyle = '#3F5F3A'; c.lineWidth = 3; c.strokeRect(47, 47, z.w - 94, z.h - 94); lisere(c, z, '#6B4A32', 3);
      houx(c, 66, 66, 96, 0.78); houx(c, z.w - 66, 66, 96, Math.PI - 0.78); houx(c, 74, z.h - 74, 88, -0.6); houx(c, z.w - 74, z.h - 74, 88, Math.PI + 0.6);
    },
    legende: { couleur: '#5A2418', y: 0.46, retrait: 330 },
  },
} satisfies Record<string, Cadre>;
export type CadreId = keyof typeof CADRES;
export const CADRE_IDS = Object.keys(CADRES) as CadreId[];
/** Ceux qu'on propose : la saison d'abord, le blanc à la fin. */
export const CADRES_VUS: CadreId[] = [...CADRE_IDS.filter((id) => id !== 'trang' && deSaison(CADRES[id])), 'trang'];
export const cadre = (id: CadreId): Cadre => CADRES[id];
export function zoneDe(format: FormeId): Zone { const f = FORMES[format]; return { w: f.w, h: f.h, photos: emplacements(format), bas: f.bas, marge: f.marge, colonnes: f.colonnes }; }

/** Les stickers en plusieurs couleurs. */
export type Ornement = { saison?: Saison; nom: [vi: string, fr: string, en: string]; w: number; h: number; dessiner: (c: Ctx) => void };
export const ORNEMENTS: Record<string, Ornement> = {
  ...ORNEMENTS_TET,
  'day-den': { saison: 'noel', nom: ['Dây đèn', 'Guirlande lumineuse', 'String lights'], w: 1600, h: 270, dessiner: (c) => { c.scale(4, 4); guirlande(c, [[0, 4], [133, 6], [266, 6], [400, 4]], { par: 5, fleche: 15, seed: 8 }); } },
};
export const ORNEMENTS_VUS = Object.keys(ORNEMENTS).filter((id) => deSaison(ORNEMENTS[id]));
