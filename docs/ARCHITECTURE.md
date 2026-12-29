# How the code works

To read before changing the site. This document describes the state of 29 December 2026. For what is done, decided or left to do, see [STATUS.md](STATUS.md).

## In short

Next.js 16 (App Router), React 19, strict TypeScript, Tailwind 4, Zustand, zod, next-intl. Every page is static. `src/proxy.ts` only adds the visitor's language to them, in a cookie. Two routes run on the server: `/api/feedback`, which passes feedback on by email, and `/api/duo`, which keeps the encrypted photos of the distance mode for seven days. There is no account, no database and no draft: the photos live in the memory of the tab, and a reload starts again from the home screen. The language, the sound and the link of a pending photo at a distance are kept on the device.

## Where to change what

| To change | Go to |
| --- | --- |
| a text of the interface | `src/messages/{vi,fr,en}.json`, same keys in all three |
| the frequently asked questions, the introduction of the author | `src/content/questions.json`, `author.json` |
| the name of the site, the links, the season (`SEASON`) | `src/config.ts` |
| what the season offers: stickers, patterns, textures | `SHELVES` in `silhouettes.ts`, `PICKS` in `patterns.ts` and `textures.ts` |
| the tints of the booth and of the machine | `TINTS` in `src/lib/skins/tet.ts` |
| the peach and apricot blossoms | `src/lib/skins/flowers.ts` |
| the dates of Tết | `TET` in `src/lib/scene/caption.ts` |
| colours, sizes, radii | `src/app/tokens.css` |
| buttons, panels, transitions, preloader | `src/app/globals.css` |
| the gap between two photos | `RHYTHM` in `src/lib/audio/tempo.ts` |
| the passage of the song | `src/lib/audio/tempo-map.json`, then `pnpm excerpt` |
| a film | `src/lib/film/presets.json` |
| a strip frame | `src/lib/scene/frames-tet.ts`; the Christmas ones in `frames.ts` |
| a sticker | `src/lib/scene/silhouettes.ts` |
| a background pattern or texture | `src/lib/scene/patterns.ts`, `textures.ts` |
| the composition offered at the start | `createScene`, `ASSORTMENTS` and `adorn` in `src/lib/scene/create.ts` |
| the suggested poses | `src/features/capture/poses.ts` |
| a painting | `src/lib/paintings/index.ts`, `scripts/paintings.mjs`, `CREDITS.md` |
| the duration of the preloader | the constants at the top of `src/components/Prelude.tsx` |
| the networks offered when sharing, and the format of each | `USAGES` in `src/features/finish/Share.tsx` |
| the lifetime of a distance link | `DAYS` in `src/lib/distance/link.ts` |
| the video shown when hovering over the credit | `public/credit/portfolio.mp4` and `portfolio.webp` |

## The seasons

`SEASON`, in `src/config.ts`, is `'tet'` or `'christmas'`. A single word changes the name of the site, the booth, the frames, the stickers, the backgrounds, the caption, the painting on the home screen, the petals and the preloader. The CSS colours that depend on it are in `tokens.css`, under `data-season`. An assortment (`create.ts`) carries an ornament, silhouettes, a background and a frame: "Đổi kiểu" (New style) moves on to the next one and leaves what the person chose themselves.

- The whole catalogue stays in the code, and the schema accepts the identifiers of both seasons. The lists starting with `SHOWN_` say what the panels show.
- An item without a `season` serves all year round.
- For Tết, `adornTet` places one ornament and two silhouettes at most. A silhouette that has no room to be seen large is not placed. If a sprig is redrawn, update the `SPRIGS` table, which says where its flowers are.
- `/dev/catalogue?what=frames|compositions|ornaments|stickers|patterns|textures` shows everything large.
- After a change of season: regenerate the sharing images (`scripts/share-image.mjs`). `icon.svg` is fixed, and some tests quote Tết names.

## The stages

`src/lib/stages.ts` contains a small state machine: `home → booth → review → print → decorate → finish`. The address does not change from one stage to the next. Each stage is an entry in the browser history, so the phone's back button goes back one stage. Printing is the exception: it replaces the current entry, because going back to it would make no sense.

