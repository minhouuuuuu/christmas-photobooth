# Changelog

From the most recent to the oldest. Unless a date is given, everything dates from 22 December 2026, the "before Christmas" version of the project. The current state, the measurements and the open points are in [docs/STATUS.md](docs/STATUS.md). Buttons are quoted by their Vietnamese name, the default language of the site, with their English label in brackets the first time.

## Language of the country, previews of the links (29 December 2026)

**Added**
- On a first visit, the site opens in Vietnamese in Vietnam, in French in France, in English elsewhere. The language chosen in the menu is kept and always wins.
- Three previews when a link is sent, in the three languages: the site, a gift (the booth tied with a ribbon) and the photo at a distance (a strip where one half is missing). No name, message or photo appears in them.

**Changed**
- The Tết song is cleared for the live site: its excerpt ships with the next deployment.
- Gift and distance links carry the sender's language: `/fr/gift#t=…`, `/en/duo#d=…`. Links already sent still open.
- The home address becomes `/fr` or `/en` in those languages, so that copying it gives the right preview.

**Fixed**
- Opening a gift link no longer erases the language and the sound chosen before.
- The site opens even when the browser blocks cookies and storage.
- The labels "Ton avis", "Feedback" and "Upload image" fit in their place on a phone.

## The repository in English (29 December 2026)

**Changed**
- Names, comments, tests, commands and documentation are now in English, the original brief included. Nothing changes on screen. French stays as one of the three languages of the site.
- New names to know: `SEASON` and `MUSIC` in `src/config.ts`, `pnpm paintings` and `pnpm excerpt`, `FEEDBACK_EMAIL` and `FEEDBACK_SENDER`, the `/api/feedback` route, `docs/STATUS.md`.

**Kept working**
- Gift links and distance links already sent, preferences saved on a device, and the former `AVIS_EMAIL` and `AVIS_EXPEDITEUR` variables. Tests cover each of them.

## Music for Tết (29 December 2026)

**Added**
- The session follows "Như Hoa Mùa Xuân": 128 BPM, eight poses, one every 3.75 s, from the chorus.

## Without music, for now (29 December 2026)

**Removed**
- The song, its lyrics and the choice of music, because the song is about Christmas. The session keeps its eight poses, one every four seconds, with the sounds of the camera. One setting, `MUSIC` in `src/config.ts`, brings everything back.

## Tết (28 December 2026)

**Changed**
- The site moves from Christmas to Tết and is called "Tết Photobooth". The strips count the days until 6 February 2027, then say "Mùng 1 Tết Đinh Mùi" (first day of the year of the Goat).
- Booth in brown lacquer, red curtain, peach branch, lanterns from Hội An, panel of apricot blossom. The home screen opens on a blossoming orchard by Pissarro, with a few falling petals.
- Far fewer stickers: one ornament and two silhouettes at most at the start, instead of a garland and eight stickers. The catalogue goes from 65 to about twenty, on three shelves.
- The preloader replaces the angels with sprigs and a lantern, on a background of red lacquer.
- "Đổi kiểu" (New style) also changes the background and the frame, as long as you have not chosen others: four clearly distinct styles.

**Fixed**
- A deleted sticker no longer comes back when you change the format, the direction or the layout.

**Added**
- Six frames: cành đào (peach branch), cành mai (apricot branch), bánh chưng (rice cake), bao lì xì (lucky money envelope), tranh Đông Hồ (folk print), câu đối đỏ (red couplets).
- Four textures, six patterns, three flower paintings in CC0, three ornaments in colour, nine silhouettes.
- Christmas stays in the code: one word to change in `src/config.ts`.

## Video of the session (23 December 2026)

**Added**
- A timelapse, as in real booths: the strip fills up slot by slot, each one replays the seconds before its photo, then freezes. It is chosen at the top of the final screen, in the three formats, and is saved or shared as mp4.
- It is made in the browser, without sound. Nothing goes out on the network. No video for imported photos nor for photos at a distance.

## Sharpness on iPhone, single font, dial (23 December 2026)

**Changed**
- The film settings, the crop zoom and the opacity of the reference photos are set on a graduated dial, as on a camera. It has momentum, stops on the original value, and a double tap goes back to it.
- A setting that has been changed shows its value under its name, instead of a blue dot.
- "Chosen" is expressed in a single way across the site, in ink. Blue is now used only for links and focus.
- A single font, San Francisco, taken from the system. The choice of font for added texts is gone. Old compositions still open.

**Fixed**
- Jagged stickers, on screen and in the saved image: Safari was reducing them in one go.
- Blurry booth, strips and texts on density 3 screens, where everything was drawn at density 2.
- Grain of the home screen in blocks of three pixels.

