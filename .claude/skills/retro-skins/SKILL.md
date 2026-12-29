---
name: retro-skins
description: Retro textures and scenery of the Christmas Photobooth booth, in Canvas 2D (lacquered wood, velvet curtain, brass, backlit sign, gạch bông tiles, museum frame, lace, torn or deckle-edged paper, dahlia, garland, wreath). Use whenever you draw the booth, the home screen, the viewfinder, the printing machine, a photo frame, a paper or a Christmas element.
---

# Retro skins

`scripts/skins.js` contains every texture, with no dependency. They have been rendered and checked. Do not replace them with generic CSS gradients, emojis or images found online.

**Approved visual starting point: [references/home.html](references/home.html).** Run `npx serve .` at the root and open it before coding the home screen. Port it to React components, do not start from scratch. The final result must look at least as good.

## Catalogue

| Function | Gives | Useful settings |
|---|---|---|
| `lacquer(ctx, w, h)` | Green lacquered wood, grain and varnish sheen | `base`, `seed`, `light` |
| `molding(ctx, x, y, w, h)` | Recessed panel, lit from the right | `e` thickness, `strength` |
| `curtain(ctx, w, h)` | Pleated velvet, computed pixel by pixel | `open` 0 to 1, `color`, `folds`, `res` |
| `brass`, `screw`, `slot` | Plate, screw, slot the strip comes out of | `radius` |
| `sign(ctx, x, y, w, h, text)` | Backlit paper, text fitted to the width | `size` |
| `cementTile(size)` then `floor(…, tile)` | Cement tile, then a floor in perspective | colours `a b c d`, `across`, `vanishing` |
| `museumFrame(ctx, w, h)` | Carved frame, beads, dahlias in the corners | `e` thickness, `tint` |
| `lace(ctx, w, h)` | Openwork lace edge, transparent in the centre | `e`, `color` |
| `tornEdge`, `deckleEdge` | `Path2D` to pass to `paper` or to `clip()` | `roughness`, `step`, `hollow`, `seed` |
| `paper(ctx, w, h)` | Old paper with fibres and shadow | `outline`, `tint`, `age` |
| `dahlia(ctx, R)` | Emblem and shutter | `closed` 0 to 1, `color` |
| `garland`, `wreath` | Christmas | `bulbs`, `arrow`, `glow(n)` to twinkle |
| `grainTile()` | Grain of the page, in `soft-light` at 0.45 | `strength` |

## Rules

- **Three layers for the booth**: behind (body, interior, floor), curtain, front (mouldings, sign, garlands). Only the curtain is redrawn during the animation.
- **Bake what does not move.** Draw once at display size × `devicePixelRatio` (maximum 2), then keep the bitmap. Never recompute a texture on every frame, except the curtain.
- The curtain opens by **bunching up**: animate `open` from 0 to 0.92 in 950 ms with a slowed end. No sliding as one block. Pass `res: .5` during the animation, then redraw once at `res: 1`.
- The light comes **from the right and from above**, as in *Argenteuil*. Shadows on the ground fall to the left. A texture lit from the other side breaks everything.
- No pure black, no pure white over a large area.
- The shutter keeps a fixed touch size (brass ring of at least 72 px): only the flower closes inside it.
- For a new texture: same signature, same reproducible seed, same light direction, and a screenshot next to the others before accepting it.
- Christmas stays elegant: warm garland, fir wreath, red dahlias. No garish red and green, no Santa Claus, no emoji snowflakes. The dressing comes off with a single setting, `SEASON`.

## Tết (`SEASON = 'tet'`, the current dressing)

`references/home.html` and the rule above describe the Christmas booth. For Tết, start from:

- `src/lib/skins/tet.ts`: `TINTS` (the colours of the booth), `lantern`, `maiPanel`.
- `src/lib/skins/flowers.ts`: `flower`, `bud`, `leaf`, `petal`, `branch` (`seed`, `flowers`, `spread`, `size`, `thick`).
- Palette: son (vermilion) `#B3321F`, hồng điều (festive red) `#A3281E`, đào (peach blossom) `#E58A9B`, mai (apricot blossom) `#F0B92E`, điệp (shell-coated) paper `#F4EBD6`, cánh gián (cockroach-wing brown) lacquer `#4A241A`, lá dong (wrapping leaf) `#4F6B3A`, chàm (indigo) `#2C4460`.
- Vietnamese, not Chinese: no Chinese character, no dragon, no Chinese knot. Lanterns from Hội An, papers from the north, lacquer.
- Petals without a notch: a notch at the tip turns them into Japanese cherry blossom.
- No fir green with red over large areas: it falls back into Christmas.
- Few elements. The empty space around them is part of the drawing.
- Look at every drawing on `/dev/catalogue`.
