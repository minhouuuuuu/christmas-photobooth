---
name: sticker-decoration
description: Stickers cut out of paintings by Monet and Renoir, scissors tool, touch gestures, selection, automatic placement and export of the composition. Use for the decoration page, stickers, dragging, pinching and rotating, strip frames and the final render.
---

# Decoration and stickers

- `scripts/stickers.js`: `cutOut`, `simplify`, `smoothOutline`, `put`, `touch`, `gesture`, `scatter`. Pure functions.
- `scripts/cutouts.json`: fifteen ready-made cutouts, with outlines in relative coordinates. `pixels` gives the real size in a painting 2576 px wide.

## Cutting out of a painting

```js
const bitmap = cutOut(painting, cutout.outline, { size: 460 });   // white border included, no shadow
put(ctx, bitmap, { x: .3, y: .2, width: .18, rotation: -.2 }, W, H); // the shadow always falls downwards
```

- Start from the original image at full resolution. Do not enlarge a cutout beyond 2.5 times its `pixels`: the couple, the walker and the small dahlias stay small.
- Scissors tool: finger points, `simplify(points, 3)`, closed outline, `cutOut`. Refuse a path under 24 px, with a message, never silently.

## Composing

- A composition is a serialisable object, drawn by **a single** function, `drawScene`, on screen and on export. No DOM element on top, except the selection handle.
- Positions from 0 to 1, sizes as a share of the width. No pixels in the state.
- During a gesture, redraw one fixed layer (everything except the item being held) and the item. That is what holds 60 frames per second with 40 stickers.

## Gestures

- Pointer Events, `touch-action: none` on the canvas only, `setPointerCapture`.
- Take a new starting point every time a finger lands or lifts, otherwise the item jumps.
- One gesture is one undo step, not one per movement.
- `touch` enlarges the hit area of small stickers to 44 px.

## Automatic placement

`scatter(ids, { seed, count, protectedZones })` avoids the protected rectangles and respects the three sizes. Pass **every face** in `protectedZones`. A sticker on an eye ruins the photo.

## Before approving a frame or a composition

Look at it with a real photo, at 1080 × 1920, then as a 160 px thumbnail. If it does not look good at both sizes, it does not ship.
