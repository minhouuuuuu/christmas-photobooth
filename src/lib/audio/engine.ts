import { usePreferences } from '@/lib/preferences';

type Mixdown = { ctx: AudioContext; soundEffects: GainNode; music: GainNode; output: DynamicsCompressorNode };
let mixdown: Mixdown | null = null;

/** To be called inside a gesture: creates or wakes the audio. Returns null if the device has no WebAudio. */
export function unlockAudio(): Mixdown | null {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';             // iPhone: overrides the silent switch
  } catch { /* read-only on some versions */ }
  if (!mixdown) {
    if (typeof AudioContext === 'undefined') return null;
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    const muted = ctx.createGain(), output = ctx.createDynamicsCompressor(), soundEffects = ctx.createGain(), music = ctx.createGain();
    output.threshold.value = -4; output.ratio.value = 16; output.attack.value = 0.002; output.release.value = 0.12;
    music.gain.value = 0.8;
    soundEffects.connect(output); music.connect(output); output.connect(muted).connect(ctx.destination);
    const update = () => muted.gain.setTargetAtTime(usePreferences.getState().muted ? 0 : 1, ctx.currentTime, 0.015);
    muted.gain.value = usePreferences.getState().muted ? 0 : 1;
    usePreferences.subscribe(update);
    mixdown = { ctx, soundEffects, music, output };
  }
  if (mixdown.ctx.state !== 'running') void mixdown.ctx.resume().catch(() => {});
  return mixdown;
}
export const audio = () => mixdown;
