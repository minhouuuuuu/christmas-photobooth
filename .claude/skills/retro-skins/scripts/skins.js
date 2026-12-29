// Retro textures of the booth. Pure Canvas 2D, zero dependencies, all randomness comes from a seed.
// Each function draws in an already scaled ctx (ctx.scale(dpr, dpr)).

export const PALETTE = {
  ink: '#26281D', paper: '#F3F5EC', cloud: '#D9DCC8', foliage: '#3F4A34',
  dahlia: '#9A2F22', seine: '#326384', rust: '#C4552F',
  brass: '#B79A5B', wood: '#6B4A32', fir: '#2F4A34', bulb: '#FFE2A6',
};

// ---------- tools ----------
export function rng(seed = 1) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a, b, t, alpha = 1) {
  const A = hex(a), B = hex(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return alpha === 1
    ? '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
    : `rgba(${c.join(',')},${alpha})`;
}
export const alpha = (h, a) => mix(h, h, 0, a);
export function canvas(w, h, dpr = 1) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
  return [c, ctx];
}

// Tile of grey noise centred on 128, to lay in mix-blend-mode: soft-light
export function grainTile(size = 256, seed = 7, strength = 56) {
  const [c, ctx] = canvas(size, size); const r = rng(seed);
  const im = ctx.createImageData(size, size);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = 128 + (r() + r() + r() - 1.5) * strength * 1.6;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0); return c;
}

// ---------- lacquered wood (sơn mài) ----------
export function lacquer(ctx, w, h, { base = PALETTE.foliage, seed = 3, light = 'right' } = {}) {
  const r = rng(seed);
  const g = ctx.createLinearGradient(light === 'right' ? w : 0, 0, light === 'right' ? 0 : w, h);
  g.addColorStop(0, mix(base, '#FFFFFF', .16)); g.addColorStop(.45, base); g.addColorStop(1, mix(base, '#15170F', .42));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // veins: long, almost invisible vertical strokes
  for (let i = 0; i < w * 1.1; i++) {
    const x = r() * w, y = r() * h, l = h * (.1 + r() * .5);
    ctx.strokeStyle = r() > .5 ? alpha('#FFFFFF', .012 + r() * .03) : alpha('#10120B', .02 + r() * .06);
    ctx.lineWidth = .5 + r() * 1.1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + (r() - .5) * 3, y + l * .3, x + (r() - .5) * 3, y + l * .6, x, y + l); ctx.stroke();
  }
  // sheen of the varnish
  const v = ctx.createLinearGradient(0, 0, w, h * .55);
  v.addColorStop(0, alpha('#FFFFFF', 0)); v.addColorStop(.48, alpha('#FFFFFF', 0));
  v.addColorStop(.56, alpha('#FFFFFF', .075)); v.addColorStop(.62, alpha('#FFFFFF', .02)); v.addColorStop(1, alpha('#FFFFFF', 0));
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}

// Moulded panel: a recess lit from the right and the top
export function molding(ctx, x, y, w, h, { e = 7, strength = 1 } = {}) {
  const side = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.fill(); };
  side([[x, y], [x + w, y], [x + w - e, y + e], [x + e, y + e]], alpha('#0E100A', .42 * strength));
  side([[x + w, y], [x + w, y + h], [x + w - e, y + h - e], [x + w - e, y + e]], alpha('#0E100A', .28 * strength));
  side([[x, y + h], [x + w, y + h], [x + w - e, y + h - e], [x + e, y + h - e]], alpha('#FFFFFF', .15 * strength));
  side([[x, y], [x + e, y + e], [x + e, y + h - e], [x, y + h]], alpha('#FFFFFF', .10 * strength));
}

