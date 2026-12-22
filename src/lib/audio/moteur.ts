import { usePreferences } from '@/lib/preferences';

type Mixage = { ctx: AudioContext; bruitages: GainNode; musique: GainNode; sortie: DynamicsCompressorNode };
let mixage: Mixage | null = null;

/** À appeler dans un geste : crée ou réveille l'audio. Rend null si l'appareil n'a pas WebAudio. */
export function debloquerAudio(): Mixage | null {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';             // iPhone : passe outre l'interrupteur silencieux
  } catch { /* lecture seule sur certaines versions */ }
  if (!mixage) {
    if (typeof AudioContext === 'undefined') return null;
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    const muet = ctx.createGain(), sortie = ctx.createDynamicsCompressor(), bruitages = ctx.createGain(), musique = ctx.createGain();
    sortie.threshold.value = -4; sortie.ratio.value = 16; sortie.attack.value = 0.002; sortie.release.value = 0.12;
    musique.gain.value = 0.8;
    bruitages.connect(sortie); musique.connect(sortie); sortie.connect(muet).connect(ctx.destination);
    const regler = () => muet.gain.setTargetAtTime(usePreferences.getState().muet ? 0 : 1, ctx.currentTime, 0.015);
    muet.gain.value = usePreferences.getState().muet ? 0 : 1;
    usePreferences.subscribe(regler);
    mixage = { ctx, bruitages, musique, sortie };
  }
  if (mixage.ctx.state !== 'running') void mixage.ctx.resume().catch(() => {});
  return mixage;
}
export const audio = () => mixage;
