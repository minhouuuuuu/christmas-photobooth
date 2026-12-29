<!-- The original brief, translated from French. A historical document: the site has moved on since, see docs/STATUS.md for the decisions that replaced parts of it. File and skill names are those of the time. -->

# Christmas Photobooth: a photo booth set inside a painting

You are the product, design and front-end lead of this project. You are building a free web photobooth, first for someone close to me, then for my friends, with users who are mostly Vietnamese and on their phones. No account, no payment, no backend. The level expected: an object you want to send to someone, not a technical demo.

The name is **Christmas Photobooth**, in all three languages, in a single constant `APP_NAME`.

The credit is **"Fait par Nguyen Minh"** (Made by Nguyen Minh), with a link to **https://nguyen-minh.dev** (details in the `ui-propre` skill).

**How to work with me**
- I am a full-stack developer (React, Next.js, TypeScript, Tailwind, Vitest, Vercel) and a native Vietnamese speaker. Talk to me in French, without explaining the basics.
- Start by reading this document in full, looking at `refs/` and `public/paintings/`, then propose a short plan. Code nothing before I agree to that plan.
- Move forward phase by phase (section 13). One clean commit per coherent step. Stop and show me screenshots at the end of phases 2, 3 and 5: those are the phases where the eye matters more than the tests.
- If a decision is not covered here, choose, say so in one line, carry on.
- **Five skills are already in `.claude/skills/`, with tested code. Read them before phase 1 and start from their code, do not reinvent it.** Convert it to TypeScript while keeping the behaviour.

| Skill | Contains |
|---|---|
| `skins-retro` | Every texture of the booth, and **`references/accueil.html`, the reference home screen that already works** |
| `pellicule-argentique` | The grain shader, ten tuned films, the WebGL2 engine |
| `seance-musique` | Tempo detection of an mp3, schedule of the poses, sound effects, printing scene |
| `deco-stickers` | Fifteen ready-made cutouts from the paintings, scissors, gestures, automatic placement |
| `ui-propre` | Tokens, Vietnamese typography, buttons, credit, visual check |

---

## 1. The four references, and what we keep from them

I had them audited. Take the mechanics, never the code, the images, the texts or the names.

| | What works, to keep | What is missing, to do better |
|---|---|---|
| **No. 1, the main reference** christmas-photobooth-lemon.vercel.app | A real booth: sign, display case, curtain, checkerboard floor. Click, the curtain opens, you can already see the camera at the back, then you zoom into it. Everything fits on one screen. During the countdown, the previous photo appears for a few moments, already developed, in the centre of the viewfinder. The strip comes out of a slot (about 4 s). 9:16 video of the moment. Strip in the true 2 × 6 inch format, 300 DPI. Living caption ("3 days until Christmas"). | No decoration. Only two renderings (B&W, colour). You redo everything or nothing. No native sharing. Black background, no scenery around. |
| **No. 2, the session to music and the printing** mistletoephotobooth.org | The music leads the session: three ticks, then eight poses taken on the beats of the song, one every 2 to 3 s. A guide announces each pose ("Hands on cheeks"), a bar fills up until the flash. Then the machine prints **two strips of four** with a real motor noise, and each one drops into the tray with a "thud". The viewfinder is framed with lace. 74 frames, previewed with your own photos. The video keeps the music. | A large share of the frames is paid ($3.99), with a "VIP / PREVIEW" watermark across your face. An account to create. No stickers to place yourself. Grain in big square pixels in the viewfinder. Condensed titles in capitals. Aluminium machine standing on nothing. |
| **No. 3, the stickers and the grain** cyanotypeme.vercel.app | Textured, grainy background that gives the whole page a material. 50 stickers placed one by one, moved, rotated, enlarged with a single handle. Free text in 4 typefaces. On mobile, everything fits on one screen with tabs under the photo. | A single colour. The stickers are flat silhouettes, without material. Its interface fonts (Instrument Sans, DM Mono) lack the Vietnamese characters. |
| **No. 4, the decoration system** celfstudiobooth.com | The "final touches" step: format, layout, frame, rendering, background paper, finish. The photographic papers (denim, corduroy, satin). The result looks finished right away. | See below. |

**Why celfstudio feels "vibe coded", so as not to do the same**
- The stretched type comes from two lines of CSS: `font-family: "Arial Narrow"` as first choice, plus a negative `letter-spacing` (−3.3 px on the 60 px title). It is a condensed system font, then squashed.
- Unicode glyphs serve as icons (▯ ▦ ↶ ✦), so their size and weight change with the device.
- Six cards numbered 01 to 06 although the order does not matter at all, with a hole to the right of card 02.
- The paper swatches are 24 px on desktop.
- On mobile, the decoration page is 2.2 screens long: when you choose a finish at the bottom, you no longer see the photo.
- The finishes are ready-made scatterings. You can move a gem, not add one of your choice.
- Four photo renderings, with no strength setting.
- Three seconds per pose, no way to redo a single photo.
- On a screen 768 px high, the shutter button is below the fold.

---

## 2. The concept

**A photo booth planted inside an impressionist painting, on the banks of the Seine, and run by an old Vietnamese tiệm ảnh (photo studio).**

The link between the two worlds already exists: the dahlia that Monet paints in Argenteuil in 1873 is the *thược dược*, the flower of Tết bouquets in Hanoi. The dahlia is therefore the emblem of the site: favicon, shutter, seal on the back of the photos.

