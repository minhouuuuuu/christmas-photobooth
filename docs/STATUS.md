# Project status

The state of the project, to read at the start of a working session and to update before ending it. The detail of the changes is in [CHANGELOG.md](../CHANGELOG.md), how the code works is in [ARCHITECTURE.md](ARCHITECTURE.md). "The owner" is the person who decides what the site looks like and does.

**Last update: 29 December 2026.**

## Where things stand

The journey is complete, from the home screen to sharing, in all three languages.

| | Version |
| --- | --- |
| Last work finished and tested | batch 15 of the table below |
| Online and on GitHub | batch 15, commit `2a224b9`, deployed on 29 December 2026, with the excerpt of the Tết song |
| To do next | trial on a real iPhone (see the open points) |

## What has been done

| Batch | Subject | Commits |
| --- | --- | --- |
| 1 | Foundations: project, fonts, languages, paintings, stages, audio | `aa18258` |
| 2 | Booth: home screen, curtain, zoom up to the viewfinder, camera errors | `419aee5` |
| 3 | Session to music, ten films, photo board, printing | `6c8b02a`, `628fb59`, `8a6390d` |
| 4 | Decoration and final screen | `987c800`, `5401396` |
| 5 | Gift link, sharing on social networks, first deployment | `4e19143`, `e5e093f` |
| 6 | Silhouette stickers, backgrounds, buttons, feedback, questions, introduction, agents. Photo order, cropping, reference photos, lyrics | `3716209`, `5731086`, `8c8cc7f`, `cf988d3` |
| 7 | Animated transitions between stages, first preloader, end of automatic publishing | `0c85aa9`, `b372dfc` |
| 8 | Decoration on phones redone, faster countdown | `46cbcff`, `32d962c`, `cc4bf82`, `0cd0633` |
| 9 | Rotation without waiting, complete languages, 3.3 s between two photos, Renaissance preloader, documentation | `959ddf3`, `1247102`, `de57ede`, `475d62b` and following |
| 10 | Smooth first visit to each screen, iPhone keyboard, camera switching, larger help, sharing by use, photo at a distance, portfolio preview, Vietnamese texts | `60e3c48`, `b1bc7b4`, `f0ffae8`, `49f9201`, `8391eea`, `8e46493` |
| 11 | Sharpness on iPhone, a single font, graduated dial, a single style for what is chosen | `de6920d` |
| 12 | Sped-up video of the session | `3140e83` |
| 13 | Tết: booth, frames, backgrounds, paintings, far fewer stickers | `5bdb050`, `ff51192` |
| 14 | The whole repository in English: code, comments, file names, tests, documentation. Nothing changes on screen | `334d443` and following |
| 15 | Language chosen from the country, one preview per kind of link and per language | `c339914`, `e9e0de4`, `2a224b9` |

## Decisions, and why

A decision stands until the owner changes it. When it contradicts the original brief ([MEGA_PROMPT.md](../MEGA_PROMPT.md)) or a skill, the decision wins.

**Repository**
- Everything is in English since 29 December 2026; the original brief, [MEGA_PROMPT.md](../MEGA_PROMPT.md), was translated in place. French remains only as a language of the site (`fr.json` and the French names in the data), next to Vietnamese and English.
- Old links and settings still work: the header of the distance packet keeps its first French words, the preferences saved under the former names are read, and `AVIS_EMAIL` and `AVIS_EXPEDITEUR` are still accepted.

**Session**
- 3.3 s between two photos. The gap used to be 4.5 s, judged too slow. The countdown 3, 2, 1 follows the beats of the music, about half a second per digit.
- With the first song, the music started at the first verse, and the owner confirmed the use of that song on 22 December 2026.
- "Như Hoa Mùa Xuân" replaces the Christmas song: 128 BPM, starting at the chorus (2 min 44). The owner confirmed its use on the live site, and the passage, on 29 December 2026. Only the 41-second excerpt ships.
- No slogan in the booth.
- No light button. In its place, you switch cameras.
- The photo at a distance is made by two people, half each. The first one does not see the other live: they send a link, the other completes it whenever they want.
- "Chụp lượt mới" (New session), on the final screen, leads back to the booth, not to the home screen.
- The timelapse shows the finished composition filling up, not a full-frame film: that is what real booths give, and it keeps the stickers and the film that were chosen. It is silent, as the site's music must not leave in a file.

**Decoration**
- Few stickers, requested by the owner on 28 December 2026: at the start, one ornament and two silhouettes at most, and about twenty in the catalogue. Without room to be seen large, a sticker is not placed.
- Stickers are silhouettes in a single colour, except the ornaments. The painting cutouts of the beginning were not liked.
- On a phone, a single row per subject, and the settings right under the films.
- Little grain by default: too much noise in the first trial.

**Season**
- Tết replaces Christmas since 28 December 2026. Christmas is kept in the code, for next year.
- A Vietnamese Tết, not a Chinese New Year: peach and apricot trees, bánh chưng (square rice cakes), lanterns from Hội An, giấy điều (festive red paper), a goat (dê) for Đinh Mùi, the year of the Goat. No Chinese characters, no dragon.
- No fir green and red together over large areas: that is what made it look like Christmas.

