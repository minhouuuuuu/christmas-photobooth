// Cutting out of a painting, white sticker border, hit-test and gestures. Pure functions, zero dependencies.

// ---------- outline ----------
// Douglas-Peucker: removes the useless points of a finger-drawn path. points: [[x, y], …] in pixels
export function simplify(points, tolerance = 3) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1], L = Math.hypot(bx - ax, by - ay);
  let m = 0, k = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const d = L < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / L;
    if (d > m) { m = d; k = i; }
  }
  if (m <= tolerance) return [points[0], points[points.length - 1]];
  return [...simplify(points.slice(0, k + 1), tolerance).slice(0, -1), ...simplify(points.slice(k), tolerance)];
}

// Closed Catmull-Rom curve. tension 0: straight segments (crisp scissors), .5: very supple
export function smoothOutline(points, tension = 0.32) {
  const p = new Path2D(), n = points.length;
  p.moveTo(points[0][0], points[0][1]);
  for (let i = 0; i < n; i++) {
    const a = points[(i - 1 + n) % n], b = points[i], c = points[(i + 1) % n], d = points[(i + 2) % n], t = tension / 2;
    p.bezierCurveTo(b[0] + (c[0] - a[0]) * t, b[1] + (c[1] - a[1]) * t, c[0] - (d[0] - b[0]) * t, c[1] - (d[1] - b[1]) * t, c[0], c[1]);
  }
  p.closePath(); return p;
}

export function box(points) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

// ---------- sticker ----------
// outline in coordinates relative to the painting (0 to 1). Returns a transparent canvas, WITHOUT a shadow:
// the shadow is drawn when composing, otherwise it turns with the sticker.
export function cutOut(image, outline, { size = 320, edge = 0.028 } = {}) {
  const W = image.naturalWidth || image.width, H = image.naturalHeight || image.height;
  const pts = outline.map(([x, y]) => [x * W, y * H]), b = box(pts);
  const e = size / Math.max(b.w, b.h), m = Math.ceil(size * edge) + 2;
  const c = document.createElement('canvas');
  c.width = Math.ceil(b.w * e + 2 * m); c.height = Math.ceil(b.h * e + 2 * m);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  const shape = smoothOutline(pts.map(([px, py]) => [(px - b.x) * e + m, (py - b.y) * e + m]));
  x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#FBFBF6'; x.lineWidth = size * edge * 2; x.stroke(shape); x.fill(shape);
  x.save(); x.clip(shape); x.drawImage(image, b.x, b.y, b.w, b.h, m, m, b.w * e, b.h * e); x.restore();
  return c;
}

// ---------- composition ----------
// item: { x, y (0 to 1), width (share of the canvas), rotation (radians), mirror }
export function put(ctx, bitmap, item, W, H) {
  const w = item.width * W, h = (w * bitmap.height) / bitmap.width;
  ctx.save();
  // canvas applies the shadow after the transform: it always falls downwards, whatever the rotation
  ctx.shadowColor = 'rgba(38,40,29,.42)'; ctx.shadowBlur = W * 0.008; ctx.shadowOffsetX = W * 0.002; ctx.shadowOffsetY = W * 0.005;
  ctx.translate(item.x * W, item.y * H); ctx.rotate(item.rotation || 0); if (item.mirror) ctx.scale(-1, 1);
  ctx.drawImage(bitmap, -w / 2, -h / 2, w, h); ctx.restore();
}

// ---------- hit-test ----------
// items from back to front. ratio: height / width of the bitmap. Minimum touch area in pixels
export function touch(items, px, py, W, H, minimum = 44) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i], dx = px - it.x * W, dy = py - it.y * H, a = -(it.rotation || 0);
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    const w = Math.max(minimum, it.width * W), h = Math.max(minimum, it.width * W * it.ratio);
    if (Math.abs(lx) <= w / 2 && Math.abs(ly) <= h / 2) return i;
  }
  return -1;
}

// ---------- gestures ----------
// One finger moves; two fingers move, rotate and enlarge around their middle.
// start: { item, pointers: [[x, y], …] } taken at pointerdown (or when the number of fingers changes)
export function gesture(initial, pointers, W, H, { min = 0.04, max = 1.4 } = {}) {
  const { item, pointers: P0 } = initial;
  if (pointers.length < 2 || P0.length < 2) {
    return { ...item, x: item.x + (pointers[0][0] - P0[0][0]) / W, y: item.y + (pointers[0][1] - P0[0][1]) / H };
  }
  const v = (P) => [P[1][0] - P[0][0], P[1][1] - P[0][1]], mid = (P) => [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2];
  const a = v(P0), b = v(pointers), rot = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
  const width = Math.min(max, Math.max(min, (item.width * Math.hypot(...b)) / Math.max(1, Math.hypot(...a)))), k = width / item.width;
  const m0 = mid(P0), m1 = mid(pointers), dx = (item.x * W - m0[0]) * k, dy = (item.y * H - m0[1]) * k;
  return {
    ...item, width, rotation: (item.rotation || 0) + rot,
    x: (m1[0] + dx * Math.cos(rot) - dy * Math.sin(rot)) / W, y: (m1[1] + dx * Math.sin(rot) + dy * Math.cos(rot)) / H,
  };
}

// ---------- automatic placement ----------
// protectedZones: relative rectangles { x, y, w, h } (faces). Two opposite corners fuller, three sizes, ±18°
export function scatter(ids, { seed = 1, count = 9, protectedZones = [], ratio = 1, aspect = 1 } = {}) {
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const sizes = [0.26, 0.17, 0.10], out = [], diag = r() > 0.5; let attempts = 0;
  while (out.length < count && attempts++ < 900) {
    const width = sizes[Math.min(2, Math.floor(out.length / (count / 3)))], corner = r() < 0.72, u = r() ** 1.6 * 0.42, v = r() ** 1.6 * 0.42, low = r() > 0.5;
    const x = corner ? ((diag ? low : !low) ? 1 - u : u) : r(), y = corner ? (low ? 1 - v : v) : r();
    const w = width, h = width * ratio * aspect;
    const touches = protectedZones.some((q) => x + w / 2 > q.x && x - w / 2 < q.x + q.w && y + h / 2 > q.y && y - h / 2 < q.y + q.h);
    const tooClose = out.some((o) => Math.hypot(o.x - x, (o.y - y) / aspect) < (o.width + w) * 0.42);
    if (!touches && !tooClose) out.push({ id: ids[Math.floor(r() * ids.length)], x, y, width, rotation: (r() - 0.5) * 0.628, mirror: r() > 0.7 });
  }
  return out;
}