**The signature idea: you cut your stickers out of the painting.** A dahlia by Monet, the couple strolling at the bottom of the garden, a boatman by Renoir, a sailboat. Stickers ready to stick, and a scissors tool to cut out any piece of painting yourself. That is where the boldness goes. All the rest of the interface stays calm.

**The moment you tell your friends about: the session to music.** The song starts, the booth tells you what to do, it photographs you on the beats, then you hear the machine print and you see two strips fall. **One for you, one for the other person.**

**Christmas, without caricature.** Garland of warm bulbs, fir wreath with red dahlias, red velvet, lit sign. It is a Monet garden on Christmas Eve, not a supermarket window: no Santa Claus, no emoji snowflakes, no garish red and green. Default caption of the strip: "Còn 3 ngày nữa là Giáng sinh" (3 days until Christmas), then the date once Christmas has passed. All the dressing comes off with a `SAISON` setting, so that the site lives all year round.

Three words to decide when in doubt: **minimal, elegant, tactile.** The richness is in the material (paint, grain, paper), never in the interface.

---

## 3. The paintings, background of the site

Four files in `public/paintings/`. All come from the National Gallery of Art (Washington), in CC0 open access.

| File | Work | Role | Mobile `object-position` |
|---|---|---|---|
| `bg-3.jpg` | Claude Monet, *Argenteuil*, c. 1872 | **Home and booth.** Large empty sky, and a path in the foreground: the booth stands on it. | `80% 60%` |
| `bg-4.jpg` | Claude Monet, *The Artist's Garden in Argenteuil (A Corner of the Garden with Dahlias)*, 1873 | **Developing and printing.** | `47% 50%` |
| `bg-1.jpg` | Claude Monet, *The Seine at Giverny*, 1897 | **Decoration.** It is the calmest, it does not fight with the photo. | `70% 50%` |
| `bg-2.jpg` | Auguste Renoir, *Oarsmen at Chatou*, 1879 | **Optional** through "Đổi tranh" (Change painting). Too busy to be a default background. | `40% 50%` |

**Rules**
- Full screen, `object-fit: cover`, height in `100svh`. Never blurred, never covered with a purple gradient or a white veil: the painting stays a painting.
- When the booth opens, the painting turns to dusk (ink layer `#26281D` at 55 %, multiply mode, 700 ms) so that the viewfinder is the only source of light.
- "Đổi tranh" changes painting with a 900 ms fade and recolours the accents (see tokens).
- A real museum label at the bottom right: artist, title, date. It is the only text placed there, and it is useful.
- **Readability.** Measurements made on the real images: only the skies of `bg-1` and `bg-4` can carry a large title in ink directly on the paint (3.6:1 at worst). On `bg-2` and `bg-3`, or for any running text, the text goes on a support: sign, label, paper.
- **Grain of the page.** A 256 px tile of monochrome noise, generated once, repeated, in `mix-blend-mode: soft-light`, opacity 0.45. It covers the painting and the booth together, so that they seem made of the same material. It covers neither the interface panels nor the photos (they have their own grain). No full-screen `feTurbulence`, too heavy on mobile.
- `sharp` script: each painting in AVIF and WebP, widths 900, 1600, 2560, plus a 24 px blurred placeholder in base64. Keep the original for cutting out stickers.

---

## 4. Art direction

### Colours
Sampled from the paintings. No other colour without a reason.

```css
:root {
  --encre:      #26281D; /* ink: shadow of the trees in Argenteuil. Replaces black everywhere */
  --papier:     #F3F5EC; /* paper: slightly green white, clouds of the garden. No cream, no beige */
  --nuage:      #D9DCC8; /* cloud: secondary surfaces, separators */
  --feuillage:  #3F4A34; /* foliage: lacquered wood of the booth */
  --dahlia:     #9A2F22; /* main action, curtain */
  --seine:      #326384; /* selection, links, focus */
  --canot:      #C4552F; /* rowing boat, rare: recording dot, digits of the printed date */
}
```
Contrasts checked on `--papier`: encre 13.6, feuillage 8.5, dahlia 6.8, seine 5.9. `--canot` is at 4.1: never for small text. A single accent colour visible at a time per screen.

### Typography
Constraint no. 1 is Vietnamese. **Check that each font has the `vietnamese` subset before using it.** These lack the characters: Courier Prime, Instrument Sans, Instrument Serif, DM Mono, Bodoni Moda, Gloock, Italiana. With them, "Nắng" is displayed with two fonts mixed together.

| Role | Font | Why |
|---|---|---|
| Titles, label | **Old Standard TT** 400 and italic | Drawn from the books printed at the time of these paintings |
| Interface | **Be Vietnam Pro** 400, 500 | Designed for Vietnamese, wide, crisp |
| Sign only | **Pinyon Script** | The copperplate script of old photo studios |
| Stamp and caption of the strip | **Xanh Mono** | Typewriter face drawn in Vietnam |

Fonts offered for decorative text: Pinyon Script, WindSong, Dancing Script, Patrick Hand, Yeseva One, Old Standard TT italic, Xanh Mono. Load them only when the text tab opens, and wait for `document.fonts.load()` before drawing in the canvas.

Scale: 13, 16, 20, 28, 40, 56. Minimum body size 16 px, 13 px only for the label.

Forbidden:
- any condensed font, any `font-stretch`, any `scaleX` on text;
- any negative `letter-spacing` below 28 px, and never more than −0.01em above that;
- labels in spaced capitals;
- a `line-height` under 1.25 on a title, or a tight `overflow: hidden`: the double accents (ắ, ề, ỗ) would be cut off.

