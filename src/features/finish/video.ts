import { FILE_NAME } from '@/config';
import { useEffect, useState } from 'react';
import type { Photo } from '@/lib/film/film';
import { shortDate } from '@/lib/scene/caption';
import type { Scene } from '@/lib/scene/schema';
import { makeVideo } from '@/lib/timelapse/video';
import { useStudio } from '@/lib/studio';

export type FinishedVideo = { scene: Scene; photos: (Photo | null)[]; url: string; file: File };
type State = { video: FinishedVideo | null; progress: number; failure: boolean; scene: Scene | null };
// the three formats, to go from one to another without redoing anything
let ready: FinishedVideo[] = []; const discard = (l: FinishedVideo[]) => { for (const v of l) setTimeout(() => URL.revokeObjectURL(v.url), 1000); };
useStudio.subscribe((s) => { if (!s.photos.length && ready.length) { discard(ready); ready = []; } });

/** The timelapse of this composition, made as soon as it is asked for. Empty `scene`: nothing to do. */
export function useVideo(scene: Scene | undefined, photos: (Photo | null)[], attempt: number): Omit<State, 'scene'> {
  const [state, setState] = useState<State>({ video: null, progress: 0, failure: false, scene: null });
  useEffect(() => {
    if (!scene) return; let alive = true; const report = (p: Partial<State>) => { if (alive) setState({ video: null, progress: 0, failure: false, scene, ...p }); };
    void (async () => {
      let v = ready.find((x) => x.scene === scene && x.photos === photos);
      if (!v) {
        report({}); const b = await makeVideo(scene, photos, (progress) => report({ progress }), () => alive); if (!b) return;
        v = { scene, photos, url: URL.createObjectURL(b), file: new File([b], `${FILE_NAME}-${shortDate(new Date())}.mp4`, { type: 'video/mp4' }) };
        ready.push(v); discard(ready.slice(0, -3)); ready = ready.slice(-3);
      }
      report({ video: v, progress: 1 });
    })().catch((e) => { console.error(e); report({ failure: true }); });
    return () => { alive = false; };
  }, [scene, photos, attempt]);
  return state.scene === scene ? state : { video: null, progress: 0, failure: false };
}