- `goTo(to)` moves forward. The transitions allowed are in `NEXT`.
- The movement between two stages uses the browser's View Transitions, towards the element marked `data-focus`. Between the home screen and the booth, the booth itself does the zoom.
- `afterTakeoff(f)` postpones a heavy drawing until the movement has started. Use it for anything that draws on arriving at a screen.
- The best thing is still to draw nothing on arrival: see "Preparing the next screen".

`src/features/Experience.tsx` is the root component. It mounts the screen of the current stage, holds the camera, reads the gift link and sends the person back home if photos are missing.

## Preparing the next screen

The first time a screen was opened or a format changed, everything was drawn during the movement. The second time, everything was already there. So the site does the work of the first time in advance, while nothing is moving.

- `lib/ahead.ts`: `runAhead` goes through a list of small jobs, one by one, and stops as soon as a finger lands, a transition starts or the machine prints. A heavy job is written as a generator (`function*`) in which each `yield` hands control back.
- `features/decorate/warmup.ts`: `useWarmEditor`, on the photo board and the machine, composes the whole decoration and its thumbnails. `useWarmExport`, in the editor, prepares the tabs not opened yet, then the photos at file size.
- `features/finish/images.ts`: the store of finished images, one per format. The final screen and the sharing sheet take theirs from it, and make the other formats ahead of time.
- `lib/encoder.ts`: JPEG encoding happens in a *worker*, so without stopping the page.

Adding an element to a composition requires nothing more: it goes through `drawScene`, which these jobs call. Adding a heavy screen requires preparing its content from the previous screen.

## Where the state lives

| Store | Content | Kept on the device |
| --- | --- | --- |
| `lib/studio.ts` | the session: photos, format, film, references, mode | no |
| `lib/deco.ts` | the composition and its history, the selection | no |
| `lib/stages.ts` | the stage | no |
| `lib/backgrounds.ts` | the imported background images, six at most | no |
| `lib/gift.ts` | the gift read from the address | no |
| `lib/preferences.ts` | language, sound, painting on the home screen | the sound, and the language if it was chosen by hand |
| `lib/distance/duo.ts` | the photo at a distance: the side, the role, the link | yes, without the photos |

## The preloader

`src/components/Prelude.tsx`, present in the HTML before any script. Four portraits come out of the slots of a photo strip, in pure CSS. Around them, two sprigs and a lantern for Tết, three musician angels for Christmas.

It fades away when the painting and the booth are painted **and** the scene has played (2.3 s, or 0.8 s if the person has reduced animations). If the characters do not load, it stops waiting for them after 3 s. Whatever happens, it leaves after 7 s. A tap cuts it short as soon as the page is ready. It shows only once per load of the site.

`node scripts/cutouts.mjs` makes the cutouts again, on a Mac only. If the Swift compiler refuses the default SDK, point to an earlier version with the `SDK` variable.

## The booth and the camera

`features/booth/` draws the booth in canvas (`drawing.ts`), computes where it goes (`geometry.ts`) and handles the walk up to the viewfinder. `features/capture/camera.ts` opens the camera and sorts each error into one of five known categories. Each has its own message and a way out, importing being the last resort. `nextCamera` switches from front to back on a phone, or to the next webcam on a computer.

A photo is a raw canvas, **without film**. It is developed at the moment it is shown, which makes it possible to change film later.

## The session

- `lib/audio/tempo.ts`: pure functions. `makeSchedule` places the photos on the start or the middle of a bar, as close as possible to the target gap (3.3 s, never less than 2.8). With the current song, this gives 3.75 s.
- `features/capture/session.ts`: `musicPlan` and `freePlan` prepare the moments, `play` runs them. **The audio clock is the only clock**, no `setTimeout` decides on a photo. Without audio, the browser's clock replaces it.
- `priority.photo` freezes the viewfinder just before each photo, so that the shutter fires on time.
- `lib/audio/tracks.ts` looks for the excerpt, then the full song, then settles for a metronome.
- `lib/audio/lyrics.ts` reads the lyrics if the file existed at build time. A line that starts less than 1.5 s before the end is not shown.
- `lib/audio/sounds.ts` makes every noise, without a file.

## The films

`lib/film/film.ts` develops a photo in WebGL2, with a single context for the whole site. `fallback.ts` does the same computation without a graphics card: **a change to the shader has to be carried over to both**, and a test compares their highlights.