### Buttons and controls
A single system, three variants. Only exception: placed on the red curtain, the primary button is inverted, paper background and ink text.
- **Primary**: dahlia background, paper text. A single one per screen.
- **Secondary**: paper background, 1 px ink rule, ink text.
- **Quiet**: ink text underlined on hover.

Height 48 px (44 minimum for an icon alone), radius 8 px, Be Vietnam Pro 500 at 16 px, normal spacing, four words maximum. No pill buttons. Visual choices (paper, film, frame) are presented as thumbnails of at least 64 px that show the real result, with their name below.

Icons: `lucide-react`, stroke 1.5, or home-made SVG. No Unicode glyph, no emoji, no decorative star in the interface.

### What looks "AI-generated" and that I refuse
Cream background with a terracotta accent, cards all identical with very rounded corners, uniform grey shadow, frosted glass, steps numbered for no reason, small mono capitals above every title, arrows stuck to every button, every block fading in upwards.

### Motion and sound
- Movement answers a gesture: the curtain, the print, the paper you turn over. Curve `cubic-bezier(.2,.7,.2,1)`, 200 ms for the interface, 700 to 900 ms for the strong moments.
- `prefers-reduced-motion`: everything becomes a 150 ms fade, no step is lost.
- Sound is part of the product, see 5.4 and section 7. Mute button always visible, preference remembered, no sound before a gesture.

---

## 5. The journey

A single route, a single state machine: `home → booth → review → print → decorate → finish`. **Do not change URL path between the stages**: WebKit has had bugs that ask for the camera again or cut it off on navigation. Use `history.pushState` on the same path so that the phone's back button goes back one stage instead of leaving. A single camera stream, cleanly cut when leaving `review`.

### 5.1 Home
```
┌──────────────────────────────────────────────────────┐
│ ·  ·  ·  ·  garland   ·  ·  ·  ·  ·  ·  ·    VI ▾  ♪ │
│                              ┌ Christmas Photobooth ┐ │
│   sky of Argenteuil,         ├──────┬──────┬────────┤ │
│   left empty                 │ case │curtain│ wreath │ │
│                              │ strip│      │ paper  │ │
│   sailboats on the Seine     │ slot │[Vào  │ 8 kiểu │ │
│                              │ tray │ chụp]│        │ │
│                              └──────┴gạch bông───────┘ │
│ Làm bởi Nguyen Minh   Đổi tranh       Monet, Argenteuil│
└──────────────────────────────────────────────────────┘
```
- **Start from `skins-retro/references/accueil.html`.** The booth is on the right, standing on the path. The sky and the Seine stay free on the left: that emptiness is what makes the screen elegant, put nothing there.
- The booth: lacquered wood in foliage green (in the spirit of *sơn mài*, soft reflections), sign in backlit paper, dahlia velvet curtain with real folds, display case with a sample strip. **The floor is not a checkerboard but *gạch bông*,** the patterned cement tile of Vietnamese houses, in perspective.
- It must look as if it were *inside* the painting: sampled colours, no pure black, shared grain, shadow on the ground going to the left like that of the trees on the path.
- Mobile (390 × 844): keep only the sign and the door. The side panels disappear, the button falls under the thumb.
- Main action "Vào chụp" (Step in). Quiet action "Tải ảnh lên" (Upload photos). The credit and the label. Nothing else.
- On click: camera request, curtain that tightens to the sides (the folds bunch up, it does not slide as one block), you catch sight of your own face at the back of the booth, then a continuous zoom to the full-frame viewfinder.

### 5.2 Booth
- **The viewfinder is a museum frame** hung at the back of the booth, in carved wood with a patina: during the session, you are the painting. Mirrored image, with **the chosen film applied live** (WebGL on the video, 30 fps aimed for, 24 minimum, fine grain and never in big pixels).
- Two ways to take your picture:
  - **Theo nhạc** (to music), by default: 8 poses, 2 strips of 4.
  - **Thong thả** (at your own pace): 4 poses, 3 squares or 6 on a sheet, self-timer of 3, 5 or 10 s.
- Before starting, on a single line: the mode, who with (Một mình, Hai đứa, Cả nhóm: alone, two of us, whole group), the music, screen flash, front or back camera. The default choices are good, you can start without touching anything.
- **The shutter is a dahlia.** On each beat, a ring of petals closes. The digit is also shown large: the flower never carries the information alone.
- As in reference no. 1: after each pose, the developed photo appears briefly in the centre of the viewfinder (1.4 s at your own pace, 0.7 s with music to leave time to change pose).
- The screen flash turns the whole screen warm white when the photo is taken. Useful in the evening, on a phone.
- The shutter and the viewfinder always fit on the screen together, from 360 × 640 and 1024 × 700 up.
- No remote mode in this version. Just keep `CaptureSource` as an interface, to be able to plug something else in later.

**How it goes with music**
1. Three ticks of a wooden metronome, at the tempo of the song.
2. The music starts. The name of the first pose is already displayed.
3. One photo every 2.2 to 3 s, always on a first beat. Eight segments under the viewfinder, the current segment fills up until the flash.
4. Last pose, the music resolves on its cadence instead of being cut, then on to the contact sheet.

**The pose guide**
- The name of the pose large under the viewfinder, plus a small line sketch in a corner, like a painter's pencil study. The next pose is announced in small type as soon as the photo is taken.
- Three sets of eight, in a data file that is easy to extend. You can shuffle, skip, or turn off the guide.

