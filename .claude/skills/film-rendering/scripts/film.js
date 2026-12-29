// Film rendering in WebGL2. A single context, reused for the viewfinder, the thumbnails and the export.
// Usage:
//   const film = await createFilm(fragSource);            // null if WebGL2 is missing: plan a fallback
//   film.render(source, preset, { width, height, seed, strength, grain, exposure, leak, dust, mirror });
//   ctx.drawImage(film.canvas, 0, 0);                     // copy right away, the canvas is reused

const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FIELDS = ['exposure', 'contrast', 'fade', 'saturation', 'temp', 'tint', 'split', 'mono', 'grain', 'grainSize', 'grainChroma', 'halation', 'bloom', 'vignette', 'leak', 'dust'];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const makeCanvas = () => document.createElement('canvas');

// “cover” cropping, with mirror. source: image, video, ImageBitmap or canvas
function cover(target, source, w, h, mirror) {
  const sw = source.videoWidth || source.naturalWidth || source.width, sh = source.videoHeight || source.naturalHeight || source.height;
  if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
  const x = target.getContext('2d'), e = Math.max(w / sw, h / sh);
  x.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? w : 0, 0); x.imageSmoothingQuality = 'high';
  x.drawImage(source, (w - sw * e) / 2, (h - sh * e) / 2, sw * e, sh * e); x.setTransform(1, 0, 0, 1, 0, 0);
  return target;
}

export async function createFilm(frag) {
  const canvas = makeCanvas(), gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  let prog, u, tex;
  const full = makeCanvas(), minis = [4, 16, 32].map(() => makeCanvas());
  function prepare() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ['uSrc', 'uBlur', 'uRes', 'uSeed', 'uShadowTone', 'uHighTone', ...FIELDS.map((c) => 'u' + c[0].toUpperCase() + c.slice(1))]) u[n] = gl.getUniformLocation(prog, n);
    tex = [0, 1].map((i) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      return t;
    });
    gl.uniform1i(u.uSrc, 0); gl.uniform1i(u.uBlur, 1);
  }
  prepare();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', prepare);

  return {
    canvas,
    render(source, preset, { width, height, seed = 1, strength = 1, grain = 1, exposureShift = 0, leak = 1, dust = 1, mirror = false }) {
      if (gl.isContextLost()) return false;
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      cover(full, source, width, height, mirror);
      let previous = full; [4, 16, 32].forEach((d, i) => { previous = cover(minis[i], previous, Math.max(2, width / d | 0), Math.max(2, height / d | 0)); });
      [full, previous].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
      const v = { ...preset, exposure: preset.exposure + exposureShift, grain: preset.grain * grain, leak: preset.leak * leak, dust: preset.dust * dust };
      for (const c of FIELDS) gl.uniform1f(u['u' + c[0].toUpperCase() + c.slice(1)], v[c]);
      gl.uniform3fv(u.uShadowTone, rgb(preset.shadow)); gl.uniform3fv(u.uHighTone, rgb(preset.high));
      gl.uniform2f(u.uRes, width, height); gl.uniform1f(u.uSeed, (seed % 997) * 0.37 + 1);
      gl.viewport(0, 0, width, height); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (strength < 1) this.lastMix = 1 - strength;      // strength: draw `full` again on top with this opacity
      else this.lastMix = 0;
      return true;
    },
    // Copies the result into a 2D ctx, applying the strength
    copy(ctx, x = 0, y = 0, w = canvas.width, h = canvas.height) {
      ctx.drawImage(canvas, x, y, w, h);
      if (this.lastMix > 0) { const a = ctx.globalAlpha; ctx.globalAlpha = a * this.lastMix; ctx.drawImage(full, x, y, w, h); ctx.globalAlpha = a; }
    },
  };
}