## Photo at a distance, sharing by use, smooth first visits (23 December 2026)

**Added**
- "Chụp chung từ xa" (Together, from afar): two people far apart make the same photo, half each. The first one sends a link, the second one sees the other half in their viewfinder and completes it. The joined photos arrive on both sides. They are encrypted in the browser and erased after seven days.
- Sharing as a story, a message or a post: the image takes the right format each time. On a phone, the system menu opens with the file. On a computer, you then choose where to paste it.
- Button to switch from the front camera to the back camera, in place of the light.
- When hovering over "Nguyen Minh", a small window shows the portfolio on video.
- A pill follows the cursor in the help, the questions, the decoration tabs and the formats.

**Changed**
- Larger "Hỏi đáp" (Questions) window, larger tabs. The panes slide, and an answer unveils itself instead of appearing all at once.
- Vietnamese texts rewritten the way people speak, questions and introduction included. "Người làm" becomes "Về Minh" (The maker).
- On the final screen, one format crossfades into the other, and the panel no longer moves.

**Fixed**
- The first move to the decoration or to the final screen, and the first change of format, froze. Their content is now prepared in advance.
- On iPhone, adding a text left the composition tiny and the panel in the middle of the page.

| Time lost in frozen frames, first visit | Safari before | Safari after | Chrome before | Chrome after |
| --- | --- | --- | --- | --- |
| Machine to decoration | 1204 ms | 131 ms | 800 ms | 231 ms |
| Decoration to final screen | 606 ms | 223 ms | 678 ms | 71 ms |
| First switch to 9:16 | 643 ms | 45 ms | 799 ms | 0 ms |
| First switch to square | 368 ms | 50 ms | 432 ms | 0 ms |

Measured at 1440 × 900 on a Mac, with Safari's engine and with Chrome. In the first two rows, most of what remains falls after the movement, when the screen is still.

## Rotation without waiting, languages, pace and preloader (23 December 2026)

**Added**
- Animated preloader: four Renaissance portraits come out of the slots of a photo strip, flash after flash, and three musician angels arrive from behind. A tap cuts it short. Without animations if the person has reduced them. The five works are in CC0 and credited, on the site too.
- Documentation: `CLAUDE.md` as the entry point, `docs/ARCHITECTURE.md` and `docs/STATUS.md`.

**Changed**
- 3.3 seconds between two photos with music, instead of about 4.5. The photos fall on the start or the middle of a bar. The photo just taken shows for one second.
- Quarter turns, arrow keys and undo slide the strip instead of making it jump.

**Fixed**
- Rotating, enlarging or dragging a strip followed the finger with a long delay: the whole composition was redrawn on every frame. Only layers move now, and the canvas is redrawn on release.
- In French and in English, the frames, the films and the writing example kept their Vietnamese name. The automatic caption follows the language too. A test goes through the whole site in both languages.
- A line of the song that started just before the end of the session appeared without leaving time to read it.

| Time per frame when rotating a strip, Safari's engine on a Mac | Before | After |
| --- | --- | --- |
| Median | 298 ms | 17 ms |
| Worst frame | 471 ms | 20 ms |

## Decoration on phones: panel redone, gestures without waiting

**Changed**
- "Màu phim" (Film): the films on a single line, the settings right below. A single slider at a time, that of the chosen setting. A dot marks the ones that were changed.
- "Nền" (Background) and "Sticker": shelves, then a single row of drawings. The format and the layout are drawn and fit on one line. The panel keeps the same height from one tab to the next, with no gap below.
- The background of the chosen tab slides to the next one. What is chosen settles in the middle of its row.
- Behind Safari's bar, the page takes the colour of the bottom sheet: no more dark strip.
- Faster countdown: 3, 2, 1 on the beats of the music, about half a second per digit instead of one second. The time between two poses does not change, it follows the lyrics. Without music, the timer is three seconds by default instead of five, and the photo shows for one second.

**Fixed**
- On iPhone, the tiles of "Nền" were separated by large gaps.
- Changing the direction of the photos froze the screen, as did going back to the "Khung" (Frames) tab. The developed photos, the paper of the strips and the thumbnails are now kept, and the other directions are prepared while nothing is moving. The old composition crossfades into the new one.
- Changing film no longer blocks: the photos are developed one by one.
- Transitions between stages: the painting and what is laid on top of it are two separate images, which the phone moves without repainting anything.

| Longest freeze, Safari's engine on a Mac | Before | After |
| --- | --- | --- |
| Changing the direction of the photos | 218 ms | 19 ms |
| Going back to "Khung" | 245 ms | 19 ms |

## Transitions between stages and preloader

**Deployment**
- A push to GitHub no longer publishes the site: the version built there had neither music nor lyrics.