| Hai đứa (two of us) | Một mình (alone) | Cả nhóm (group) |
|---|---|---|
| Tựa đầu vào nhau | Cười thật tươi | Khoác vai nhau |
| Nhìn vào mắt nhau | Ngửi một bông hoa | Cùng chỉ vào một người |
| Ghép trái tim | Nghiêng đầu | Giả vờ ngạc nhiên |
| Thì thầm bí mật | Giơ hai ngón tay | Xếp chồng đầu lên nhau |
| Thơm má | Phồng má | Nhìn hết lên trời |
| Cụng trán | Nháy mắt | Làm mặt xấu |
| Làm mặt xấu | Làm mèo | Ôm nhau thật chặt |
| Tự do! | Tự do! | Tự do! |

### 5.3 Choosing the poses
- Contact sheet of the photos. With music it shows for 3 s then the machine starts by itself, unless you touch it.
- **You can redo a single pose**, reorder them, move a photo from one strip to the other, crop again.
- Import follows the same screen: several files, HEIC accepted (`heic-to`, loaded on demand), EXIF orientation respected.

### 5.4 Printing: the machine prints in front of you
It is the most important scene of the site after the home screen. It must make you want to turn the sound up.

- The wall of the booth on the street side: green lacquer, brass slot, indicator light, wooden tray below. Not an aluminium machine on an empty background, we stay in the painting (`bg-4`, the dahlia garden).
- **Timeline** per strip: click, motor 2.8 s while the strip comes down **in small jolts synchronised with the noise**, cut, fall, "thud" in the tray. The second strip follows and falls onto the first, askew.
- The fall is a real little piece of physics: gravity, slight rotation, bounce of 2 to 4 px, friction against the other strip. Final position drawn from the seed, so reproducible.
- The image comes out still pale and builds up during the fall, as in a developer bath.
- Short vibration at the moment of the "thud" if the device allows it.
- One tap speeds up, a second one skips straight to what follows. With reduced motion: both strips appear in the tray, with the sound.
- At the end of the scene, you can touch a strip to take it in hand. Labels: "Một cho bạn" (One for you) and "Một cho người ấy" (One for them).

### 5.5 Decoration
The heart of the product, section 8.

### 5.6 Finish
Three gestures: **Lưu ảnh** (Save photo), **Chia sẻ** (Share), **In** (Print). Then "Lưu video" (Save video) and "Chụp tiếp" (Shoot again). Section 9.

---

## 6. The film engine

I need real grain, not a CSS filter. The `pellicule-argentique` skill contains the shader, the settings and the engine, rendered and checked in WebGL2 on photos of objects and animals, not yet on faces: start from there, do not invent another recipe.

**What makes this grain believable**
- It depends on the light: strong in the midtones, discreet in the whites.
- Its size is relative to the image (reference 1200 px wide), so identical on screen and on export.
- It is stable for a given photo (fixed seed), and animated only in the viewfinder (new seed at 12 fps).
- It comes with its accidents: orange halation around the lights, raised blacks, split toning, light leaks, dust.

**Ten films** (`lib/film/presets.ts`), with names of our own, no film brand:

| Name | Character |
|---|---|
| Nắng sân | Afternoon sun, warm, fine grain. **Default** |
| Sông Seine | Lilac blue, soft contrast |
| Thược dược | Full colours, deep reds |
| Đà Lạt sớm | Mist, cold green, washed out |
| Sài Gòn đêm | Green shadows, strong halation, coarse grain |
| Album 1998 | Neighbourhood lab print, orangey, light leak |
| Hết hạn | Expired film, magenta, dirty |
| Tiệm ảnh | Studio B&W, warm tone |
| Phố cổ 3200 | Pushed B&W, very grainy |
| Xanh lam | Cyanotype |

Fine settings, five sliders and not one more: film strength, grain, exposure, light leak, dust. Plus the "printed date" switch: seven-segment digits drawn in SVG, colour `--canot`, slight halo, format `22 12 '26`.

Long press on the photo: see the original. Each film is shown as a thumbnail with **the user's first photo**, not a sample image.

Technical rules:
- a single shared WebGL2 context, reused for the viewfinder, the thumbnails and the export;
- do not use `ctx.filter`, absent or incomplete depending on the version of Safari. The halation blur comes from a stepped reduction (1/4, 1/16, 1/32) read back linearly;
- handle `webglcontextlost`;
- without WebGL2, fall back to LUT processing and a grain tile in a worker, never a broken screen;
- test on faces with different skin tones, in daylight and under neon: skin must turn neither grey nor orange. Adjust the settings if needed, not the structure of the shader.

---

## 7. Music and sound effects

**The main song is my mp3 file.** I drop it in `public/audio/music.mp3`. If it is not there yet, ask me for it and move on with the metronome of the skill. Assume neither its title nor its tempo: use the `/dev/tempo` page described in `seance-musique`, and have me approve it by ear.

| Song | Role |
|---|---|
| **My mp3** | Default |
| **Je te veux**, Erik Satie, c. 1900 | Royalty-free waltz, from the time of the paintings. The ready-made replacement |
| **Jingle Bells**, 1857, as a music box | Optional, in December |
| **Nhạc của bạn** (Your music) | The user picks a file on their device. It is never sent |

**Rights.** Having an mp3 does not give the right to broadcast it online. So:
- add `public/audio/music.mp3` to `.gitignore`, so that it does not end up in a public repository;
- each song carries a `droitsConfirmes` (rights confirmed) field. Before going online, ask me to confirm for mine. Without confirmation, the public version plays *Je te veux*;
- for songs in the public domain, the score is free but not necessarily the recording: our own performance, or a CC0 recording.