// ---------- velvet curtain ----------
// open: 0 (closed) to 1. The folds BUNCH UP at the sides, their number does not change.
// Computed pixel by pixel. res: 1 at rest, 0.5 during the animation (four times less work, the velvet stays soft).
const _r = {};
export function curtain(ctx, w, h, { open = 0, color = PALETTE.dahlia, folds = 5.5, seed = 5, res = 1 } = {}) {
  const W = Math.round(w * res), H = Math.round((h + 10) * res), h1 = h * res, half = W / 2, breadth = half * (1 - open * .78);
  if (!_r.c || _r.c.width !== W || _r.c.height !== H) { _r.c = document.createElement('canvas'); _r.c.width = W; _r.c.height = H; _r.x = _r.c.getContext('2d'); _r.im = _r.x.createImageData(W, H); }
  const D = _r.im.data; D.fill(0); const base = hex(color), shadow = [34, 8, 5], bright = [246, 150, 122], grain = rng(seed + 9);
  for (let side = 0; side < 2; side++) {
    const r = rng(seed + side * 7), p1 = r() * 6, p2 = r() * 6, p3 = r() * 6, p4 = r() * 6;
    for (let x = 0; x < breadth; x++) {
      const u = x / breadth, X = side ? W - 1 - x : x;
      for (let y = 0; y < H; y++) {
        const v = y / h1, supple = .25 + .75 * v;                 // held at the top by the rod, free at the bottom
        const f = 6.2832 * folds * (u + .045 * Math.sin(5.1 * u + p1) + .02 * Math.sin(11 * u + p2)) + supple * (.55 * Math.sin(1.7 * v + 4 * u + p3) + .25 * Math.sin(4.3 * v + 9 * u + p4));
        const z = Math.sin(f) + .30 * Math.sin(2 * f + p2) * supple, dz = Math.cos(f) + .60 * Math.cos(2 * f + p2) * supple;
        if (y > h1 + (z * 3.2 - 6) * res) continue;                       // wavy hem that follows the folds
        const hollow = Math.max(0, -z), lum = (side ? -dz : dz) * .5;
        let o = .20 + .46 * hollow * hollow + .22 * Math.max(0, -lum) + open * .10;
        o += .50 * Math.exp(-v * 9) + .20 * v * v;                // shadow of the rod, darker bottom
        const e = Math.max(0, .24 * Math.max(0, lum) + .16 * Math.pow(Math.max(0, z * .8), 3)) * (1 - o * .7) + (grain() - .5) * .035;
        o = Math.min(.93, o); const i = (y * W + X) * 4;
        for (let k = 0; k < 3; k++) D[i + k] = base[k] * (1 - o) + shadow[k] * o + (bright[k] - base[k]) * e;
        D[i + 3] = 255;
      }
    }
  }
  _r.x.putImageData(_r.im, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(_r.c, 0, 0, w, h + 10);
}

// ---------- brass ----------
export function brass(ctx, x, y, w, h, { radius = 4 } = {}) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); const L = PALETTE.brass;
  g.addColorStop(0, mix(L, '#FFF6DA', .55)); g.addColorStop(.35, L); g.addColorStop(.6, mix(L, '#4A3817', .28)); g.addColorStop(1, mix(L, '#FFF6DA', .22));
  ctx.save(); ctx.shadowColor = 'rgba(15,16,10,.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.clip(); ctx.globalAlpha = .18; const r = rng(w + h);
  for (let i = 0; i < h * 1.4; i++) { ctx.fillStyle = r() > .5 ? '#FFF6DA' : '#4A3817'; ctx.fillRect(x, y + r() * h, w, .5); }
  ctx.restore();
}
export function screw(ctx, x, y, R = 3.4, angle = .6) {
  const g = ctx.createRadialGradient(x + R * .3, y - R * .4, 0, x, y, R);
  g.addColorStop(0, '#F7E9BF'); g.addColorStop(1, '#7C632F'); ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,28,8,.8)'; ctx.lineWidth = R * .3; ctx.beginPath();
  ctx.moveTo(x - Math.cos(angle) * R * .75, y - Math.sin(angle) * R * .75); ctx.lineTo(x + Math.cos(angle) * R * .75, y + Math.sin(angle) * R * .75); ctx.stroke();
}
export function slot(ctx, x, y, w, h = 9) {           // the slot the strip comes out of
  brass(ctx, x - 14, y - 9, w + 28, h + 18, { radius: 5 }); screw(ctx, x - 7, y + h / 2, 2.6, .4); screw(ctx, x + w + 7, y + h / 2, 2.6, 1.3);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#0C0D08'); g.addColorStop(1, '#2B2A1F');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
}

