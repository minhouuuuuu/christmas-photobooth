/** Tout ce qui sait fournir une image en direct. La webcam aujourd'hui, autre chose plus tard. */
export interface CaptureSource {
  readonly flux: MediaStream;
  fermer(): void;
}
export type Face = 'user' | 'environment';
export type ErreurCamera = 'refus' | 'aucune' | 'occupee' | 'indisponible' | 'coupee';

export function classer(e: unknown): ErreurCamera {
  const nom = e instanceof Error || (typeof e === 'object' && e && 'name' in e) ? (e as Error).name : '';
  switch (nom) {
    case 'NotAllowedError': case 'PermissionDeniedError': return 'refus';
    case 'NotFoundError': case 'DevicesNotFoundError': case 'OverconstrainedError': return 'aucune';
    case 'NotReadableError': case 'TrackStartError': case 'AbortError': return 'occupee';
    default: return 'indisponible';      // navigateur intégré, page sans HTTPS, politique de l'appareil
  }
}

export async function ouvrirCamera(face: Face, surCoupure: () => void): Promise<CaptureSource> {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('mediaDevices absent'), { name: 'NotSupportedError' });
  const flux = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: face, width: { ideal: 1920 }, height: { ideal: 1440 }, frameRate: { ideal: 30 } },
  });
  let ferme = false;
  flux.getVideoTracks().forEach((p) => p.addEventListener('ended', () => { if (!ferme) surCoupure(); }));
  return { flux, fermer() { ferme = true; flux.getTracks().forEach((p) => p.stop()); } };
}