Excerpt of 25 to 30 s, under 500 KB, loaded only when entering the booth. The tempo map decides the rhythm: one photo every 2.1 to 3 s, always on a first beat.

**Sound effects**: fabric of the curtain, flick of the switch, wooden metronome, mechanical shutter, printing motor, rubbing paper, cut, paper falling into wood, scissors, paper turned over. Start with `bruitages.js`, which synthesises them all and varies each time. Let me listen to them in phase 3: those that sound wrong will be replaced with CC0 recordings.

**Synchronisation**
- The audio clock (`AudioContext.currentTime`) is the only clock of the session. No `setTimeout` decides on a photo.
- Each song has its map: `{ bpm, tempsParMesure, premierTemps, debut }`. `calendrier()` deduces all the rest from it.
- Compensate `outputLatency` when it is available: a Bluetooth headset can be 200 ms late.
- Unlock the audio inside the "Vào chụp" click. On iPhone, the silent switch can cut WebAudio: set `navigator.audioSession.type = 'playback'` when it exists.
- **The session must remain perfectly playable without sound**: written pose, segments, petals, digit.
- The music drops by 8 dB during printing to let the machine speak.

---

## 8. The decoration

### 8.1 Layout
- **Desktop**: the composition on the left, on the painting, with the shadow of laid paper. An opaque paper panel on the right, 420 px, one active tab at a time.
- **Mobile**: the composition takes up the top and **always stays visible**. Tabs below, content in a scrolling row. Nothing to scroll vertically: `scrollHeight` equals the height of the screen.
- Tabs: **Phim** (film), **Nền** (background), **Khung** (frames), **Sticker**, **Chữ** (text), **Bút** (drawing). On the composition itself: undo, redo, turn the photo over.

### 8.2 Gợi ý (Suggestions), the ready-made compositions
You arrive in the decoration with a composition that is already pretty. A "Gợi ý" row offers nine, which set film, background, frame and stickers in one go. Everything stays editable, and a button reshuffles the layout.

1. **Giáng sinh bên sông** (Christmas by the river), default in December: red velvet, garland, wreath, dahlias cut out of Monet
2. **Vườn thược dược** (Dahlia garden): dahlias cut out of Monet, garden background
3. **Bên sông** (By the river): sailboats, boatman, Giverny background
4. **Tiệm ảnh cũ** (Old photo studio): B&W, deckle edge, photo corners, stamp
5. **Hà Nội tháng Chạp** (Hanoi in the twelfth lunar month): hoa đào (peach blossom), giấy dó (handmade paper), red
6. **Cà phê vỉa hè** (Pavement coffee): red stool, phin (coffee filter), gạch bông
7. **Thư tay** (Handwritten letter): envelope, stamp, seal, ribbon
8. **Hẹn hò** (Date): satin, bows, pearls, the couple from the painting
9. **Tối giản** (Minimal): the strip alone, soft shadow, a date

Automatic placement follows rules: higher density in two opposite corners, sizes in three tiers, rotation of ±18°, **never on a face**. Use `FaceDetector` if it exists, otherwise consider the upper central third of each pose as a protected area.

### 8.3 Stickers
**"Cắt từ tranh" (Cut from the painting) collection.** Fifteen ready-made cutouts in `deco-stickers/scripts/decoupes.json`: the couple in the garden, the house with blue shutters, a bouquet and five dahlias, two sailboats, the manor, the woman out walking, the lady in the hat, the man in the boater, the tall tree. Add more with the scissors tool.

**Scissors tool.** You open a painting large, you zoom, you trace with a finger around what you want, the outline closes and smooths itself (Douglas-Peucker then Catmull-Rom), and the piece becomes a sticker with its white border and a small paper sound. Filed under "Của mình" (Mine). The user can also import a PNG.

**Drawn collections**, in original SVG, about 8 to 12 shapes each:
- **Hoa** (Flowers): thược dược, sen, đào, mai, cúc họa mi, phượng, hoa sữa, loa kèn (dahlia, lotus, peach, apricot, daisy, flame tree, milk flower, lily)
- **Giáng sinh** (Christmas): fir branch, holly, mistletoe, glass bauble, candy cane, gingerbread man, bell, stocking, candle, paper star
- **Nơ và ren** (Bows and lace): satin bows, long ribbon, doily, corner lace, ruffle
- **Lấp lánh** (Sparkle): puffy stars, glints, pearls, gems, hearts
- **Giấy tờ** (Paper things): washi, yellowed tape, stamps, postmark, ticket, paper clip, clip, pin, sealing wax, photo corners
- **Việt Nam**: nón lá, phin, đèn lồng Hội An, đèn ông sao, ghế nhựa đỏ, xe máy, quạt con cóc, tò he, bao lì xì, bánh chưng (conical hat, coffee filter, Hội An lantern, star lantern, red plastic stool, motorbike, vintage electric fan, dough figurine, lucky money envelope, rice cake)
- **Bạn nhỏ** (Little friends): cat, rabbit, buffalo calf, goldfish, butterfly, dragonfly
- **Chữ** (Words): "nhớ em", "của mình", "trời đẹp ghê", "đi chơi không?", "thương" (miss you, mine, what lovely weather, want to go out?, affection)

