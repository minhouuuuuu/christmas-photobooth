// Les cadres et les ornements du Tết. Même principe que cadres.ts : une donnée par cadre, tout en unités d'impression.
import { branche, petale } from '@/lib/skins/fleurs';
import { alpha, laque, mix, rng, toile, type Ctx } from '@/lib/skins/skins';
import { lampion } from '@/lib/skins/tet';
import { ecriture } from '@/lib/police';
import type { Cadre, Ornement, Zone } from './cadres';

const SON = '#B3321F', DIEU = '#A3281E', HOE = '#D9A033', DIEP = '#F4EBD6', CHAM = '#2C4460', THAN = '#2A1D17', OR = '#DDB062';
const poser = (c: Ctx, x: number, y: number, a: number, faire: () => void) => { c.save(); c.translate(x, y); c.rotate(a); faire(); c.restore(); };
const filet = (c: Ctx, z: Zone, couleur: string, e: number, ecart = 0) => { c.strokeStyle = couleur; c.lineWidth = e; c.lineJoin = 'miter'; for (const p of z.photos) c.strokeRect(p.x - ecart - e / 2, p.y - ecart - e / 2, p.w + 2 * ecart + e, p.h + 2 * ecart + e); };
const couche = (z: Zone) => z.w > z.h * 1.5;
/** Tout le dessin porte une seule ombre : posée pièce par pièce, elle salirait chaque pétale. La boîte est en unités du cadre. */
function relief(c: Ctx, x: number, y: number, w: number, h: number, dessin: (c: Ctx) => void) {
  const m = c.getTransform(), e = Math.hypot(m.a, m.b), [cv, k] = toile(Math.ceil(w * e), Math.ceil(h * e)); k.scale(cv.width / w, cv.height / h); k.translate(-x, -y); dessin(k);
  c.save(); c.shadowColor = 'rgba(42,20,14,.38)'; c.shadowBlur = 16 * e; c.shadowOffsetX = -3 * e; c.shadowOffsetY = 9 * e; c.drawImage(cv, x, y, w, h); c.restore();
}

