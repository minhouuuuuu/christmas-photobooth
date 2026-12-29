import { audio } from '@/lib/audio/engine';
import { shutterSound, tick } from '@/lib/audio/sounds';
import type { Track } from '@/lib/audio/tracks';
import { makeSchedule, RHYTHM } from '@/lib/audio/tempo';

/** `unit`: duration of one countdown digit (a beat of the music, half a second at least), `beat`: a beat of the music. Times in seconds from the start. `starts[i]`: pose i begins, `photos[i]`: it is taken. */
export type Plan = { before: number; ticks: number[]; starts: number[]; photos: number[]; unit: number; beat: number; end: number };

export function musicPlan(track: Track, poses: number): Plan {
  const c = makeSchedule(track.tempoMap, { poses, ...RHYTHM });
  return { before: 3 * c.beat, ticks: [-3, -2, -1].map((n) => n * c.beat), starts: c.photos.map((_, i) => (i ? c.photos[i - 1] : 0)), photos: c.photos, unit: c.beat * Math.max(1, Math.ceil(0.5 / c.beat - 1e-6)), beat: c.beat, end: c.end };
}
/** At your own pace: `delay` seconds per pose, then a second to see the photo. */
export function freePlan(delay: number, poses: number, preview = 1): Plan {
  const starts = Array.from({ length: poses }, (_, i) => i * (delay + preview)), photos = starts.map((d) => d + delay);
  return { before: 0, ticks: photos.flatMap((t) => [t - 3, t - 2, t - 1]), starts, photos, unit: 1, beat: 1, end: photos[poses - 1] + preview };
}

export type Instant = { i: number; progress: number; remaining: number; untilPhoto: number };
/** Where the session is at time t. `remaining`: beats (or seconds) before the photo. */
export function read(plan: Plan, t: number): Instant {
  const n = plan.photos.length, k = plan.photos.findIndex((p) => t < p), i = k < 0 ? n - 1 : k;
  const untilPhoto = plan.photos[i] - t, duration = plan.photos[i] - plan.starts[i];
  return { i, progress: k < 0 ? 1 : Math.min(1, Math.max(0, (t - plan.starts[i]) / duration)), remaining: Math.max(0, Math.ceil(untilPhoto / plan.unit - 1e-6)), untilPhoto };
}

/** True just before a photo, or while references are being read: the viewfinder freezes to leave the main thread to the work in progress. */
export const priority = { photo: false };
const MARGIN = 0.09;

type Options = {
  plan: Plan; track: Track | null;
  onImage: (x: Instant, t: number) => void;
  onPhoto: (i: number, lagMs: number) => void;
  onEnd: () => void;
};

/**
 * Plays a session. The audio clock is the only clock: no setTimeout decides on a photo.
 * Without audio (blocked or missing), the browser's clock takes over and the session stays playable.
 */
export function play({ plan, track, onImage, onPhoto, onEnd }: Options) {
  const a = audio(), sound = a && a.ctx.state === 'running' ? a : null;
  let offset = 0, cacheA = 0, image = 0, takenAt = 0, finished = false;
  const now = () => (sound ? sound.ctx.currentTime : performance.now() / 1000 - offset);
  // a Bluetooth headset plays the sound late: the image waits for the sound
  const latency = () => (sound ? Math.min(0.5, sound.ctx.outputLatency || 0) : 0);
  const initial = now() + 0.15 + plan.before;
  let bus: GainNode | null = null, source: AudioBufferSourceNode | null = null;
  if (sound) {
    bus = sound.ctx.createGain(); bus.connect(sound.soundEffects);
    plan.ticks.forEach((t, i) => tick(sound.ctx, bus!, initial + t, i % 3 === 0));
    plan.photos.forEach((t) => shutterSound(sound.ctx, bus!, initial + t));
    if (track?.buffer) {
      source = sound.ctx.createBufferSource(); source.buffer = track.buffer;
      const g = sound.ctx.createGain(); source.connect(g).connect(sound.music);
      const output = initial + plan.end; g.gain.setValueAtTime(1, output - plan.beat * 3); g.gain.linearRampToValueAtTime(0.0001, output + 0.6);
      source.start(initial, track.offset); source.stop(output + 0.7);
    } else if (track) for (let t = 0, i = 0; t < plan.end; t += plan.beat, i++) if (!plan.photos.some((p) => Math.abs(p - t) < 0.1)) tick(sound.ctx, bus, initial + t, i % track.tempoMap.beatsPerBar === 0);
  }
  // hidden tab or phone call: everything stops, then resumes at the current pose
  const visibility = () => {
    if (document.hidden) { if (sound) void sound.ctx.suspend(); else cacheA = performance.now(); }
    else if (sound) void sound.ctx.resume(); else offset += (performance.now() - cacheA) / 1000;
  };
  const wake = () => { if (sound && sound.ctx.state !== 'running' && !document.hidden) void sound.ctx.resume(); };
  document.addEventListener('visibilitychange', visibility); addEventListener('pointerdown', wake);

  const stop = () => {
    if (finished) return; finished = true; priority.photo = false;
    cancelAnimationFrame(image); document.removeEventListener('visibilitychange', visibility); removeEventListener('pointerdown', wake);
    if (bus && sound) { bus.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.02); const b = bus; setTimeout(() => b.disconnect(), 200); }
  };
  const loop = () => {
    if (finished) return;
    const t = now() - latency() - initial;
    while (takenAt < plan.photos.length && t >= plan.photos[takenAt]) { const i = takenAt++; onPhoto(i, (t - plan.photos[i]) * 1000); if (finished) return; }
    const x = read(plan, t); priority.photo = x.untilPhoto > 0 && x.untilPhoto < MARGIN;
    onImage(x, t);
    if (t >= plan.end) { stop(); onEnd(); return; }
    image = requestAnimationFrame(loop);
  };
  image = requestAnimationFrame(loop);
  return () => { if (!finished) { try { source?.stop(); } catch { /* not started yet */ } } stop(); };
}