**One shape, seven materials.** That is what multiplies the catalogue and takes it beyond simple clipart. Each drawn shape can be rendered as: cut paper, **paint** (the shape is filled with a piece of the chosen painting), embroidery, chrome, enamel, velvet, cyanotype. Rendered once to a bitmap, cached by key `shape + material + colour`.

**Handling**
- One finger moves, two fingers rotate and enlarge. With a mouse: a single handle to rotate and enlarge, wheel for the size.
- Touch area of at least 44 px, even for a tiny sticker.
- Contextual bar: duplicate, flip, material, bring forward, send backward, delete. Keyboard: arrows, `[` and `]`, `Delete`, `Cmd+Z`, `Cmd+Shift+Z`.
- Slight snapping to the centre and the edges, short vibration if available.
- A sticker can go **behind** the strip: that is what gives depth.
- Unlimited undo within the session. No confirmation to delete, since you can undo.

### 8.4 Backgrounds
- The four paintings, which can be cropped.
- Textures generated or photographed in CC0: giấy dó, gạch bông (four patterns), denim, satin, corduroy, gingham, lace, folded kraft paper, graph paper, cork, light wood.
- Plain colour picked with an eyedropper **from the painting**.
- Every background receives a consistent cast shadow from the strip: light at the top left, two layers of shadow.

### 8.5 Frames and formats
Internal rendering at twice 300 DPI:

| Format | Canvas | Photos | Margins |
|---|---|---|---|
| Strip of 4 poses (2 × 6 in), with music: twice | 1200 × 3600 | 4 × 1056 × 792 | top and sides 72, between 36, bottom 252 |
| Strip of 3 squares (2 × 6 in) | 1200 × 3600 | 3 × 1056 × 1056 | top and sides 72, between 54, bottom 252 |
| Sheet of 6 poses (4 × 6 in) | 2400 × 3600 | 6 × 1092 × 1092 | top and sides 72, columns 72, rows 36, bottom 180 |

- **With two strips** (the default result with music): side by side, crossed, fanned out, or one in front and one behind. Each strip can have its own frame and back, and be saved alone.
- With one strip: straight, tilted, scattered photos.
- Edges: thin booth black, wide white, deckled (1960s print), rounded, borderless, perforated negative, torn by hand.
- Caption at the bottom of the strip: date, first name, free sentence, or countdown (Christmas, Tết, birthday). For Tết, write a table of dates verified for Vietnam, do not compute the lunar calendar.

**The frames.** Big strength of reference no. 2, all free here, without watermark or padlock. A frame is not an image pasted on top: it is a piece of data (`FrameDef`) that combines paper, edge, anchored ornaments, caption and colours, so that you can add ten in an evening. "Thử khung" (Try a frame) row with the real photos inside, and a filterable full-screen gallery.

Twenty-nine at launch:
- **Giáng sinh** (Christmas), first: Vòng lá thông (wreath), Dây đèn (garland), Bánh gừng (gingerbread), Len đan (knitwear), Đêm tuyết (snowy night), Thiệp Noel cũ (old greeting card)
- **Tranh** (the paintings): Vườn Argenteuil, Sông Seine, Người chèo thuyền, Khung bảo tàng (Argenteuil garden, Seine, boatman, museum frame)
- **Giấy** (Paper): Xé tay (torn), Răng cưa 1960 (deckled), Giấy dó, Kraft và băng dính, Trắng triển lãm, Nửa đêm (handmade paper, kraft and tape, gallery white, midnight)
- **Ren và lụa** (Lace and silk): Ren trắng, Nơ hồng, Nhung đỏ, Lụa Hà Đông (white lace, pink bow, red velvet, Hà Đông silk)
- **Việt Nam**: Gạch bông, Thư máy bay (airmail envelope), Tem thư, Vé xe khách, Lịch bloc (cement tile, stamp, coach ticket, tear-off calendar)
- **Mùa** (Seasons): Tết, Trung thu, Valentine, Sinh nhật (Tết, Mid-Autumn, Valentine, birthday)

Each one is tested with a fair face, a dark-skinned face and a dark photo. An average frame is removed, it is not kept to make up the numbers.

### 8.6 Text and drawing
- Free text, perfect Vietnamese accents, seven typefaces, colour taken from the painting, adjustable curvature, ink, stamp or embroidery effect.
- Bút (Pen): three tools (white felt-tip, ink, grease pencil), pressure simulated by speed.

### 8.7 The back
You turn the strip over like a real photo. On the back: yellowed photo paper, dahlia watermark, photobooth stamp, date, and a space to write by hand or with the keyboard. On export, you choose front, back or both. This is the feature that will make people keep the photo.

---

## 9. Getting the image out

- **Lưu ảnh** (Save photo): strip alone (transparent PNG), 4:5 (1080 × 1350), 9:16 (1080 × 1920), 1:1. Export at twice the size, without exceeding 16 million pixels per canvas (iOS limit).
- **Chia sẻ** (Share): `navigator.canShare({ files })` then `navigator.share`. **Prepare the file before the click**, otherwise Safari refuses the share because the user gesture has expired. Fallback: download, then full-screen image with the instruction to press and hold.
- **In** (Print): PDF at real size, one or two strips, crop marks, optional back.
- **Lưu video** (Save video): 9:16, 30 s maximum. The session with the music, the photos that appear on the beats, the two strips that fall with their noise, the final composition. `canvas.captureStream`, `MediaRecorder` and the soundtrack mixed by `MediaStreamAudioDestinationNode`. MP4 if `isTypeSupported`, otherwise WebM. With a song whose rights are not confirmed, the video comes out with the sound effects but without music, and the person is invited to add the sound in TikTok or Instagram. If the device cannot keep up, the button does not appear.
- Small "Christmas Photobooth" signature at the bottom of the image, which can be turned off in one gesture. My name stays on the site, never on people's photos.