/** Giấy điệp : la colle et la poudre de coquillage passées au balai d'aiguilles de pin. De courtes stries qui se croisent à peine, quelques éclats de nacre. */
function giayDiep(c: Ctx, z: Zone, teinte: string, seed: number, force = 1) {
  const r = rng(seed); c.fillStyle = teinte; c.fillRect(0, 0, z.w, z.h); c.lineCap = 'round';
  for (let i = 0; i < (z.w * z.h) / 4200; i++) { const x = r() * z.w, y = r() * z.h, l = 60 + r() ** 2 * 260, p = (r() - 0.5) * 0.14 * l; c.strokeStyle = r() < 0.6 ? alpha('#FFFFFF', (0.05 + r() * 0.16) * force) : alpha('#8A5A2A', (0.015 + r() * 0.035) * force); c.lineWidth = 1.5 + r() * 4; c.beginPath(); c.moveTo(x - l / 2, y); c.quadraticCurveTo(x, y + p, x + l / 2, y + p * 0.6); c.stroke(); }
  for (let i = 0; i < (z.w * z.h) / 5200; i++) { const x = r() * z.w, y = r() * z.h, q = 1.5 + r() * 4; c.fillStyle = r() < 0.7 ? alpha('#FFFFFF', 0.75 * force) : alpha('#C9A46A', 0.4 * force); c.beginPath(); c.moveTo(x - q, y); c.lineTo(x - q * 0.1, y - q * (0.4 + r() * 0.5)); c.lineTo(x + q, y + q * 0.1); c.lineTo(x + q * 0.2, y + q * 0.6); c.fill(); }
}
/** Papier rouge, avec sa fibre et, si on veut, des paillettes d'or éparses. */
function giayDieu(c: Ctx, x: number, y: number, w: number, h: number, { teinte = DIEU, seed = 5, vang = 0 }: { teinte?: string; seed?: number; vang?: number } = {}) {
  const r = rng(seed); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = teinte; c.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 420; i++) { const a = r() * 6.28, l = 5 + r() * 16, u = x + r() * w, v = y + r() * h; c.strokeStyle = r() < 0.5 ? alpha('#E8846A', 0.13) : alpha('#4E0F0A', 0.15); c.lineWidth = 1.3; c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u + Math.cos(a) * l, v + Math.sin(a) * l, u + Math.cos(a + 0.7) * l * 1.6, v + Math.sin(a + 0.7) * l * 1.6); c.stroke(); }
  for (let i = 0; i < ((w * h) / 2600) * vang; i++) { const u = x + r() * w, v = y + r() * h, q = 1.6 + r() ** 3 * 7; c.save(); c.translate(u, v); c.rotate(r() * 3); c.fillStyle = mix(OR, r() < 0.5 ? '#FBE3A8' : '#9A6A22', r() * 0.6); c.fillRect(-q, -q * 0.6, q * 2, q * (0.8 + r() * 0.6)); c.restore(); }
  c.restore();
}
/** Fleur de mai au trait, comme dorée à chaud : cinq pétales ronds et pleins. Une encoche au bout en ferait une fleur de cerisier. */
function fleurDoree(c: Ctx, R: number, e: number, tour = 0) {
  c.save(); c.rotate(tour); c.strokeStyle = c.fillStyle = OR; c.lineWidth = e; c.lineJoin = c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-R * 0.08, -R * 0.24); c.bezierCurveTo(-R * 0.62, -R * 0.42, -R * 0.62, -R, 0, -R); c.bezierCurveTo(R * 0.62, -R, R * 0.62, -R * 0.42, R * 0.08, -R * 0.24); c.stroke(); c.rotate((2 * Math.PI) / 5); }
  const n = R > 45 ? 15 : 5; c.lineWidth = n > 5 ? e * 0.55 : e;
  for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n + Math.PI / 10, l = R * (n > 5 && i % 2 ? 0.36 : 0.48), x = Math.cos(a), y = Math.sin(a); c.beginPath(); c.moveTo(x * R * 0.14, y * R * 0.14); c.lineTo(x * l, y * l); c.stroke(); c.beginPath(); c.arc(x * l, y * l, e * 0.8, 0, 7); c.fill(); }
  c.beginPath(); c.arc(0, 0, R * 0.09, 0, 7); c.fill(); c.restore();
}