**Added**
- Each stage carries on the zoom of the entrance into the booth: you move forward into the screen you are leaving, which grows towards its subject and then fades, and the next one is waiting behind. The back button makes the opposite movement. Browsers without animated transitions keep a fade, and the movement is removed if the person has reduced animations.
- Preloader: a small photo strip reveals itself, slot by slot, as long as the painting, the booth and the display case are not painted. One second at least, seven at most.

**Changed**
- The final screen shows the composition right away, while the image to save is being prepared.
- Heavy drawings wait until the movement has started, so as not to freeze it on a slow phone.
- Importing eight reference photos took about ten seconds on a slow device, against a little over one now: the viewfinder freezes while they are read.

## Photo order, cropping, reference photos and lyrics

**Added**
- Drag a photo to change the order, with a finger, a mouse or the arrow keys. Within a strip, the others move aside; from one strip to the other, the two are swapped.
- Direction of the strip in the decoration: in a column, in a row or in a square. The strip can also be grabbed like a sticker, to move, rotate or enlarge it.
- Cropping of imported background images: drag, pinch, zoom, rotate, centre. It opens on import, then with a tap on the chosen tile. The photos use the same tool.
- "Ảnh mẫu" (References) in the booth: one reference photo per pose, see-through in the viewfinder, with adjustable opacity. During the 3-2-1 it almost fades away, and stays sharp in a small card. It does not enter the photo and does not leave the device.
- Lyrics in time with the song, if `public/audio/lyrics.lrc` is present. The file stays out of the repository.
- On the first visit, a photo lifts and slides a little to show that it can be moved.

**Changed**
- Photo screen: two buttons, no more sentence. Before the automatic printing, the "In ảnh" (Print) button fills up over 8 s; touching the screen stops it.
- Final screen: the options are above the buttons, with no credit and no sentence about privacy. On a computer, the image and the settings are side by side.
- Fewer explanations everywhere: session, feedback, gift link, new session.
- On a phone, the countdown is above the viewfinder, close to the lens, and no longer covers a face.
- "Chụp lại từ đầu" (Start over) asks for confirmation inside the button itself as long as nothing is saved. A double tap erases nothing.
- On a phone, the caption takes the whole line while you write it.
- On iPhone, "Lưu ảnh" (Save photo) opens the system menu: the image goes to Photos and not to Files.
- Only the backs with a note written on them are saved.
- Christmas stickers first, and never the same one twice side by side.
- On a pattern or an image, the words "Christmas Photobooth" are set on a paper label.
- Retaking or moving a photo no longer loses the decoration.

**Fixed**
- A strip that was moved or rotated went under the other one, with no way to bring it back. The last one touched stays in front.
- The handle of an enlarged strip could end up outside the image. It changes corner to stay within reach.
- Changing tab kept the toolbar of the strip.
- Strip held in hand: "Đóng" (Close) and "Xem mặt trước" (See the front) were unreadable, and overlapped the buttons below.
- Going back to the home screen erased the unsaved photos.
- On a computer, the formats of the "Nền" tab scrolled sideways and went out of the panel.
- "Lưu rồi chụp tiếp" (Save, then continue) erased the photos even if the image was not ready yet.
- "Len đan" (Knitted) frame in the six-slot format: the caption got lost in the light stitches.

## Stickers, backgrounds, buttons and feedback

**Added**
- 65 silhouette stickers, drawn for this site: flowers, hearts, bows, lace, animals, hair clips, Christmas, Vietnam. A single colour per sticker, chosen from a palette or matched to the background by itself. "Đổi kiểu" goes through four assortments. They replace the painting cutouts.
- 22 patterns (gingham, bows, dots, checkerboards, cement tiles…), 9 textures, 13 plain colours.
- Eight paintings from the Met: Sisley, Pissarro, Van Gogh, Manet, Hokusai. "Đổi nền" (Backdrop) shows them all and changes the scenery as soon as you touch a tile.
- Your own background, behind the booth as well as in the decoration. The image stays in the tab.
- Frequently asked questions, introduction of the author, feedback form through Instagram, and by email if a Resend key is set.
- A "Bạn thân" (Best friends) pose guide, for friends.
- Two agents in `.claude/agents/`: a Vietnamese Gen Z eye, and a writer for the questions and the introduction.

**Changed**
- Buttons, tabs, panels and sheets redesigned. The button is an enamelled plate with a rule engraved inside the edge. It responds as soon as the finger lands, and hover no longer exists for touch, where it stayed stuck. This rounded shape replaces the "8 px radius" rule of the `clean-ui` skill; photos and paper keep their square corners.
- On a phone, windows rise from the bottom and close by pulling them down.
- Vietnamese vocabulary revised after the Gen Z review.
- The machine starts by itself after 8 s instead of 3.
- "Chụp lượt mới" (New session) asks before erasing photos that are not saved.

