// Découpe dans un tableau, bord blanc de sticker, hit-test et gestes. Fonctions pures, zéro dépendance.

// ---------- contour ----------
// Douglas-Peucker : enlève les points inutiles d'un tracé au doigt. points : [[x, y], …] en pixels
export function simplifier(points, tolerance = 3) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1], L = Math.hypot(bx - ax, by - ay);
  let m = 0, k = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const d = L < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / L;
    if (d > m) { m = d; k = i; }
  }
  if (m <= tolerance) return [points[0], points[points.length - 1]];
  return [...simplifier(points.slice(0, k + 1), tolerance).slice(0, -1), ...simplifier(points.slice(k), tolerance)];
}

// Courbe fermée de Catmull-Rom. tension 0 : segments droits (ciseaux francs), .5 : très souple
export function contourLisse(points, tension = 0.32) {
  const p = new Path2D(), n = points.length;
  p.moveTo(points[0][0], points[0][1]);
  for (let i = 0; i < n; i++) {
    const a = points[(i - 1 + n) % n], b = points[i], c = points[(i + 1) % n], d = points[(i + 2) % n], t = tension / 2;
    p.bezierCurveTo(b[0] + (c[0] - a[0]) * t, b[1] + (c[1] - a[1]) * t, c[0] - (d[0] - b[0]) * t, c[1] - (d[1] - b[1]) * t, c[0], c[1]);
  }
  p.closePath(); return p;
}

export function boite(points) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

// ---------- sticker ----------
// contour en coordonnées relatives au tableau (0 à 1). Rend un canvas transparent, SANS ombre :
// l'ombre se dessine au moment de composer, sinon elle tourne avec le sticker.
export function decouper(image, contour, { taille = 320, bord = 0.028 } = {}) {
  const W = image.naturalWidth || image.width, H = image.naturalHeight || image.height;
  const pts = contour.map(([x, y]) => [x * W, y * H]), b = boite(pts);
  const e = taille / Math.max(b.w, b.h), m = Math.ceil(taille * bord) + 2;
  const c = document.createElement('canvas');
  c.width = Math.ceil(b.w * e + 2 * m); c.height = Math.ceil(b.h * e + 2 * m);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  const forme = contourLisse(pts.map(([px, py]) => [(px - b.x) * e + m, (py - b.y) * e + m]));
  x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#FBFBF6'; x.lineWidth = taille * bord * 2; x.stroke(forme); x.fill(forme);
  x.save(); x.clip(forme); x.drawImage(image, b.x, b.y, b.w, b.h, m, m, b.w * e, b.h * e); x.restore();
  return c;
}

// ---------- composition ----------
// item : { x, y (0 à 1), largeur (part de la toile), rotation (radians), miroir }
export function poser(ctx, bitmap, item, W, H) {
  const w = item.largeur * W, h = (w * bitmap.height) / bitmap.width;
  ctx.save();
  // canvas applique l'ombre après la transformation : elle tombe toujours vers le bas, quelle que soit la rotation
  ctx.shadowColor = 'rgba(38,40,29,.42)'; ctx.shadowBlur = W * 0.008; ctx.shadowOffsetX = W * 0.002; ctx.shadowOffsetY = W * 0.005;
  ctx.translate(item.x * W, item.y * H); ctx.rotate(item.rotation || 0); if (item.miroir) ctx.scale(-1, 1);
  ctx.drawImage(bitmap, -w / 2, -h / 2, w, h); ctx.restore();
}

// ---------- hit-test ----------
// items du fond vers l'avant. ratio : hauteur / largeur du bitmap. Zone tactile minimale en pixels
export function toucher(items, px, py, W, H, minimum = 44) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i], dx = px - it.x * W, dy = py - it.y * H, a = -(it.rotation || 0);
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    const w = Math.max(minimum, it.largeur * W), h = Math.max(minimum, it.largeur * W * it.ratio);
    if (Math.abs(lx) <= w / 2 && Math.abs(ly) <= h / 2) return i;
  }
  return -1;
}

// ---------- gestes ----------
// Un doigt déplace, deux doigts déplacent, tournent et agrandissent autour de leur milieu.
// depart : { item, pointeurs: [[x, y], …] } pris au pointerdown (ou quand le nombre de doigts change)
export function geste(depart, pointeurs, W, H, { min = 0.04, max = 1.4 } = {}) {
  const { item, pointeurs: P0 } = depart;
  if (pointeurs.length < 2 || P0.length < 2) {
    return { ...item, x: item.x + (pointeurs[0][0] - P0[0][0]) / W, y: item.y + (pointeurs[0][1] - P0[0][1]) / H };
  }
  const v = (P) => [P[1][0] - P[0][0], P[1][1] - P[0][1]], mil = (P) => [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2];
  const a = v(P0), b = v(pointeurs), rot = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
  const largeur = Math.min(max, Math.max(min, (item.largeur * Math.hypot(...b)) / Math.max(1, Math.hypot(...a)))), k = largeur / item.largeur;
  const m0 = mil(P0), m1 = mil(pointeurs), dx = (item.x * W - m0[0]) * k, dy = (item.y * H - m0[1]) * k;
  return {
    ...item, largeur, rotation: (item.rotation || 0) + rot,
    x: (m1[0] + dx * Math.cos(rot) - dy * Math.sin(rot)) / W, y: (m1[1] + dx * Math.sin(rot) + dy * Math.cos(rot)) / H,
  };
}

// ---------- placement automatique ----------
// protegees : rectangles relatifs { x, y, w, h } (visages). Deux coins opposés plus chargés, trois tailles, ±18°
export function semer(ids, { graine = 1, nombre = 9, protegees = [], ratio = 1, aspect = 1 } = {}) {
  let s = graine * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const tailles = [0.26, 0.17, 0.10], out = [], diag = r() > 0.5; let essais = 0;
  while (out.length < nombre && essais++ < 900) {
    const largeur = tailles[Math.min(2, Math.floor(out.length / (nombre / 3)))], coin = r() < 0.72, u = r() ** 1.6 * 0.42, v = r() ** 1.6 * 0.42, bas = r() > 0.5;
    const x = coin ? ((diag ? bas : !bas) ? 1 - u : u) : r(), y = coin ? (bas ? 1 - v : v) : r();
    const w = largeur, h = largeur * ratio * aspect;
    const touche = protegees.some((q) => x + w / 2 > q.x && x - w / 2 < q.x + q.w && y + h / 2 > q.y && y - h / 2 < q.y + q.h);
    const colle = out.some((o) => Math.hypot(o.x - x, (o.y - y) / aspect) < (o.largeur + w) * 0.42);
    if (!touche && !colle) out.push({ id: ids[Math.floor(r() * ids.length)], x, y, largeur, rotation: (r() - 0.5) * 0.628, miroir: r() > 0.7 });
  }
  return out;
}