/** Lá dong cuite, tirant sur l'olive. La côte passe sous un lien, jamais sous la légende. */
function laDong(c: Ctx, z: Zone) {
  const r = rng(21), l = z.w, pente = 0.72 * Math.min(l, 1500), g = c.createLinearGradient(0, 0, l, z.h * 0.3); g.addColorStop(0, '#6B7840'); g.addColorStop(0.5, '#59683A'); g.addColorStop(1, '#46552D'); c.fillStyle = g; c.fillRect(0, 0, l, z.h);
  for (let i = 0; i < (z.w * z.h) / 210000; i++) { const x = r() * l, y = r() * z.h, q = 120 + r() * 260, t = c.createRadialGradient(x, y, 0, x, y, q), clair = r() < 0.5; t.addColorStop(0, clair ? 'rgba(168,160,82,.26)' : 'rgba(44,56,26,.3)'); t.addColorStop(1, clair ? 'rgba(168,160,82,0)' : 'rgba(44,56,26,0)'); c.fillStyle = t; c.fillRect(x - q, y - q, 2 * q, 2 * q); }      // la cuisson marbre la feuille
  for (let y = -pente - 20; y < z.h + 40; y += 13) { const fort = r() < 0.13, d = r() * 8; c.strokeStyle = r() < 0.5 ? alpha('#C3C588', fort ? 0.34 : 0.13) : alpha('#27331A', fort ? 0.4 : 0.2); c.lineWidth = fort ? 3.6 : 1.7; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(l * 0.3, y + pente * 0.14, l * 0.7, y + pente * 0.5, l * 1.02, y + pente + d); c.stroke(); }
}
/** Un bánh chưng vu de dessus, de côté `q`, centré en 0,0 : feuilles repliées, liens deux par deux. */
function gateau(c: Ctx, q: number) {
  const m = q / 2, r = rng(4), t = c.getTransform(), k = Math.hypot(t.a, t.b); c.save(); c.shadowColor = 'rgba(18,24,8,.55)'; c.shadowBlur = 14 * k; c.shadowOffsetY = 6 * k; c.beginPath(); c.roundRect(-m, -m, q, q, q * 0.055); const g = c.createLinearGradient(m, -m, -m, m); g.addColorStop(0, '#A3AC5C'); g.addColorStop(1, '#75853F'); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent'; c.clip();
  for (let i = -26; i < 26; i++) { c.strokeStyle = i % 2 ? 'rgba(54,68,28,.28)' : 'rgba(226,224,160,.3)'; c.lineWidth = q * 0.007; c.beginPath(); c.moveTo(i * q * 0.04 - m, -m); c.lineTo(i * q * 0.04 + m * 0.4 + r() * 4, m); c.stroke(); }
  c.fillStyle = 'rgba(48,60,24,.3)'; c.beginPath(); c.moveTo(-m, -m); c.lineTo(m * 0.1, -m); c.lineTo(-m * 0.06, m); c.lineTo(-m, m); c.fill(); c.strokeStyle = 'rgba(42,54,20,.7)'; c.lineWidth = q * 0.012; c.beginPath(); c.moveTo(m * 0.1, -m); c.lineTo(-m * 0.06, m); c.stroke(); c.restore();
  const e = q * 0.05; [-0.36, 0.36].forEach((k, i) => { lat(c, -m, k * m, m, k * m, e, i + 3); }); [-0.36, 0.36].forEach((k, i) => lat(c, k * m, -m, k * m, m, e, i + 5));
}
/** Un lien de lạt : une lanière de bambou fendu, plate, avec son ombre sur la feuille. */
function lat(c: Ctx, x1: number, y1: number, x2: number, y2: number, e: number, seed: number) {
  const r = rng(seed), L = Math.hypot(x2 - x1, y2 - y1); poser(c, x1, y1, Math.atan2(y2 - y1, x2 - x1), () => {
    c.fillStyle = 'rgba(20,28,12,.38)'; c.fillRect(0, -e / 2 + 4, L, e + 3); const g = c.createLinearGradient(0, -e / 2, 0, e / 2); g.addColorStop(0, '#F1E2B0'); g.addColorStop(0.55, '#DCC488'); g.addColorStop(1, '#B99A5C'); c.fillStyle = g; c.fillRect(0, -e / 2, L, e);
    c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const y = (r() - 0.5) * e * 0.8; c.strokeStyle = r() < 0.5 ? 'rgba(255,250,222,.55)' : 'rgba(120,88,36,.35)'; c.beginPath(); c.moveTo(0, y); c.lineTo(L, y + (r() - 0.5) * 3); c.stroke(); }
    for (let x = 240 + r() * 400; x < L; x += 500 + r() * 500) { c.fillStyle = 'rgba(120,88,36,.4)'; c.fillRect(x, -e / 2, 3.5, e); }      // les nœuds du bambou
  });
}

