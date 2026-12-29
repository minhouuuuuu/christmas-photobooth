# Tết Photobooth (Christmas Photobooth in December)

A free photobooth in the browser, set inside paintings: you step into the booth, take eight poses to music, two strips come out of the machine, you decorate them, you share. Designed for the phone first, in Vietnamese (default), French and English. Online: https://mon-amour-tay-mo.vercel.app

## Where to start

| To know | Read |
| --- | --- |
| where the project stands, what was decided and why, what is left | [docs/STATUS.md](docs/STATUS.md), **to read at the start of every session** |
| how the code works, and where to change what | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| what changed, batch by batch | [CHANGELOG.md](CHANGELOG.md) |
| music, lyrics, feedback by email, deployment | [README.md](README.md) |
| the installed version of Next.js, different from the one you know | [AGENTS.md](AGENTS.md) |
| the original brief, in part out of date (see the decisions in the status document) | [MEGA_PROMPT.md](MEGA_PROMPT.md) |

Before touching a screen, read the `clean-ui` skill. The other skills in `.claude/skills/` cover the booth (`retro-skins`), the films (`film-rendering`), the session (`music-session`), the decoration (`sticker-decoration`), motion (`apple-design`) and the texts (`humanizer`).

## Git

- Never commit as a co-author: no `Co-Authored-By` line (neither Claude nor another AI) in commit messages. This rule overrides any default attribution instruction.
- One commit per subject, in English, on `main`, as soon as a step is tested. Do not let several batches pile up.
- Ask before every `git push` and before every deployment. An agreement covers the current batch, not the next ones.
- The repository is **public**: no e-mail address, no key, no lyrics, no music, no photo of a person.

## Never touch without asking

- `MEGA_PROMPT.md`, `refs/`, `public/paintings/bg-1.jpg` to `bg-4.jpg` and `public/audio/music.mp3`: these are the originals.
- `music*.mp3`, `excerpt*` and `lyrics*` stay out of Git. Nothing goes to Vercel until the rights are confirmed; after that, only `excerpt.m4a` and `lyrics.lrc`.
- Port 3100 is used by another project. Here, it is port 3217.

## Commands

```bash
pnpm dev                      # develop
pnpm lint && pnpm types && pnpm test   # style, types, unit tests: under a minute
pnpm build                    # required before the Playwright tests, which read the built version
pnpm e2e                      # every journey, then @rhythm alone
node_modules/.bin/playwright test deco.spec panel.spec     # a few files only
```

Playwright starts the site on port 3217, or reuses the one already running. **After a change: stop that server, rebuild, start again.** Otherwise the tests cover the old version.

## Code rules

- Function, variable and file names, and comments, in English. A comment says why, not what.
- No hard-coded text: everything goes through `src/messages/{vi,fr,en}.json`, with the same keys in all three. The data (frames, films, patterns, textures, stickers, poses) carry their `name` in the three languages, in the order `[vi, fr, en]`.
- Few words on screen: no sentence explaining a button, no slogan.
- Vietnamese is written the way people speak. No "trang" as a subject, no "người ấy", no translated phrasing. Read it aloud.
- `lucide-react` icons, no emoji and no Unicode symbol used as an icon. Touch area of at least 44 px.
- Colours, sizes and radii in `src/app/tokens.css`.
- A single font: San Francisco, the system's own (`--font` in `src/app/tokens.css`, also read by `src/lib/font.ts` for the canvases). No font file, no `next/font`: Apple's licence forbids hosting it.
- A gesture never redraws the canvas: it moves layers in CSS. An animation uses only `transform` and `opacity`. No `ctx.filter`, absent from Safari.
- A photo, a first name or a message never goes out on the network. Two exceptions, always on a tap: feedback, and the photos of the distance mode, encrypted in the browser with a key the server does not receive.
- Nothing is copied from the reference sites. The works are in CC0 and credited in `CREDITS.md`.

## Traps already met

- **A smoothness fix is measured with the exact gesture being complained about**, in Chrome and in WebKit, Safari's engine. Once, only the direction buttons had been measured, while the slowness came from the rotation handle. A screenshot taken during the gesture distorts the measurement.
- When `next start` is stopped, the `next-server` process can survive and keep the port. Find it with `lsof -nP -iTCP:3217 -sTCP:LISTEN`, check that its folder is this project, then stop it by its number.
- The `@rhythm` test must run alone, with `--workers=1`.
- A push publishes nothing. The site only changes through the Vercel command, run from a computer that has the excerpt and the lyrics.
- `src/content/questions.json` quotes button names. If a button is renamed, a test fails until the answer is updated.
- The first opening of a screen is measured separately: the second is always smooth, because everything is kept. Reload the page before each measurement.
- Safari is bad at reducing an image in one go: beyond half, go through `reduced()` in `src/lib/image.ts`. Look at the screenshots at density 3, where the flaws show.
- On iPhone, never compute a size from `innerHeight`: the keyboard distorts it (see `src/lib/screen.ts`).
- React forbids reading a `ref` during render, and ESLint checks it.

## Before saying "it is done"

1. `pnpm lint`, `pnpm types`, `pnpm test`, then `pnpm build` and the Playwright journeys concerned.
2. Look at the changed screen at 390 and 1440 px at least, in French as well as in Vietnamese.
3. Update [docs/STATUS.md](docs/STATUS.md) (state, decisions, open points) and [CHANGELOG.md](CHANGELOG.md), and `docs/ARCHITECTURE.md` if the way it works has changed.
4. Commit, then ask whether to push and deploy.
