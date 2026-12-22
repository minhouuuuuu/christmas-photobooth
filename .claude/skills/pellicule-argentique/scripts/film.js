// Rendu de pellicule en WebGL2. Un seul contexte, réutilisé pour le viseur, les vignettes et l'export.
// Usage :
//   const film = await creerFilm(fragSource);            // null si WebGL2 est absent : prévoir le repli
//   film.rendre(source, preset, { largeur, hauteur, graine, force, grain, exposition, fuite, poussiere, miroir });
//   ctx.drawImage(film.canvas, 0, 0);                    // copier tout de suite, le canvas est réutilisé

const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const CHAMPS = ['exposure', 'contrast', 'fade', 'saturation', 'temp', 'tint', 'split', 'mono', 'grain', 'grainSize', 'grainChroma', 'halation', 'bloom', 'vignette', 'leak', 'dust'];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const toile = () => document.createElement('canvas');

// Recadrage « cover », avec miroir. source : image, vidéo, ImageBitmap ou canvas
function couvrir(cible, source, w, h, miroir) {
  const sw = source.videoWidth || source.naturalWidth || source.width, sh = source.videoHeight || source.naturalHeight || source.height;
  if (cible.width !== w || cible.height !== h) { cible.width = w; cible.height = h; }
  const x = cible.getContext('2d'), e = Math.max(w / sw, h / sh);
  x.setTransform(miroir ? -1 : 1, 0, 0, 1, miroir ? w : 0, 0); x.imageSmoothingQuality = 'high';
  x.drawImage(source, (w - sw * e) / 2, (h - sh * e) / 2, sw * e, sh * e); x.setTransform(1, 0, 0, 1, 0, 0);
  return cible;
}

export async function creerFilm(frag) {
  const canvas = toile(), gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  let prog, u, tex;
  const plein = toile(), petits = [4, 16, 32].map(() => toile());
  function preparer() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ['uSrc', 'uBlur', 'uRes', 'uSeed', 'uShadowTone', 'uHighTone', ...CHAMPS.map((c) => 'u' + c[0].toUpperCase() + c.slice(1))]) u[n] = gl.getUniformLocation(prog, n);
    tex = [0, 1].map((i) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      return t;
    });
    gl.uniform1i(u.uSrc, 0); gl.uniform1i(u.uBlur, 1);
  }
  preparer();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', preparer);

  return {
    canvas,
    rendre(source, preset, { largeur, hauteur, graine = 1, force = 1, grain = 1, exposition = 0, fuite = 1, poussiere = 1, miroir = false }) {
      if (gl.isContextLost()) return false;
      if (canvas.width !== largeur || canvas.height !== hauteur) { canvas.width = largeur; canvas.height = hauteur; }
      couvrir(plein, source, largeur, hauteur, miroir);
      let avant = plein; [4, 16, 32].forEach((d, i) => { avant = couvrir(petits[i], avant, Math.max(2, largeur / d | 0), Math.max(2, hauteur / d | 0)); });
      [plein, avant].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
      const v = { ...preset, exposure: preset.exposure + exposition, grain: preset.grain * grain, leak: preset.leak * fuite, dust: preset.dust * poussiere };
      for (const c of CHAMPS) gl.uniform1f(u['u' + c[0].toUpperCase() + c.slice(1)], v[c]);
      gl.uniform3fv(u.uShadowTone, rgb(preset.shadow)); gl.uniform3fv(u.uHighTone, rgb(preset.high));
      gl.uniform2f(u.uRes, largeur, hauteur); gl.uniform1f(u.uSeed, (graine % 997) * 0.37 + 1);
      gl.viewport(0, 0, largeur, hauteur); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (force < 1) this.dernierMelange = 1 - force;      // intensité : redessiner `plein` par-dessus avec cette opacité
      else this.dernierMelange = 0;
      return true;
    },
    // Copie le résultat dans un ctx 2D en appliquant l'intensité
    copier(ctx, x = 0, y = 0, w = canvas.width, h = canvas.height) {
      ctx.drawImage(canvas, x, y, w, h);
      if (this.dernierMelange > 0) { const a = ctx.globalAlpha; ctx.globalAlpha = a * this.dernierMelange; ctx.drawImage(plein, x, y, w, h); ctx.globalAlpha = a; }
    },
  };
}