// ---------- backlit paper sign ----------
export function sign(ctx, x, y, w, h, text, { font = 'Pinyon Script', size = h * .52 } = {}) {
  ctx.save(); ctx.shadowColor = alpha(PALETTE.bulb, .75); ctx.shadowBlur = 34; ctx.fillStyle = PALETTE.bulb; ctx.fillRect(x, y, w, h); ctx.restore();
  ctx.fillStyle = mix(PALETTE.foliage, '#15170F', .55); ctx.fillRect(x - 7, y - 7, w + 14, h + 14); molding(ctx, x - 7, y - 7, w + 14, h + 14, { e: 5 });
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, h * .1, x + w / 2, y + h / 2, w * .62);
  g.addColorStop(0, '#FFFBEF'); g.addColorStop(.55, '#FFF1CF'); g.addColorStop(1, '#EBCB8C');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let t = size; do { ctx.font = `${t}px "${font}"`; t -= 1; } while (ctx.measureText(text).width > w * .88 && t > 10);
  ctx.fillText(text, x + w / 2, y + h * .53);
}

// ---------- cement tiles (gạch bông) ----------
export function cementTile(size = 96, { a = '#D6D2BE', b = PALETTE.seine, c = PALETTE.dahlia, d = PALETTE.ink } = {}) {
  const [cv, ctx] = canvas(size, size, 2); const s = size / 2;
  ctx.fillStyle = a; ctx.fillRect(0, 0, size, size); ctx.translate(s, s);
  for (let q = 0; q < 4; q++) {                          // quarter rosettes in the corners: the pattern closes from one tile to the next
    ctx.save(); ctx.rotate(q * Math.PI / 2); ctx.translate(-s, -s);
    ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s * .62, 0, Math.PI / 2); ctx.fill();
    ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s * .47, 0, Math.PI / 2); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s * .26, 0, Math.PI / 2); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.rotate(q * Math.PI / 2);             // petals in the centre
    ctx.fillStyle = d; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(s * .30, -s * .16, s * .30, -s * .58, 0, -s * .80); ctx.bezierCurveTo(-s * .30, -s * .58, -s * .30, -s * .16, 0, 0); ctx.fill();
    ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(0, -s * .12); ctx.bezierCurveTo(s * .13, -s * .26, s * .13, -s * .46, 0, -s * .62); ctx.bezierCurveTo(-s * .13, -s * .46, -s * .13, -s * .26, 0, -s * .12); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, s * .13, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(38,40,29,.35)'; ctx.lineWidth = 1; ctx.strokeRect(-s, -s, size, size);
  return cv;
}
// Floor in perspective, line by line. across: tiles visible across the width in the foreground
export function floor(ctx, x, y, w, h, tile, { across = 3.2, vanishing = .52 } = {}) {
  const T = tile.width, n = Math.ceil(h * 2);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) {
    const p = i / n, zoomed = vanishing + (1 - vanishing) * p;       // scale: small at the back, 1 at the front
    const depth = (1 / zoomed - 1) * 3.1;                      // depth travelled
    const sy = ((((-depth) % 1) + 1) % 1) * T, dw = w / across * zoomed, yy = y + p * h;
    const x0 = x + w / 2 - dw / 2, k = Math.ceil(w / dw / 2) + 1;
    for (let j = -k; j <= k; j++) ctx.drawImage(tile, 0, Math.min(sy, T - 1), T, 1, x0 + j * dw, yy, dw + .4, h / n + .6);
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(18,19,12,.72)'); g.addColorStop(.5, 'rgba(18,19,12,.28)'); g.addColorStop(1, 'rgba(18,19,12,.10)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore();
}