**Fixed**
- Fair skin came out yellow and flat: the red reached 255. The highlights are now softened while keeping their tint. "Đà Lạt sớm" (Early Đà Lạt) turned faces green, it has been warmed up a little.
- Stopping the session erased the photos taken.
- An empty white frame appeared for a moment at the start of the session.
- On a computer, without music, the shutter went off the screen.
- The words "Christmas Photobooth" were unreadable on a light background.

## Sharing and deployment

**Added**
- "Chia sẻ" (Share) is always present on the final screen. On a phone, it opens the system's share menu with the image attached.
- On a computer, no network accepts an image sent by a site. The image is therefore copied, then you choose: Facebook, Messenger, Zalo, Threads, WhatsApp, X or Instagram. For Instagram, which requires a file, it is saved. If the copy is refused, saving is offered instead.
- The links to the networks contain neither photo, nor text, nor gift link.
- The site's address shows a preview with an image when it is pasted into a messaging app.
- Deployment on Vercel, with the music excerpt and without the full song.

## Gift link and documentation

**Added**
- "Tặng bạn bè" (Gift a booth) on the home screen: first name, note, painting and optional date. The sign in the form updates as you type. You copy the link, share it or try it.
- When the link opens: first name on the sign, chosen painting, date in the caption and on the stamp.
- After printing, a note laid on the tray announces the message. It opens the back of the first strip, which can be turned over and saved.
- In the decoration, the message is already on the back of the first strip and leaves with the export.
- `README.md`, `CHANGELOG.md`, `CREDITS.md`.

**Security and privacy**
- Everything is in the fragment of the address (`#t=`), which browsers do not send to the server. Nothing is kept on the device.
- The content of the link is treated as hostile: limited lengths (24 and 280 characters), painting taken from a closed list, real date, no extra field, no hidden character. At the slightest deviation, the normal booth opens.
- Each validation rule was broken on purpose to check that a test fails. Two of them made no test fail (size of the link, invalid UTF-8): their tests were strengthened.

**Fixed**
- On a phone, the buttons of the strip held in hand overflowed the screen.
- An automatically placed sticker could hide the caption, and so the first name of a gift. This area is now protected, like the faces.

## Decoration (`987c800`)

**Added**
- After printing, "Trang trí" (Decorate) opens a composition that is already decorated: velvet, garland, dahlias.
- Six Christmas frames and a white one, fifteen stickers cut out of the paintings and three drawn, seven typefaces, ten adjustable films.
- Backgrounds (paintings, velvet, lacquer, paper, colours), four image formats, several layouts.
- Gestures: drag, pinch, rotate, single handle, mouse wheel and keyboard. One gesture is one undo step.
- A message on the back of each strip.
- Final screen: save, share if the browser can share files, optional signature and back.

**Changed after trial**
- The music starts at the first verse instead of the passage chosen at first. Tempo reset to 108.25.
- Grain reduced on the ten films, and softened on small images, where it kept all its strength.
- The photo board shows the photos in their strips instead of a grid.
- "Chụp tiếp" (Shoot again) leads back to the booth instead of the home screen.

## Slower session (`8a6390d`)

- One pose about every 4.5 seconds, instead of the 2.6 aimed for at first. Five seconds by default without music.
- The outline of the lists no longer stays after a choice made with the mouse. It stays with the keyboard.
- Fifteen stickers cut out of the paintings, 428 KB in total.

## Session, films and printing (`6c8b02a`, `628fb59`)

**Added**
- Session of eight poses timed to the music, with a drawn pose guide, or session at your own pace.
- Ten films in WebGL2, visible live in the viewfinder, with a fallback without a graphics card.
- Photo board: retake a photo, swap, crop again.
- Photo import, HEIC included, with a format suited to the number of images.
- The machine: two strips come out and fall, sound and image on the same cues.
- Control pages `/dev/tempo` and `/dev/film`.

**Fixed**
- Some photos fired up to 144 ms late on a busy machine. The viewfinder now freezes for a moment before each shot, to let the photo through.

## Booth (`419aee5`)

- Home screen: the booth in front of a painting, the curtain that opens, the walk up to the viewfinder.
- Each camera error has its message and a way out: try again, take a photo or import. In an in-app browser that blocks the camera, a button copies the link.
- Reduced motion respected.

## Foundations (`aa18258`)

- Next.js 16, React 19, strict TypeScript, Tailwind 4. Static pages, no server.
- Colours and sizes as variables, fonts checked for Vietnamese, three languages.
- Four paintings in three sizes, AVIF and WebP.
- Continuous integration: style, build, types, unit tests.
