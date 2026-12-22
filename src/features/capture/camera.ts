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

/** La caméra d'après : l'autre côté du téléphone, ou la suivante d'un ordinateur. `null` s'il n'y en a qu'une. */
export async function cameraSuivante(flux: MediaStream, face: Face): Promise<{ face: Face; appareil: string | null } | null> {
  const l = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'); if (l.length < 2) return null;
  const { facingMode, deviceId } = flux.getVideoTracks()[0]?.getSettings() ?? {};
  // un téléphone a souvent trois objectifs au dos : on passe de l'avant à l'arrière, pas de l'un à l'autre
  if (facingMode === 'user' || facingMode === 'environment') return { face: face === 'user' ? 'environment' : 'user', appareil: null };
  return { face: 'user', appareil: l[(l.findIndex((d) => d.deviceId === deviceId) + 1) % l.length].deviceId };
}

export async function ouvrirCamera(face: Face, surCoupure: () => void, appareil: string | null = null): Promise<CaptureSource> {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('mediaDevices absent'), { name: 'NotSupportedError' });
  const flux = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { ...(appareil ? { deviceId: appareil } : { facingMode: face }), width: { ideal: 1920 }, height: { ideal: 1440 }, frameRate: { ideal: 30 } },
  });
  let ferme = false;
  flux.getVideoTracks().forEach((p) => p.addEventListener('ended', () => { if (!ferme) surCoupure(); }));
  return { flux, fermer() { ferme = true; flux.getTracks().forEach((p) => p.stop()); } };
}