// ---------- estampe : aplats posés sous un trait noir, un peu décalés comme au tirage à la planche ----------
const encrer = (c: Ctx, trace: string, fond: string | null, e = 5.4) => { const p = new Path2D(trace); if (fond) { c.save(); c.translate(1.6, 1.4); c.fillStyle = fond; c.fill(p); c.restore(); } c.strokeStyle = THAN; c.lineWidth = e; c.lineJoin = c.lineCap = 'round'; c.stroke(p); };
/** Une chèvre de l'année Mùi, qui mâchonne un brin de fleur. Boîte de 256 sur 206, sabots en bas. */
function de(c: Ctx) {
  encrer(c, 'M44 96C28 92 20 76 27 60C40 64 50 76 54 88', DIEP);
  for (const x of [84, 136]) { encrer(c, `M${x} 136L${x + 3} 198L${x + 18} 198L${x + 21} 136`, '#E2CFA6'); encrer(c, `M${x + 2} 185L${x + 3} 198L${x + 18} 198L${x + 19} 185Z`, CHAM); }
  encrer(c, 'M38 106C36 78 62 68 98 71C124 73 140 66 150 42L182 60C184 88 178 106 170 124L169 199L150 199L147 150C126 158 98 158 80 151L74 199L55 199L53 146C42 138 38 122 38 106Z', DIEP);
  encrer(c, 'M55 185L55 199L74 199L76 185Z', CHAM); encrer(c, 'M150 185L150 199L169 199L170 185Z', CHAM);
  for (const [x, y, s] of [[66, 98, 1], [96, 92, 1], [82, 122, 1], [114, 116, 1], [140, 100, 1], [64, 132, 0.7], [110, 140, 0.7], [138, 128, 0.7]]) { c.beginPath(); c.strokeStyle = SON; c.lineWidth = 4; for (let t = 0; t < 5.4; t += 0.3) { const q = (1.5 + t * 1.75) * s; c.lineTo(x + Math.cos(t + x) * q, y + Math.sin(t + x) * q); } c.stroke(); }      // la laine, en boucles
  encrer(c, 'M139 63C152 78 168 84 184 82L183 94C164 96 146 88 131 72Z', SON); encrer(c, 'M160 90C151 96 151 110 162 111C173 110 173 97 166 91Z', HOE, 4.4);
  encrer(c, 'M160 26C156 2 134 -6 114 6C132 8 142 18 147 34Z', CHAM); encrer(c, 'M172 24C174 6 160 -8 142 -8C156 0 160 10 161 24Z', CHAM);
  encrer(c, 'M192 68C195 82 190 94 181 101C183 89 179 80 175 71Z', DIEP);
  encrer(c, 'M146 48C143 30 158 20 175 24C192 28 207 42 215 53C220 62 212 71 201 70C187 69 176 76 164 71C152 66 148 58 146 48Z', DIEP);
  encrer(c, 'M155 40C140 34 126 39 118 50C132 58 147 56 157 49Z', '#E58A9B'); encrer(c, 'M172 43C177 36 187 37 192 45C185 50 177 50 172 43Z', '#FFFDF4', 4); c.fillStyle = THAN; c.beginPath(); c.arc(183, 43.5, 3.6, 0, 7); c.fill();
  c.lineWidth = 4; c.beginPath(); c.moveTo(203, 62); c.quadraticCurveTo(209, 63, 214, 60); c.moveTo(207, 51); c.lineTo(209, 53); c.stroke();
  encrer(c, 'M206 64C218 70 226 68 234 60', null, 5); encrer(c, 'M218 69C220 80 230 84 240 80C238 71 229 66 218 69Z', '#6F7F3C', 4.2); poser(c, 238, 50, 0.3, () => fleurPlate(c, 18, HOE, SON, 4.4));
}
function fleurPlate(c: Ctx, R: number, couleur: string, coeur: string, e: number) {
  for (let i = 0; i < 5; i++) { c.save(); c.rotate((i * 2 * Math.PI) / 5); encrer(c, `M0 ${-R * 0.1}C${-R * 0.72} ${-R * 0.4} ${-R * 0.56} ${-R * 1.04} 0 ${-R}C${R * 0.56} ${-R * 1.04} ${R * 0.72} ${-R * 0.4} 0 ${-R * 0.1}Z`, couleur, e); c.restore(); }
  c.fillStyle = coeur; c.beginPath(); c.arc(0, 0, R * 0.27, 0, 7); c.fill(); c.strokeStyle = THAN; c.lineWidth = e; c.stroke();
}

