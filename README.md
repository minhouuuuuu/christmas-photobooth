# Tết Photobooth

A free photobooth in the browser, set inside fifteen paintings, from Monet to Hokusai. You draw the curtain, take eight poses to music, two strips drop out of the machine, and then you decorate them. Designed for the phone first, in Vietnamese, French and English. It is currently dressed for Tết, the Vietnamese New Year.

There is no account and no database: **the photos stay on the device**. There is one exception, chosen by the person: the photo for two, at a distance. Those photos then travel through a link, encrypted, and are erased after seven days. The server cannot read them. It receives nothing else, except feedback when someone writes some and presses send.

![Home: the Tết booth in front of a blossoming orchard by Pissarro](docs/home.webp)

![Decoration: two strips on red paper, with a peach branch](docs/decorate.webp)

The interface opens in the language of the visitor's country: Vietnamese in Vietnam, French in France, English elsewhere. The names of buttons are quoted below as they appear on screen in Vietnamese, with their English label in brackets.

## The journey

1. **Booth**: the curtain opens and you walk in up to the viewfinder. Without a camera, you can import your photos, HEIC included.
2. **Session**: eight poses timed to the music, one every 3.3 seconds with the first song (the gap follows the bars of the song), or without music (three formats, adjustable timer). Ten films to choose from, visible live. If you stop along the way, or go back to the home screen, the photos already taken stay. You can import one reference photo per pose: it shows through in the viewfinder, never on the photo.
3. **Review**: the photos are already in their strips. Drag them to change the order, tap a photo to retake it or crop it again.
4. **Printing**: the two strips come out of the machine, one for you, one for the other person.
5. **Decoration**: Tết frames, some twenty selected stickers whose colour you choose, texts, a message on the back. The photos can be arranged in a column, in a row or in a square, and the strip itself can be moved and rotated. For backgrounds: 12 patterns, 6 textures, 15 paintings, plain colours, or your own image, which you can crop, zoom and rotate.
6. **Finish**: save the image or share it. On iPhone, "Lưu ảnh" (Save photo) goes through the system menu, so that the image lands in Photos. "Chia sẻ" (Share) offers story, message or post, and gives the image the format that suits. On a phone, the share menu sends it to Instagram, Zalo, Messenger or TikTok. On a computer, it is copied, and all that is left is to paste it into the network you choose.

### Together, at a distance

"Chụp chung từ xa" (Together, from afar), on the home screen, is made for two people who are not in the same place. The first one chooses a side, takes their photos on one half of the image and sends a link. The second one sees that half in their viewfinder and completes it. The joined photos arrive on both sides, with the same link, for seven days.

### Giving a booth

"Tặng bạn bè" (Gift a booth), at the top left of the home screen, makes a link. The person who opens it finds their name on the sign, the chosen painting, and a note written on the back of their first strip.

Everything is contained in the part of the address after `#t=`, which browsers never send to the server. In return, **anyone who has the link can read the message**. A damaged link simply opens the normal booth.

### Questions, author, feedback

"Hỏi đáp" (Questions), on the home screen, opens a sheet with three tabs: the frequently asked questions, an introduction of the author, and a feedback form. The first two also exist as a separate page, at `/gioi-thieu`. The texts are in `src/content/`.

## Getting started

You need Node 22 or later, and pnpm.

```bash
pnpm install
pnpm dev
```

The camera only works over HTTPS or on `localhost`. Trying the site on a phone therefore requires an HTTPS address.

### The season

`SEASON`, in `src/config.ts`, is `'tet'` or `'christmas'`. This word changes the name of the site, the booth, the printed caption, and what is offered as frames, stickers and backgrounds. Both dressings stay in the code. The name of the site is also written out in `src/content/questions.json`, `src/content/previews.json` and the sharing image: a test reports it if the questions were forgotten.

During the Tết season, the caption counts the last sixty days, then the first three of the lunar year. The dates are in `src/lib/scene/caption.ts`, up to 2036.

### The music

`MUSIC`, in `src/config.ts`, turns it on or off. The live site only plays the song if `RIGHTS_CONFIRMED` is `true` in `src/lib/audio/tracks.ts` and if `.vercelignore` lets the excerpt through, which is the case today.

The song is not in the repository. Without it, the session runs with a beat in its place. To add one, on macOS:

1. Put the file in `public/audio/`, with a name that starts with `music` (Git ignores `music*.mp3`), and write that name in `source`, in `src/lib/audio/tempo-map.json`.
2. Set the passage in the same file: tempo, first beat, start and duration. The `/dev/tempo` page helps to find the tempo by ear.
3. Run `pnpm excerpt`, which creates `public/audio/excerpt.m4a`.

The excerpt is ignored by Git as well.

### The lyrics

They show in time with the song during the session, if the file `public/audio/lyrics.lrc` exists when the site is built. Without it, the session announces the next pose. It is a text file in the LRC format, with one time per line, counted from the start of the full song:

```
[01:12.74]first line sung in the excerpt
[01:16.20]next line
[01:20.00]
```

An empty line clears the text. A quarter of a second ahead of the voice is best, to leave time to read. `[offset:+500]` moves all the lyrics half a second earlier. This file is ignored by Git like the music: lyrics have their own rights, separate from those of the recording.

