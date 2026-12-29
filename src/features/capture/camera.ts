/** Anything able to provide a live image. The webcam today, something else later. */
export interface CaptureSource {
  readonly stream: MediaStream;
  close(): void;
}
export type Face = 'user' | 'environment';
export type CameraError = 'denied' | 'none' | 'busy' | 'unavailable' | 'lost';

export function classify(e: unknown): CameraError {
  const name = e instanceof Error || (typeof e === 'object' && e && 'name' in e) ? (e as Error).name : '';
  switch (name) {
    case 'NotAllowedError': case 'PermissionDeniedError': return 'denied';
    case 'NotFoundError': case 'DevicesNotFoundError': case 'OverconstrainedError': return 'none';
    case 'NotReadableError': case 'TrackStartError': case 'AbortError': return 'busy';
    default: return 'unavailable';      // in-app browser, page without HTTPS, device policy
  }
}

/** The camera after this one: the other side of the phone, or a computer's next one. `null` if there is only one. */
export async function nextCamera(stream: MediaStream, face: Face): Promise<{ face: Face; device: string | null } | null> {
  const l = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'); if (l.length < 2) return null;
  const { facingMode, deviceId } = stream.getVideoTracks()[0]?.getSettings() ?? {};
  // a phone often has three lenses on the back: switch from front to rear, not from one to the other
  if (facingMode === 'user' || facingMode === 'environment') return { face: face === 'user' ? 'environment' : 'user', device: null };
  return { face: 'user', device: l[(l.findIndex((d) => d.deviceId === deviceId) + 1) % l.length].deviceId };
}

export async function openCamera(face: Face, onLost: () => void, device: string | null = null): Promise<CaptureSource> {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no mediaDevices'), { name: 'NotSupportedError' });
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { ...(device ? { deviceId: device } : { facingMode: face }), width: { ideal: 1920 }, height: { ideal: 1440 }, frameRate: { ideal: 30 } },
  });
  let closed = false;
  stream.getVideoTracks().forEach((p) => p.addEventListener('ended', () => { if (!closed) onLost(); }));
  return { stream, close() { closed = true; stream.getTracks().forEach((p) => p.stop()); } };
}