export const CADRES_TET = {
  'hoa-dao': {
    nom: ['Cành đào', 'Branche de pêcher', 'Peach branch'], saison: 'tet', papier: (c, z) => giayDiep(c, z, DIEP, 7),
    dessus(c, z) {
      filet(c, z, alpha('#8A4A3A', 0.55), 3, 9);
      if (couche(z)) relief(c, z.w - 1800, 0, 1800, 330, (k) => poser(k, z.w + 40, 34, Math.PI - 0.035, () => branche(k, 'dao', 1560, { seed: 3, fleurs: 9, ampleur: 0.3, taille: 0.62, epais: 0.6 })));
      else relief(c, z.w - 330, 0, 330, 1700, (k) => poser(k, z.w - 62, -50, Math.PI / 2 + 0.022, () => branche(k, 'dao', 1440, { seed: 3, fleurs: 9, ampleur: 0.3, taille: 0.66, epais: 0.62 })));
      relief(c, 0, z.h - z.bas - 150, 520, z.bas + 150, (k) => poser(k, -30, z.h - z.bas * 0.24, -0.5, () => branche(k, 'dao', 350, { seed: 8, fleurs: 3, ampleur: 0.6, taille: 1 })));
    },
    legende: { couleur: '#6A2620', x: 0.56, retrait: 330 },
  },
  'hoa-mai': {
    nom: ['Cành mai', 'Branche d’abricotier', 'Apricot branch'], saison: 'tet',
    papier(c, z) { laque(c, z.w, z.h, { base: '#4A241A', seed: 14 }); const r = rng(9); for (let i = 0; i < (z.w * z.h) / 9000; i++) { c.fillStyle = alpha(OR, 0.12 + r() * 0.5); c.fillRect(r() * z.w, r() * z.h, 1.5 + r() * 3.5, 1.5 + r() * 3); } },
    dessus(c, z) {
      filet(c, z, OR, 4, 6);
      if (couche(z)) relief(c, 0, z.h - z.bas - 180, 1900, z.bas + 180, (k) => poser(k, -40, z.h - z.bas * 0.62, -0.02, () => branche(k, 'mai', Math.min(1300, z.w * 0.3), { seed: 5, fleurs: 9, ampleur: 0.4, taille: 0.7, epais: 0.7 })));
      else relief(c, 0, z.h - 1750, 330, 1750, (k) => poser(k, 40, z.h + 40, -Math.PI / 2 + 0.03, () => branche(k, 'mai', 1500, { seed: 5, fleurs: 10, ampleur: 0.3, taille: 0.62, epais: 0.6 })));
      const r = rng(31); relief(c, z.w - 300, 0, 300, z.h, (k) => { for (let i = 0; i < 7; i++) poser(k, z.w - 26 - r() * 90, 70 + ((z.h - 200) * (i + r() * 0.7)) / 7, r() * 6.3, () => petale(k, 'mai', 42 + r() * 16, { seed: i + 3 })); });      // des pétales qui tombent, le long du bord opposé
    },
    legende: { couleur: '#F6DFA4', x: 0.55, retrait: 300 },
  },
  'banh-chung': {
    nom: ['Bánh chưng', 'Gâteau de riz', 'Rice cake'], saison: 'tet', papier: (c, z) => laDong(c, z),
    dessus(c, z) {
      filet(c, z, '#26381C', 5); const xs = [...new Set(z.photos.map((p) => p.x))], ys = [...new Set(z.photos.map((p) => p.y))], p = z.photos[0], bas = ys[ys.length - 1] + p.h, entre = xs[1] ? xs[1] - xs[0] - p.w : ys[1] - ys[0] - p.h, e = 19; let s = 1;
      for (const x of [z.marge / 2, ...xs.slice(1).map((x) => x - entre / 2), z.w - z.marge / 2]) lat(c, x, 0, x, x > z.marge && x < z.w - z.marge ? bas + z.marge / 2 : z.h, e, s++);      // ceux du milieu s'arrêtent avant la légende
      for (const y of [z.marge / 2, ...ys.slice(1).map((y) => y - entre / 2), bas + z.marge / 2 - 8]) lat(c, 0, y, z.w, y, e, s++);
      const q = z.bas * 0.62; poser(c, z.marge + 34 + q / 2, z.h - z.bas * 0.4, -0.09, () => gateau(c, q));
    },
    legende: { couleur: '#F6EFCF', graisse: 600, x: 0.57, y: 0.6, retrait: 270 },
  },
  'li-xi': {
    nom: ['Bao lì xì', 'Enveloppe rouge', 'Red envelope'], saison: 'tet', papier: (c, z) => giayDieu(c, 0, 0, z.w, z.h, { teinte: '#7E1D14' }),
    dessus(c, z) {
      // plus sombre que le giấy điều, et bordé d'or : la bande s'en détache
      c.strokeStyle = OR; c.lineWidth = 6; c.strokeRect(16, 16, z.w - 32, z.h - 32); filet(c, z, OR, 4, 5); const haut = z.h - z.bas - 104, creux = z.h - z.bas + 34, bord = (d: number) => { const p = new Path2D(); p.moveTo(-20, haut + d); p.bezierCurveTo(z.w * 0.2, haut + 16 + d, z.w * 0.3, creux + d, z.w / 2, creux + d); p.bezierCurveTo(z.w * 0.7, creux + d, z.w * 0.8, haut + 16 + d, z.w + 20, haut + d); return p; };
      const poche = bord(0); poche.lineTo(z.w + 20, z.h + 20); poche.lineTo(-20, z.h + 20); poche.closePath();
      relief(c, 0, haut - 60, z.w, z.bas + 164, (k) => { k.save(); k.clip(poche); giayDieu(k, 0, haut, z.w, z.h - haut, { teinte: SON, seed: 8 }); k.restore(); k.strokeStyle = OR; k.lineWidth = 7; k.stroke(bord(3)); k.lineWidth = 2.5; k.stroke(bord(20)); });      // la poche, dont la bande sort
      const q = z.bas / 252; for (const s of [-1, 1]) { const x = s < 0 ? 0 : z.w; poser(c, x - s * 104, z.h - 104 * q, s * 0.3, () => fleurDoree(c, 68 * q, 4.5)); poser(c, x - s * 206, z.h - 54 * q, s * 0.9, () => fleurDoree(c, 32 * q, 3.6)); poser(c, x - s * 48, z.h - 208 * q, s * 0.5, () => fleurDoree(c, 30 * q, 3.6)); }
    },
    legende: { couleur: '#FBE6B4', graisse: 600, y: 0.6, retrait: 400 },
  },
  'dong-ho': {
    nom: ['Tranh Đông Hồ', 'Estampe populaire', 'Folk print'], saison: 'tet', papier: (c, z) => giayDiep(c, z, '#DDA848', 12, 0.7),
    dessus(c, z) {
      filet(c, z, THAN, 10); filet(c, z, THAN, 3, 16);
      const k = (z.bas + 40) / 214; poser(c, 34, z.h - 24 - 199 * k, 0, () => { c.scale(k, k); de(c); });
      poser(c, z.w - 84, 86, 0.2, () => { poser(c, -78, 26, -2, () => encrer(c, 'M0 0C-24 -22 -24 -56 0 -84C24 -56 24 -22 0 0Z', '#6F7F3C', 7)); poser(c, 22, 74, 3, () => encrer(c, 'M0 0C-24 -22 -24 -56 0 -84C24 -56 24 -22 0 0Z', '#6F7F3C', 7)); fleurPlate(c, 78, '#E58A9B', SON, 8); });
    },
    legende: { couleur: THAN, graisse: 600, x: 0.61, retrait: 360 },
  },
  'cau-doi': {
    nom: ['Câu đối đỏ', 'Sentences parallèles', 'Red couplets'], saison: 'tet',
    papier(c, z) { laque(c, z.w, z.h, { base: '#241A15', seed: 6 }); },
    dessus(c, z) {
      filet(c, z, alpha('#0F0A08', 0.6), 4);
      const bande = (x: number, y: number, w: number, h: number, seed: number, vang = 1) => relief(c, x - 20, y - 20, w + 40, h + 40, (k) => { giayDieu(k, x, y, w, h, { teinte: '#B3301F', seed, vang }); k.strokeStyle = OR; k.lineWidth = 2.5; k.strokeRect(x + 4, y + 4, w - 8, h - 8); });
      const l = 62, m = (z.marge - l) / 2, haut = 34, fin = z.h - z.bas + 12;
      // un vœu en deux moitiés, une lettre sous l'autre : c'est à cela qu'on reconnaît des câu đối
      for (const [x, mots] of [[m, ['AN', 'KHANG']], [z.w - z.marge + m, ['THỊNH', 'VƯỢNG']]] as [number, string[]][]) {
        bande(x, haut, l, fin - haut, x + 2, 0.4); for (const y of [haut, fin]) { c.fillStyle = THAN; c.beginPath(); c.roundRect(x - 5, y - 9, l + 10, 18, 9); c.fill(); c.fillStyle = OR; c.fillRect(x - 5, y - 9, 6, 18); c.fillRect(x + l - 1, y - 9, 6, 18); }
        const lettres = mots.join(' ').split(''), pas = Math.min(124, (fin - haut - 260) / lettres.length), y0 = (haut + fin) / 2 - ((lettres.length - 1) * pas) / 2; ecriture(c, 50, 700); c.fillStyle = '#F2CD7E'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        lettres.forEach((k, i) => (k === ' ' ? poser(c, x + l / 2, y0 + i * pas, 0, () => fleurDoree(c, 21, 3)) : c.fillText(k, x + l / 2, y0 + i * pas + 18)));
        for (const y of [haut + 66, fin - 66]) poser(c, x + l / 2, y, 0, () => fleurDoree(c, 23, 3));
      }
      bande(m + 20, z.h - z.bas + 50, z.w - 2 * m - 40, z.bas - 84, 9, 0); for (const x of [m + 92, z.w - m - 92]) poser(c, x, z.h - z.bas / 2 + 8, 0, () => fleurDoree(c, (z.bas - 84) * 0.26, 3.6));      // sans paillettes : sous la légende, elles se lisent comme des accents
    },
    legende: { couleur: '#FBE6B4', graisse: 600, y: 0.532, retrait: 190 },
  },
} satisfies Record<string, Cadre>;

