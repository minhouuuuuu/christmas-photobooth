---
name: clean-ui
description: Interface rules of the Christmas Photobooth (Vietnamese typography, buttons, colours, mobile layout, credit) and visual check before approval. Use every time you create or change a screen, a button, a text, a panel or a font.
---

# Clean interface

The reference site the owner dislikes has stretched letters and badly finished buttons. This file exists so that it does not happen here.

## Tokens

`src/app/tokens.css` is the only source of colours, sizes and radii in the site. [tokens.css](tokens.css), next to this file, is the set it started from. No hard-coded value in a component.

## Typography

- One font everywhere, San Francisco, taken from the system: `--font` in `src/app/tokens.css`. Interface, titles, sign, captions, stamp, signature, added texts. No font file: Apple's licence forbids serving it. Android shows Roboto, Windows Segoe UI.
- In a canvas, go through `setFont()` or `fitText()` from `src/lib/font.ts`, never `ctx.font` directly.
- Hierarchy comes from size and weight: 400 for reading, 500 for the sign, captions and signature, 600 for titles and buttons. No 700, no italics.
- Test sentence, at every size: **"Thược dược ở Đà Lạt, trời đẹp lắm. Nắng ấm, gió nhẹ."** An accent that is cut off, shifted or of another weight is a blocking bug.
- No condensed font, no `scaleX`, no `font-stretch`, no negative letter spacing below 24 px on screen. Above that: from -0.015 to -0.025em.
- Line height of at least 1.25 on titles, 1.5 on text.

## Buttons

- Primary (dahlia), secondary (paper and thin rule), quiet (text). A single primary per screen.
- 48 px high, 8 px radius, weight 600 at 16 px, four words at most, action verb. The radius rule was replaced in the site by rounded buttons with an engraved rule (see `docs/STATUS.md`).
- Exception: placed on the red curtain, the primary is inverted, paper background and ink text.
- Six states drawn: idle, hover, focus, pressed, busy, disabled. A busy button keeps its width.

## Layout

- One screen, one task, with no vertical scrolling from 360 × 640 up. Use `100svh` and the `env(safe-area-inset-*)` margins.
- On mobile, the photo stays visible while decorating.
- No card to group two buttons. Space and alignment are enough.
- `lucide-react` icons, stroke 1.5. No emoji, no Unicode glyph.

## Credit

"Làm bởi Nguyen Minh", "Fait par Nguyen Minh" or "Made by Nguyen Minh" depending on the language. The name is a link to `https://nguyen-minh.dev`, in a new tab with `rel="noopener"`. Present at the bottom left of the home screen, on the final screen (since removed there, see `docs/STATUS.md`) and on the credits page, plus `<meta name="author">`. Discreet, readable, never printed on the user's photo.

## Check before saying "done"

1. Screenshots at 360 × 640, 390 × 844, 768 × 1024, 1024 × 700, 1440 × 900.
2. **Really look at them**, one by one, and list three flaws. If there are none, you have not looked hard enough.
3. Fix, then start over once.
4. Keyboard only, then reduced motion, then sound off.
5. Remove one element.