---

## 10. Dedication: the gift, then the product

The same mechanism serves the first person and everyone else.

- "Tặng bạn bè" (Gift a booth): you enter a first name, a message, a painting, a date. The site gives a link.
- Whoever opens it finds their first name on the sign ("Photobooth của Linh", Linh's Photobooth), the chosen painting, a default composition, and **the message already written on the back of their first strip**.
- Everything is encoded in the **URL fragment** (`#t=…`, JSON then base64url). The fragment is never sent to the server: no message goes through us, nothing in the repository, nothing in the logs. Also say it clearly in the interface: anyone who has the link can read the message.
- Treat this content as hostile: `zod` validation, first name 24 characters, message 280, plain text only, identifiers from an allowlist. A damaged link opens the normal booth, without an error.

---

## 11. Technical side

**Stack**: Next.js 16 (App Router), React 19, strict TypeScript, Tailwind CSS 4 with the tokens as CSS variables, Zustand, zod, next-intl, Vitest, Playwright. Vercel deployment. 100 % client-side application, static pages.

No Konva, Fabric or Three.js. The composition engine is small, and we want perfect parity between the screen and the export.

**The architecture rule that matters**: a composition is a serialisable object, and a single pure function draws it, on screen and on export.

```ts
type Scene = {
  v: 1;
  format: 'pair4' | 'strip4' | 'strip3' | 'sheet6';  // pair4: 8 poses, 2 strips
  canvas: 'alone' | '4:5' | '9:16' | '1:1';
  layout: 'straight' | 'tilted' | 'scattered' | 'sideBySide' | 'crossed' | 'fan';
  film: { id: FilmId; strength: number; grain: number; exposure: number; leak: number; dust: number; dateStamp: boolean };
  background: { kind: 'painting' | 'texture' | 'color'; id: string; crop?: Rect };
  strips: { photoIds: string[]; frame: FrameId; caption: Caption | null; back: Back }[];
  items: Item[];            // stickers, texts, strokes. The order of the array is the display order
  seed: number;             // all randomness derives from it, so everything is reproducible
};

type Item = {
  id: string; kind: 'sticker' | 'text' | 'stroke';
  x: number; y: number;     // 0 to 1, relative to the canvas
  scale: number; rotation: number; flip: boolean;
  behindStrip: boolean;
  /* … depending on kind */
};

declare function drawScene(ctx: CanvasRenderingContext2D, scene: Scene, assets: Assets, scale: number): void;
```

```
public/paintings/         the four paintings
public/audio/music.mp3    my song, outside Git
.claude/skills/           the five skills
src/
  app/                    single page, credits page, layout, fonts
  features/
    booth/                booth, curtain, entrance zoom
    capture/              camera, timer, session to music, pose guide, CaptureSource
    print/                machine, falling strips, reveal
    decorate/             panels, gestures, scissors
    finish/               export, sharing, printing, video
    dedication/           gift link
  lib/
    film/                 shader, presets, WebGL2 renderer
    scene/                zod schema, drawScene, hit-test, history, auto placement
    paintings/            metadata, focal points, palettes, cutouts
    audio/                clock, tempo maps, sound effects, mixing
    frames/               FrameDef and catalogue
    storage/
  messages/               vi.json, fr.json, en.json
refs/                     reference screenshots, excluded from the build
```

**Storage**: current session and the last twelve strips in IndexedDB, with a button to erase everything. If writing fails (private browsing, quota), the app carries on, without letting people believe it is saved.

**In-app browsers.** In Vietnam the link will circulate through Zalo, Messenger, Instagram and TikTok, whose in-app browser may block the camera. Detect by capability, not by user agent: if `mediaDevices` is missing or if the call fails, offer in this order "open in Safari or Chrome" with a copy link button, then `<input type="file" accept="image/*" capture="user">`, then import. **No user must end up in a dead end.**

**Camera errors** to handle separately: refusal, no camera, camera already in use, stream cut mid-session (the poses already taken are kept).

**Performance**: LCP under 2.5 s in simulated 4G on an average Android, initial JS under 170 KB gzip, main thread never blocked for more than 50 ms during a gesture, 60 fps when moving a sticker with 40 items. Heavy processing in a worker or in WebGL. Release the `ImageBitmap`s and revoke the object URLs.

**Accessibility**: everything with the keyboard, visible focus in `--seine`, countdown announced in `aria-live`, AA contrasts. No information carried by colour or sound alone.

**Privacy**: no photo leaves the device. No network request contains an image, a text or a first name. A test checks it.

---

## 12. The words

Vietnamese by default, French and English as options. Tone: a friend who runs the booth. Informal "tu" in French, short sentences, no jargon, no strings of exclamation marks. I will proofread the Vietnamese.

| Key | vi | fr | en |
|---|---|---|---|
| enter | Vào chụp | Entrer | Step in |
| upload | Tải ảnh lên | Importer des photos | Upload photos |
| swapPainting | Đổi tranh | Changer de tableau | Change painting |
| look | Nhìn vào đây | Regarde ici | Look here |
| nextPose | Đổi dáng! | Change de pose ! | New pose! |
| withMusic | Theo nhạc | En musique | With music |
| ownPace | Thong thả | À mon rythme | At my pace |
| printing | Máy đang in ảnh… | La machine imprime… | Printing… |
| oneEach | Một cho bạn, một cho người ấy | Une pour toi, une pour l'autre | One for you, one for them |
| tryFrame | Thử khung | Essayer un cadre | Try a frame |
| retakeOne | Chụp lại tấm này | Refaire celle-ci | Retake this one |
| developing | Đang tráng ảnh… | Développement… | Developing… |
| decorate | Trang trí | Décorer | Decorate |
| cutOut | Cắt từ tranh | Découper dans le tableau | Cut from the painting |
| flip | Viết mặt sau | Écrire au dos | Write on the back |
| save | Lưu ảnh | Enregistrer | Save photo |
| share | Chia sẻ | Partager | Share |
| print | In ra giấy | Imprimer | Print |
| gift | Tặng bạn bè | Offrir une cabine | Gift a booth |
| credit | Làm bởi Nguyen Minh | Fait par Nguyen Minh | Made by Nguyen Minh |
| daysLeft | Còn {n} ngày nữa là Giáng sinh | Noël dans {n} jours | {n} days until Christmas |
| privacy | Ảnh chỉ nằm trên máy của bạn | Tes photos restent sur ton appareil | Your photos stay on your device |
| camDenied | Chưa mở được camera. Hãy cho phép camera trong cài đặt trình duyệt, hoặc tải ảnh lên. | La caméra est bloquée. Autorise-la dans les réglages du navigateur, ou importe des photos. | The camera is blocked. Allow it in your browser settings, or upload photos. |
| inApp | Trình duyệt này không mở được camera. Hãy mở trang bằng Safari hoặc Chrome. | Ce navigateur n'ouvre pas la caméra. Ouvre la page dans Safari ou Chrome. | This browser can't open the camera. Open the page in Safari or Chrome. |

---

## 13. Phases

**0. Framing.** Read everything, look at the images, propose a plan and your blocking questions. Wait for my agreement.

**1. Foundations.** Project, tokens, fonts with the Vietnamese subset, i18n, optimised paintings, painting and grain component, state machine, CI (lint, types, tests).
*Done when*: the credit and the name are in place, and a control page `/dev` shows the four paintings cropped at 360, 390, 768, 1024 and 1440 px, and the three buttons in all their states.

**2. The booth and the entrance.** Port of the reference home screen, curtain, zoom up to the camera. **Stop: screenshots and approval.**
*Done when*: the booth looks as if it were in the painting, and everything fits on one screen, mobile and desktop.

**3. Session, films and printing.** Shader, ten films live, session to music, pose guide, own-pace mode, retaking a single photo, import, machine and fall of the two strips with their noises. **Stop: screenshots, plus a video with sound, and approval.**
*Done when*: the same photo gives the same grain in the frozen viewfinder, the thumbnail and the export; the eight shots fall within 50 ms of the planned time; and you want to run the printing again just to hear it.

**4. Composition engine.** `Scene`, `drawScene`, history, gestures, hit-test, formats, edges, backgrounds.
*Done when*: screen and export of the same `Scene` object do not differ by more than 1 % of the pixels.

**5. Decoration.** Frames, stickers, materials, cutouts, scissors, text, drawing, back, "Gợi ý". **Stop: screenshots and approval.**
*Done when*: a person discovering the site gets an image they want to send in under 90 seconds, without setting anything.

**6. Output.** Saving, sharing, printing, local draft.

**7. Dedication.** Gift link. **At this point, we go online and I give it to the first person.**

**8. Video.**

**9. Finishing touches.** Final recordings of the royalty-free songs, water of the painting that ripples very slightly (displacement shader masked on the Seine, off as soon as the camera is running and with reduced motion), sharing image, credits page, final audit.

If time runs short, cut from the end: 9, then 8. Never skimp on 2, 3 and 5.

**"Before Christmas" shortcut**, if I tell you to go fast: phases 1 to 3 in full. Then a reduced decoration: the six Christmas frames, the fifteen cut-out stickers, text, the ten films. Then save, share and the gift link. Everything else comes after the 25th, without redoing what exists.

---

## 14. Quality control

**Unit tests**: scene schema, history, transformations and hit-test (rotated, flipped, tiny), placement away from faces, calculation of the shutter times for each tempo map, encoding and validation of the gift link, Tết table. For each security or privacy test, break the rule on purpose and check that the test turns red.

**Playwright** with a simulated camera (`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`): full journey on mobile and desktop, session with music then silent session, camera refusal, import, valid then damaged gift link, no outgoing request containing an image or a text.

**Before telling me it is finished**, take screenshots at 360 × 640, 390 × 844, 768 × 1024, 1024 × 700 and 1440 × 900, look at them, and answer honestly:
1. Is any text stretched, cut off, or displayed in a fallback font? Test "Thược dược ở Đà Lạt, trời đẹp lắm".
2. Is the painting still beautiful, or has it become wallpaper behind cards?
3. Is there more than one main action on screen?
4. On mobile, can you still see the photo while decorating?
5. With the sound off, do you still understand when the photo is about to be taken?
6. What can be removed? Remove it.

Tell me what you could not check, in particular on a real iPhone (camera, sound with the silent switch, sharing). Do not present it as settled.

**Intellectual property**: no asset, code or text from the reference sites. No brand, no well-known character, no film brand, no song online without confirmed rights. Stickers drawn by us or cut out of the four CC0 paintings. External textures, sounds and recordings are in CC0 (or under a credited free licence) and listed in `CREDITS.md`, with the four works credited to the National Gallery of Art.