/** `w` et `h` : la boîte du dessin. */
export const ORNEMENTS_TET = {
  'nhanh-dao': { nom: ['Nhành đào', 'Rameau de pêcher', 'Peach sprig'], saison: 'tet', w: 1000, h: 800, dessiner(c) { c.translate(50, 560); c.rotate(-0.36); branche(c, 'dao', 890, { seed: 3, fleurs: 8 }); } },
  'nhanh-mai': { nom: ['Nhành mai', 'Rameau d’abricotier', 'Apricot sprig'], saison: 'tet', w: 1000, h: 800, dessiner(c) { c.translate(950, 610); c.scale(-1, 1); c.rotate(-0.38); branche(c, 'mai', 920, { seed: 5, fleurs: 8 }); } },
  'day-long-den': {
    nom: ['Dây lồng đèn', 'Guirlande de lampions', 'Lantern string'], saison: 'tet', w: 1600, h: 420,
    dessiner(c) {
      const y = (x: number) => 14 + 96 * (1 - ((x - 800) / 800) ** 2); c.strokeStyle = '#4A241A'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let x = 4; x <= 1596; x += 16) c.lineTo(x, y(x)); c.stroke();
      [[170, 62, SON], [480, 76, '#E0A63A'], [800, 88, SON], [1120, 76, '#D9808F'], [1430, 62, SON]].forEach(([x, R, couleur]) => { c.save(); c.translate(x as number, y(x as number)); lampion(c, R as number, { couleur: couleur as string, feu: 0.35 }); c.restore(); });
    },
  },
} satisfies Record<string, Ornement>;