The grain comes from a seed drawn from the photo's identifier: same photo, same grain, from the viewfinder to the export. `print` keeps the developed photos at a few fixed widths, within a memory limit. `neighbourPrint` returns a close version to show while waiting for the right one.

## The composition

A composition is a `Scene` object, described and validated in `lib/scene/schema.ts`. It is serialisable, and its positions go from 0 to 1, never in pixels.

- `drawScene` (`draw.ts`) is the **only** function that draws a composition, on screen and on export. Any new element goes through it, otherwise the saved image no longer looks like the screen.
- `lib/deco.ts` modifies the scene. `edit(f, key)` counts as one undo step; the same `key` groups a burst, such as typing or a slider.
- `layout.ts` places the strips, and marks out the faces and captions that automatically placed stickers must avoid.
- `formats.ts`: four formats, each in a column, in a row, and sometimes in a square.
- `resources.ts` prepares the images. What is still missing is skipped when drawing, then added.

### What makes gestures smooth

Drawing the whole composition takes several hundred milliseconds in Safari's engine. `features/decorate/Canvas.tsx` avoids it as follows:

1. On selection, three layers are prepared: what is behind the item, the item and its shadow, what is in front.
2. During the gesture or the mouse wheel, only the position of the layers changes, in CSS. **No drawing.** A test counts the calls and fails on the first one.
3. On release, the scene is modified once, so a single undo step, then redrawn.
4. A quarter turn, an arrow key or an undo slides the strip by the same means.

The paper of the frames is kept in tiers of size, the photos by width, and the panel thumbnails once and for all. What is not ready is shown in a close version, then refined image by image.

### The size of the screen

`lib/screen.ts` measures a hidden box `100svh` high, never `innerHeight`. On iPhone, `innerHeight` loses the height of the keyboard and Safari does not tell when the keyboard closes: the composition stayed tiny.

### The panels

`Panels.tsx` and `Thumbs.tsx`. On a phone, a single shelf is open and its drawings fit on one row. On a computer, the panel sits next to the canvas.

## Printing and the finish

`features/print/Machine.tsx` brings out the strips. Sound and image follow the same cues, given by `printing` in the sound effects.

`features/finish/Finish.tsx` prepares the files **before** the tap: Safari refuses to open sharing if the gesture has expired. `Preview.tsx` stacks the formats and crossfades from one to the other, without anything else moving. On iPhone, saving goes through the system menu, so that the image lands in Photos.

`Share.tsx` offers three uses, each with its format: story (9:16), message (the chosen format), post (4:5). On a phone, the tap opens the system menu with the right file. A site cannot open Instagram's story by itself with the image in it, only apps are allowed to. On a computer, the image is copied, then you choose where to paste it.

## The gift link

`lib/gift.ts`. Everything is in the part of the address after `#t=`, which browsers do not send to the server. When read, the content is treated as hostile: at the slightest deviation, the normal booth opens.

## The photo at a distance

Two people far apart do the same session, each one half of the image.

1. The first one chooses a side and takes their photos: `Booth` and `Studio` keep only their half.
2. `lib/distance/packet.ts` gathers the halves and the settings into a packet, encrypted in the browser (AES-GCM). The server stores it, and the link is created: `#d=<identifier>.<key>`. The key comes after the `#`, so it never reaches the server.
3. The second one opens the link, sees the other half in their viewfinder (`OtherHalf.tsx`) and completes it. `halves.ts` puts the two back together.
4. At printing time, the joined photos leave again, encrypted. The first person's page receives them (`ReturnNotice.tsx`), right away if it is open, otherwise on their next visit.

`/api/duo/[id]/[part]` only accepts uploads coming from the site: 4.2 MB at most, twenty per hour and per IP address. A half that has been sent cannot be replaced. `store.ts` writes to a private Vercel Blob store that erases after seven days, or to a temporary folder when the site runs on a computer. Online and without a store, the route answers 503 and the person reads that the link could not be created.

The header of the packet still uses the French words of its first version (`cote`, `gauche`, `droite`, `tailles`): changing them would break the links already sent.

## Windows and pills

`components/Sheet.tsx` is the common window. `components/Pills.tsx` slides two pills inside a row or a list: one follows the cursor or the keyboard, the other settles on what is chosen. An element takes part with `data-pill`, which is `"yes"` if it is chosen. It is used for the tabs of the help and of the decoration, for the questions and for the formats.

