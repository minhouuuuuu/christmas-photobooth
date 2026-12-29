---
name: film-rendering
description: WebGL2 grain and film rendering engine of the photobooth, with ten tuned films (grain, halation, light leaks, dust, raised blacks). Use for anything related to photo filters, the live viewfinder, filter thumbnails, grain strength or photo export.
---

# Film rendering

- `scripts/film.frag`: the shader. Do not rewrite it, adjust the settings.
- `scripts/presets.json`: the ten films.
- `scripts/film.js`: `createFilm(frag)`, then `render()` and `copy()`.

Verified: the same photo and the same seed give the same pixel, and an export at twice the size keeps the same grain. Tested on photos of objects and animals, **not yet on faces**: do that first.

## Usage

```js
const film = await createFilm(frag);                        // null without WebGL2: use the fallback
film.render(photo, presets['nang-san'], { width: 1056, height: 792, seed: photoId, strength: 1, grain: 1, exposureShift: 0, leak: 1, dust: 1, mirror: true });
film.copy(ctx, x, y, w, h);                                 // applies the strength, call it right away
```

## Rules

- **A single WebGL context** for the viewfinder, the thumbnails and the export. The canvas is reused: copy the result before the next render.
- The seed comes from the photo's identifier. It never changes between the screen and the export. In the viewfinder only, change it 12 times per second.
- Viewfinder: render at 640 px wide on mobile, 960 on desktop, then enlarge. Drop one level if the render takes more than 24 ms. Never let the grain show as big squares: the enlargement must be smoothed.
- Thumbnails: the user's first photo, 160 px, rendered one by one between two frames.
- No `ctx.filter` (incomplete support in Safari).
- Without WebGL2: curve and toning through a lookup table, plus a grain tile, in a worker.
- Skin: neither grey, nor orange, nor plastic. Check at least three skin tones, in daylight, under neon light and in the evening. If a film fails, lower `split` first, then `saturation`.
- New film: it must be recognisable at first glance next to the ten others. Otherwise it is useless. No film brand in the names.