**Interface**
- A single font, Apple's, everywhere, sign and captions included. Its licence forbids hosting it: the site takes the system's, so Roboto or Segoe UI outside Apple devices.
- Settings go through a graduated dial (`components/Dial.tsx`). The line with a round knob and the blue dot were judged ugly. No visible native slider.
- What is chosen is in ink: a 2 px ring around an image, a light background in a row, a thin rule under a word. Blue is left to links and focus.
- As few explanations as possible: no sentence under the titles, two buttons on the photo board.
- Rounded buttons with an engraved rule, instead of the 8 px radius asked for by the `clean-ui` skill. Photos and paper keep their square corners.
- Vietnamese is written the way people speak. The first versions sounded translated. To avoid: "trang" (page) as a subject, "người ấy" (that person), "người làm" (the maker), which also means a domestic worker.
- The language of a first visit is that of the country, at the owner's request on 29 December 2026: Vietnam in Vietnamese, France in French, the rest in English. A choice made by hand wins. `vi` saved before that date does not count as a choice, because it was saved for everyone.
- The preview of a link is in the sender's language, because a messaging app does not say where the reader is. It never shows a name, a message or a photo.
- The texts stay written by hand in the three languages. DeepL was suggested and is not needed: everything is fixed, and machine translation would bring back the tone that was just removed.
- A pill follows the cursor wherever you choose in a row or a list.
- Sharing asks for the use first: story, message or post. A site cannot open Instagram's story by itself with the image in it, the phone's menu takes care of that.
- No credit on the final screen. The options there are above the buttons.
- The preloader takes its inspiration from the movement of a site chosen by the owner (Shopify Editions, winter 2026), without reusing anything from it. The works come from the National Gallery of Art, in CC0.

**Privacy and rights**
- No photo, no first name and no message goes out on the network, except with the photo at a distance. That one goes through the server because a link cannot hold eight photos. It is encrypted in the browser, the key stays in the link, and everything is erased after seven days. A test watches the requests.
- The music and the lyrics stay out of the repository, which is public.
- A push no longer publishes the site: the version built from GitHub had neither music nor lyrics, and replaced the right one.

## Measurements

Taken on 23 December 2026 on a Mac, with batch 12 for the delay of the photos and batch 11 for the pixels. The first-visit figures date from batch 10, the rotation figures from batch 9. The test counts are those of batch 15.

| Measurement | Result | Limit |
| --- | --- | --- |
| Unit tests | 199 pass | all |
| Playwright journeys | 141 pass, 8 skipped because they do not apply to the screen tested | all |
| Largest delay of a photo with music | 19.3 ms | 50 ms |
| Pixels that differ between the screen and the export, phone | 0.09 % | 1 % |
| Requests containing a photo, a first name or a message, apart from the photo at a distance | 0 | 0 |

| Time lost in frozen frames, first visit | Safari before | Safari after | Chrome before | Chrome after |
| --- | --- | --- | --- | --- |
| Machine to decoration | 1204 ms | 131 ms | 800 ms | 231 ms |
| Decoration to final screen | 606 ms | 223 ms | 678 ms | 71 ms |
| First switch to 9:16 | 643 ms | 45 ms | 799 ms | 0 ms |
| First switch to square | 368 ms | 50 ms | 432 ms | 0 ms |

| Time per frame when rotating a strip by its handle | Before | After |
| --- | --- | --- |
| Safari's engine, median | 298 ms | 17 ms |
| Safari's engine, worst frame | 471 ms | 20 ms |
| Chrome, worst frame | 769 ms | 18 ms |

## Open points

**Decisions or actions for the owner**
- [ ] Photo at a distance: the private store `photobooth-duo` is created and linked to production, and the journey for two has been played online. Still to check, in the Vercel dashboard: that the files do carry an erase date seven days ahead.
- [ ] Feedback by email: create a Resend key and set `RESEND_API_KEY` and `FEEDBACK_EMAIL` in Vercel (see the README). In the meantime, the form goes through Instagram.
- [ ] Lyrics shown online: they have their own rights, separate from those of the recording. Only the use of the songs was confirmed. No lyrics file exists for the Tết song.
- [ ] After the three days of Tết (8 February 2027), the caption goes back to being the date: decide on the next dressing.

**To check on real devices**
- [ ] Once online: the three previews (site, gift, photo at a distance) in Zalo, Messenger, Instagram and Threads, and the language seen from France and from a third country (Vietnam is checked).
- [ ] iPhone, batch 12: make the video, save it in Photos, share it as a story. Safari 16.4 at least; below that, the button does not appear.
- [ ] iPhone, batch 11: sharpness of the home screen and of the stickers, dial with a finger (momentum, double tap, starting near the edge of the screen), memory with canvases at density 3.
- [ ] iPhone, batch 10: close the keyboard after adding a text, front and back camera, Instagram story and message from "Chia sẻ" (Share), photo at a distance between two phones.
- [ ] iPhone: camera, sound with the silent switch, sharing, saving to Photos, tiles of the "Nền" (Background) tab, strip behind Safari's bar, smoothness of rotation. The tests use Safari's engine on a Mac, not a phone.
- [ ] In-app browsers of Zalo, Messenger, Instagram and TikTok, with a gift link.
- [ ] A real HEIC photo.
- [ ] The films on several skin tones, with real photos.

**Ideas planned, not started**
- PDF printing, scissors to cut out your own stickers, a draft kept on the device.

## Keeping this document up to date

At the end of each batch:

1. Add a line to the table of batches, with the commits.
2. Correct "Where things stand". After a deployment, also change the commit that is online.
3. Note every decision of the owner and its reason. If it replaces an older one, change the older one instead of adding another.
4. Tick or remove the points that are settled, add the new ones.
5. Redo the measurements affected by the change, and note the date.
6. Write the matching section of the CHANGELOG.

The repository is public: no e-mail address, no personal detail, no song lyrics here.