`components/Dial.tsx` is the only slider of the site: a ruler that slides under a fixed needle, with an invisible `input range` for the keyboard and screen readers. The snap and the double tap aim for `origin`, which is not always zero.

The density of the canvases comes from `density()`, in `lib/image.ts`: 3 at most, 2 beyond 4 million pixels. To reduce an image by more than half, go through `reduced()`: Safari skips pixels and leaves jagged edges, even with `imageSmoothingQuality = 'high'`.

**The timelapse** (`lib/timelapse/`). During the session, `clips.ts` keeps ten small frames per second, encoded in a worker and stored by photo identifier; a late frame is skipped, the photo comes first. `video.ts` draws the composition twice, with black slots and then white ones (`flatFill` in `Resources`): the difference gives the share of photo in each pixel. So each frame of the film redraws only the photos. `mediabunny` encodes it to mp4 with the browser's encoder, loaded only at that point.

`components/Credit.tsx` shows a short video of the portfolio when the cursor passes over the name. It loads only where there is a cursor, once the page is quiet.

## The preview of a link

A messaging app shows a title, a text and an image, read from the address. It never sees what follows the `#`, where the name, the message and the key are. So the address itself says which preview to show, in the sender's language: `/fr`, `/fr/gift#t=…`, `/fr/duo#d=…`. All of them open the same booth, in the reader's language.

- `lib/links.ts` builds the addresses, `lib/previews.ts` the metadata, `src/content/previews.json` holds the texts, `app/[lang]/[[...kind]]` the static pages.
- On the home page, the address bar follows the displayed language, so copying it gives the right preview. `/` alone is in Vietnamese.
- Links sent before this, `/#t=…` and `/#d=…`, still open. They show the preview of the site.
- Messaging apps keep a preview for days. After changing an image, give it a new name.

## The languages

On a first visit, the language is that of the country: Vietnamese in Vietnam, French in France, English everywhere else and when the country is unknown (`langOfCountry` in `lib/i18n/langs.ts`). Vercel gives the country in the `x-vercel-ip-country` header, `src/proxy.ts` turns it into a `lang` cookie, the page reads the cookie. The country itself is not kept. A language chosen in the menu wins for good. The preloader waits for the right language, so no text changes in plain sight.

On your own machine there is no country, so the site opens in English. Playwright and the screenshot scripts send the header themselves.

Vietnamese is included in the page, the two other languages load on demand (`lib/i18n/Languages.tsx`). The drawn data carry a `name` in the order `[vi, fr, en]`, that of `LANGS`. The automatically written caption follows the language as long as nobody has rewritten it.

Two tests keep watch: `messages.test.ts` refuses a Vietnamese character in the French and English texts, `languages.spec.ts` goes through the site from the home screen to the end in both languages.

## The tests

| Suite | Content |
| --- | --- |
| `tests/unit/` | 19 Vitest files: calculations, schemas, texts |
| `tests/e2e/` | 13 Playwright files, on desktop (1440 × 900) and phone (390 × 844) |
| `panel.spec.ts` | also run with Safari's engine |
| `session.spec.ts`, test `@rhythm` | measures how late each photo is. Always alone |
| `sound.spec.ts` | skipped if the music is not on the computer |

The camera is simulated by Chrome. GitHub runs the style check, the build, the types and the unit tests on every push, but not Playwright.

The tests rely on HTML attributes: `data-stage`, `data-composition`, `data-finished`, `data-result`, among others. Removing one breaks some journeys.

## The scripts

| Script | Role |
| --- | --- |
| `screenshots*.mjs` | screenshots of the screens at the control sizes, in `screenshots/` (outside Git). The site must be running on port 3217 |
| `screenshot-sheet.mjs` | puts several screenshots side by side |
| `paintings.mjs` | downloads the paintings and makes every size |
| `cutouts.mjs`, `cutout.swift` | characters of the preloader |
| `excerpt.mjs` | music excerpt (macOS) |
| `prelude-tet.mjs` | sprigs and lantern of the preloader, taken from the site's drawings |
| `share-image.mjs` | the images in `public/share`, shown when a link is sent |

The pages `/dev`, `/dev/film`, `/dev/tempo` and `/dev/catalogue` show the buttons, the films on ten skin tones, the tempo tool, and the drawings of the season. They do not exist in production.