### Feedback by email

Without any setup, the form copies the message and opens the author's Instagram conversation. To receive feedback by email as well:

1. Create an account on [Resend](https://resend.com) with the address that should receive the feedback, then an API key. Without a verified domain, Resend only agrees to write to the address of the account, which is enough here.
2. Set these variables in Vercel (or in `.env.local`, ignored by Git), then rebuild the site: whether the "send" button is there is decided at build time.

| Variable | Role |
| --- | --- |
| `RESEND_API_KEY` | Resend API key |
| `FEEDBACK_EMAIL` | address that receives the feedback. It appears nowhere in the code or in the pages |
| `FEEDBACK_SENDER` | optional, sender on a verified domain |

The former names of the last two, `AVIS_EMAIL` and `AVIS_EXPEDITEUR`, still work.

The `/api/feedback` route only accepts messages sent from the site, five per hour and per IP address, and keeps nothing.

### Photos at a distance

Locally, there is nothing to set up: the encrypted photos sit in a temporary folder. Online, you need a private Vercel Blob store, created once from the project folder:

```bash
pnpm dlx vercel blob create-store photobooth-duo --access private
```

The command adds the variables to the project itself. The site then has to be deployed again. The free plan has monthly limits, described on the [pricing page](https://vercel.com/docs/vercel-blob/usage-and-pricing). Beyond them, the store locks without charging anything, and only the photo at a distance stops.

## Commands

| Command | Role |
| --- | --- |
| `pnpm dev`, `pnpm build`, `pnpm start` | develop, build, serve |
| `pnpm lint`, `pnpm types`, `pnpm test` | style, types, unit tests (Vitest) |
| `pnpm e2e` | Playwright tests with a simulated camera. Run `pnpm build` first |
| `pnpm paintings` | downloads the paintings from the Met and regenerates the optimised images |
| `pnpm excerpt` | cuts and encodes the music excerpt (macOS) |
| `node scripts/cutouts.mjs` | cuts out the characters of the preloader again (macOS) |

The tests marked `@rhythm` measure how late the shutter fires. They run alone, because a busy machine distorts the measurement.

## Deployment

The site is deployed on Vercel from a computer where the music excerpt is present:

```bash
pnpm dlx vercel deploy --prod
```

`.vercelignore` holds back the full song. It also holds back the lyrics and the excerpts of former songs. Only `excerpt.m4a` ships.

A push to GitHub publishes nothing: `vercel.json` turns off automatic deployments, which would put a version without music online. The site therefore only changes through the command above.

`node scripts/share-image.mjs` regenerates the images shown when a link of the site is pasted into a messaging app. Their texts are in `src/content/previews.json`.

## Organisation

```
src/
  app/            single page, introduction, credits, feedback route, storage route for photos at a distance, styles. /dev: control pages, absent in production
  components/     buttons, sheets, tiles, painting, background picker, preloader
  features/
    booth/        the booth: drawing, geometry, walk-in zoom
    capture/      camera, session, pose guide, shutter
    review/       photo board and import
    print/        the machine and the falling strips
    decorate/     the canvas, the gestures, the panels
    finish/       export and sharing
    dedication/   the gift link form
    distance/     the photo for two, each at home
    about/        questions, author, feedback
  content/        texts of the questions and of the introduction
  lib/
    audio/        clock, tempo, sound effects
    film/         films in WebGL2, with a fallback without a graphics card
    paintings/    paintings and their crops
    scene/        schema, drawing, silhouettes, patterns, textures, frames, gestures, history
    skins/        wood, velvet, brass, paper, drawn in canvas
    distance/     encryption, link, halves, storage
    ahead.ts      prepares the next screen while nothing is moving
    gift.ts       encoding and validation of the link
    feedback.ts   validation and formatting of feedback
  messages/       vi, fr, en
tests/            unit and end-to-end
scripts/          image and sound preparation, screenshots
docs/             how the code works, project status
```

Four choices explain the rest:

- **A single address.** The stages are a small state machine tied to the browser history: the phone's back button goes back one stage. The movement between two stages uses the browser's View Transitions (`src/lib/stages.ts`).
- **The audio clock rules everything.** Countdown, shutter and falling strips follow the same cues.
- **A single function draws a composition**, `drawScene`, on screen and on export. Positions go from 0 to 1, never in pixels.
- **Randomness has a seed.** The same photo keeps the same grain, and the same composition gives the same image again.

## Two reviewers

`.claude/agents/` contains two agents for Claude Code:

- `genz-eye` looks at the screenshots as a 21-year-old Vietnamese student on her phone would, and says what blocks, what looks dated and what sounds wrong.
- `faq-portfolio` keeps the questions and the introduction up to date. It only states what can be read in the code or on the portfolio.

## Going further

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code works, and where to change what.
- [docs/STATUS.md](docs/STATUS.md): where the project stands, the decisions made, what is left to do or to check.
- [CHANGELOG.md](CHANGELOG.md): what changed, step by step.
- [MEGA_PROMPT.md](MEGA_PROMPT.md): the original brief, in part out of date.
- [CREDITS.md](CREDITS.md): paintings and libraries.

Made by [Nguyen Minh](https://nguyen-minh.dev).