// ---------- carved museum frame ----------
export function museumFrame(ctx, w, h, { e = 34, tint = '#8A6A3A' } = {}) {
  const S = '#2A1C0C', L = '#F3DDA6';
  const profile = [[0, .60, S], [.10, .10, L], [.22, .42, S], [.34, .30, L], [.52, .05, S], [.70, .38, S], [.80, .42, L], [.90, .20, S], [1, .72, S]];
  const sides = [[0, 0, w, 0, 1], [w, 0, w, h, .80], [w, h, 0, h, .62], [0, h, 0, 0, .86]];   // light: top
  sides.forEach(([x1, y1, x2, y2, lum]) => {
    const lg = Math.hypot(x2 - x1, y2 - y1); ctx.save(); ctx.translate(x1, y1); ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lg, 0); ctx.lineTo(lg - e, e); ctx.lineTo(e, e); ctx.closePath(); ctx.clip();
    const g = ctx.createLinearGradient(0, 0, 0, e); profile.forEach(([p, t, c]) => g.addColorStop(p, mix(tint, c, t))); ctx.fillStyle = g; ctx.fillRect(0, 0, lg, e);
    const step = e * .30, n = Math.floor((lg - 2 * e) / step), d0 = (lg - n * step) / 2;            // row of beads
    for (let i = 0; i <= n; i++) {
      const cx = d0 + i * step, cy = e * .61, R = e * .105; const q = ctx.createRadialGradient(cx - R * .3, cy - R * .4, 0, cx, cy, R);
      q.addColorStop(0, L); q.addColorStop(.6, tint); q.addColorStop(1, S); ctx.fillStyle = q; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    }
    ctx.fillStyle = `rgba(20,13,5,${(1 - lum) * .85})`; ctx.fillRect(0, 0, lg, e); ctx.restore();
  });
  for (const [x, y] of [[e / 2, e / 2], [w - e / 2, e / 2], [w - e / 2, h - e / 2], [e / 2, h - e / 2]]) {
    ctx.save(); ctx.translate(x, y); dahlia(ctx, e * .58, { color: tint, dark: S, light: L }); ctx.restore();
  }
  ctx.save(); ctx.strokeStyle = 'rgba(12,8,3,.65)'; ctx.lineWidth = 3; ctx.strokeRect(e, e, w - 2 * e, h - 2 * e); ctx.restore();
}

// ---------- lace ----------
export function lace(ctx, w, h, { e = 26, color = '#F6F4EA' } = {}) {
  const [c, k] = canvas(w, h, 2); const step = e * .92; k.fillStyle = color;
  const nx = Math.round((w - e) / step), ny = Math.round((h - e) / step), px = (w - e) / nx, py = (h - e) / ny;
  const pts = []; for (let i = 0; i <= nx; i++) pts.push([e / 2 + i * px, e / 2, 0], [e / 2 + i * px, h - e / 2, 0]);
  for (let i = 1; i < ny; i++) pts.push([e / 2, e / 2 + i * py, 1], [w - e / 2, e / 2 + i * py, 1]);
  pts.forEach(([x, y]) => { k.beginPath(); k.arc(x, y, e * .5, 0, 7); k.fill(); });
  k.beginPath(); k.rect(e * .5, e * .5, w - e, h - e); k.rect(e * 1.28, e * 1.28, w - e * 2.56, h - e * 2.56); k.fill('evenodd');
  k.globalCompositeOperation = 'destination-out'; const hole = (x, y, R) => { k.beginPath(); k.arc(x, y, R, 0, 7); k.fill(); };
  pts.forEach(([x, y]) => { const dx = Math.sign(x - w / 2) * (x < e || x > w - e ? 1 : 0), dy = Math.sign(y - h / 2) * (y < e || y > h - e ? 1 : 0);
    hole(x + dx * e * .06, y + dy * e * .06, e * .13); for (let a = 0; a < 6; a++) hole(x + dx * e * .06 + Math.cos(a * 1.047) * e * .29, y + dy * e * .06 + Math.sin(a * 1.047) * e * .29, e * .045); });
  for (let x = e * 1.1; x < w - e; x += e * .24) { hole(x, e * 1.1, e * .05); hole(x, h - e * 1.1, e * .05); }
  for (let y = e * 1.1; y < h - e; y += e * .24) { hole(e * 1.1, y, e * .05); hole(w - e * 1.1, y, e * .05); }
  ctx.save(); ctx.shadowColor = 'rgba(38,40,29,.35)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3; ctx.drawImage(c, 0, 0, w, h); ctx.restore();
}

