---
name: music-session
description: Photo session timed to music, tempo of an mp3, countdown, pose guide, sound effects and synchronised printing of two strips. Use for audio, the timer, the shutter releases, the sound of the machine, the falling photos, or the tempo tuning page.
---

# Session in music

- `scripts/tempo.js`: `estimateTempo`, `tappedTempo`, `makeSchedule`, `state`. Pure functions.
- `scripts/sounds.js`: every sound, synthesised. `printing()` schedules the whole scene and returns its cues.

## Installing a song

1. The main file is `public/audio/music.mp3`. If it is missing, ask for it, and move on with `tick()` as a metronome.
2. Page `/dev/tempo`: decodes the mp3, shows the waveform, suggests the result of `estimateTempo`, plays the music with a click on top. The owner tunes by ear: bpm, first beat **of the bar**, start of the excerpt. Buttons ÷2, ×2 and tapped tempo.
3. Save the values in `src/lib/audio/tempo-map.json`: `{ source, bpm, beatsPerBar, firstBeat, start, duration }`. The rights flag is `RIGHTS_CONFIRMED`, in `src/lib/audio/tracks.ts`.

The estimate lands within 0.1 BPM on test tracks, but it can be off by a factor of 2, or on the wrong beat of the bar, on a real song. **Never approve it without the owner's ear.**

## Synchronisation

- Single clock: `AudioContext.currentTime`. On every frame, read `state(schedule, now - start)`. Do not add durations up, do not use `setTimeout` to fire the shutter.
- Schedule the shutter ahead, on the exact moment. Capture the video frame closest to that moment.
- Subtract `outputLatency` when it exists, otherwise the photo fires before the sound on a Bluetooth headset.
- Create or wake the `AudioContext` inside the click. Set `navigator.audioSession.type = 'playback'` if it exists.
- Hidden tab or incoming call: clean pause, then resume at the current pose.
- Everything must remain playable without sound.

## Printing

`printing(ctx, out, t)` returns `{ cues: [{ start, jolts: [{ t, progress }], release, impact }], end }`.

- The strip comes down following `jolts`: at time `t`, it is at `progress`. Between two jolts, it **stops**. That jerkiness is what makes the machine believable.
- `release`: start of the fall. `impact`: the knock, with the vibration and the small bounce.
- Do not slow the image down separately from the sound. To speed up, reschedule both.

## Levels

Music 0.8. Sound effects 1. While printing, music at 0.3 with a 200 ms transition. A limiter (`DynamicsCompressorNode`) on the output. The same mix goes to the video.

The synthesised effects are provisional: the signals were checked, but nobody has listened to them. If they sound wrong, replace them with CC0 recordings, keeping the same functions and the same cues.