// ---------- paper edges ----------
export function tornEdge(w, h, { roughness = 5, seed = 9, step = 5 } = {}) {   // Path2D to use as a clip or a fill
  const r = rng(seed), p = new Path2D(); let v = 0, first = true;
  const side = (x1, y1, x2, y2, nx, ny) => { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let i = 0; i < n; i++) { v = v * .72 + (r() - .5) * roughness * .9; const d = Math.max(0, roughness * .5 + v + (r() > .94 ? roughness * .5 : 0)), t = i / n;
      const X = x1 + (x2 - x1) * t + nx * d, Y = y1 + (y2 - y1) * t + ny * d; first ? p.moveTo(X, Y) : p.lineTo(X, Y); first = false; } };
  side(0, 0, w, 0, 0, 1); side(w, 0, w, h, -1, 0); side(w, h, 0, h, 0, -1); side(0, h, 0, 0, 1, 0); p.closePath(); return p;
}
export function deckleEdge(w, h, { step = 9, hollow = 3 } = {}) {                  // prints from the 1960s
  const p = new Path2D(); const nx = Math.round(w / step), ny = Math.round(h / step); p.moveTo(0, 0);
  for (let i = 0; i < nx; i++) p.quadraticCurveTo((i + .5) * w / nx, hollow * 2, (i + 1) * w / nx, 0);
  for (let i = 0; i < ny; i++) p.quadraticCurveTo(w - hollow * 2, (i + .5) * h / ny, w, (i + 1) * h / ny);
  for (let i = nx; i > 0; i--) p.quadraticCurveTo((i - .5) * w / nx, h - hollow * 2, (i - 1) * w / nx, h);
  for (let i = ny; i > 0; i--) p.quadraticCurveTo(hollow * 2, (i - .5) * h / ny, 0, (i - 1) * h / ny);
  p.closePath(); return p;
}
export function paper(ctx, w, h, { tint = '#F6F1E2', seed = 4, outline = null, age = .35 } = {}) {
  ctx.save(); if (outline) { ctx.save(); ctx.shadowColor = 'rgba(38,40,29,.38)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; ctx.fillStyle = tint; ctx.fill(outline); ctx.restore(); ctx.clip(outline); }
  ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h); const r = rng(seed);
  for (let i = 0; i < w * h / 90; i++) { ctx.strokeStyle = r() > .5 ? 'rgba(255,255,255,.22)' : `rgba(110,88,52,${.05 + r() * .08})`; ctx.lineWidth = .6; const x = r() * w, y = r() * h, a = r() * 6.3, l = 2 + r() * 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .6) * l * 1.5, y + Math.sin(a + .6) * l * 1.5); ctx.stroke(); }
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .55); g.addColorStop(0, 'rgba(150,112,58,0)'); g.addColorStop(1, `rgba(150,112,58,${age})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}

// ---------- dahlia: emblem and shutter ----------
// closed: 0 (in full bloom) to 1 (bud). Four rings, the largest closes first.
export function dahlia(ctx, R, { closed = 0, color = PALETTE.dahlia, dark = '#4E120C', light = '#E58A6C' } = {}) {
  const C = [[16, 1, .50], [14, .77, .42], [11, .55, .33], [8, .34, .24]];
  C.forEach(([n, d, l], i) => {
    const f = Math.min(1, Math.max(0, closed * C.length - i)), dist = R * d * (1 - f * (.62 - i * .10)), lg = R * l * (1 - f * .25), lr = dist * Math.sin(Math.PI / n) * 1.28 + R * .02;
    for (let k = 0; k < n; k++) {
      ctx.save(); ctx.rotate((k + (i % 2) * .5) * 2 * Math.PI / n);
      const g = ctx.createLinearGradient(0, -(dist - lg), 0, -dist); g.addColorStop(0, dark); g.addColorStop(.55, mix(color, dark, .12 - i * .03 + .05)); g.addColorStop(1, mix(color, light, .30 + i * .10));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -(dist - lg));
      ctx.bezierCurveTo(lr * 1.15, -(dist - lg * .62), lr, -(dist - lg * .10), 0, -dist); ctx.bezierCurveTo(-lr, -(dist - lg * .10), -lr * 1.15, -(dist - lg * .62), 0, -(dist - lg)); ctx.fill();
      ctx.strokeStyle = alpha(dark, .45); ctx.lineWidth = Math.max(.4, R * .008); ctx.stroke(); ctx.restore();
    }
  });
  const g = ctx.createRadialGradient(0, -R * .03, 0, 0, 0, R * .16); g.addColorStop(0, mix(color, light, .75)); g.addColorStop(1, mix(color, dark, .4)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * .15, 0, 7); ctx.fill();
}

// ---------- Christmas ----------
export function garland(ctx, points, { bulbs = 7, arrow = 26, seed = 2, glow = null } = {}) {
  const r = rng(seed); let n = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i], [x2, y2] = points[i + 1], P = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + arrow * 4 * t * (1 - t)];
    ctx.strokeStyle = '#2B3224'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let t = 0; t <= 1.001; t += .05) { const [x, y] = P(t); t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    for (let k = 1; k <= bulbs; k++) {
      const [x, y] = P(k / (bulbs + 1)), f = glow ? glow(n) : .8 + r() * .2; n++;
      ctx.fillStyle = '#2B3224'; ctx.fillRect(x - 1.8, y - 1, 3.6, 5);
      const g = ctx.createRadialGradient(x, y + 9, 0, x, y + 9, 21); g.addColorStop(0, `rgba(255,214,130,${.62 * f})`); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(x - 21, y - 12, 42, 42);
      ctx.fillStyle = mix('#C99B4E', '#FFF6DC', f); ctx.beginPath(); ctx.ellipse(x, y + 9, 3.6, 5.4, 0, 0, 7); ctx.fill();
    }
  }
}
export function wreath(ctx, R, { seed = 11 } = {}) {
  const r = rng(seed);
  for (let i = 0; i < 900; i++) {
    const a = r() * 6.2832, d = R * (.74 + (r() + r() - 1) * .25), x = Math.cos(a) * d, y = Math.sin(a) * d, t = a + Math.PI / 2 + (r() - .5) * 1.7, l = R * (.12 + r() * .13);
    ctx.strokeStyle = mix(PALETTE.fir, r() > .5 ? '#8FA36B' : '#12200F', r() * .62); ctx.lineWidth = R * .026; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); ctx.stroke();
  }
  for (let i = 0; i < 15; i++) { const a = i * 2.399, d = R * (.68 + r() * .16), x = Math.cos(a) * d, y = Math.sin(a) * d, q = R * .05; const g = ctx.createRadialGradient(x - q * .3, y - q * .4, 0, x, y, q); g.addColorStop(0, '#F0937C'); g.addColorStop(.5, PALETTE.dahlia); g.addColorStop(1, '#4E120C'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, q, 0, 7); ctx.fill(); }
  for (const [a, k] of [[1.95, .30], [1.25, .24], [1.62, .34]]) { ctx.save(); ctx.translate(Math.cos(a) * R * .76, Math.sin(a) * R * .76); dahlia(ctx, R * k); ctx.restore(); }
}
