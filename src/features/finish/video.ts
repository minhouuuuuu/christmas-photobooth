import { FICHIER } from '@/config';
import { useEffect, useState } from 'react';
import type { Photo } from '@/lib/film/film';
import { dateCourte } from '@/lib/scene/legende';
import type { Scene } from '@/lib/scene/schema';
import { monterVideo } from '@/lib/timelapse/video';
import { useStudio } from '@/lib/studio';

export type VideoFinie = { scene: Scene; photos: (Photo | null)[]; url: string; fichier: File };
type Etat = { video: VideoFinie | null; avance: number; echec: boolean; scene: Scene | null };
// les trois formats, pour aller de l'un à l'autre sans rien refaire
let pretes: VideoFinie[] = []; const jeter = (l: VideoFinie[]) => { for (const v of l) setTimeout(() => URL.revokeObjectURL(v.url), 1000); };
useStudio.subscribe((s) => { if (!s.photos.length && pretes.length) { jeter(pretes); pretes = []; } });

/** Le timelapse de cette composition, fabriqué dès qu'on le demande. `scene` vide : rien à faire. */
export function useVideo(scene: Scene | undefined, photos: (Photo | null)[], essai: number): Omit<Etat, 'scene'> {
  const [etat, setEtat] = useState<Etat>({ video: null, avance: 0, echec: false, scene: null });
  useEffect(() => {
    if (!scene) return; let vivant = true; const dire = (p: Partial<Etat>) => { if (vivant) setEtat({ video: null, avance: 0, echec: false, scene, ...p }); };
    void (async () => {
      let v = pretes.find((x) => x.scene === scene && x.photos === photos);
      if (!v) {
        dire({}); const b = await monterVideo(scene, photos, (avance) => dire({ avance }), () => vivant); if (!b) return;
        v = { scene, photos, url: URL.createObjectURL(b), fichier: new File([b], `${FICHIER}-${dateCourte(new Date())}.mp4`, { type: 'video/mp4' }) };
        pretes.push(v); jeter(pretes.slice(0, -3)); pretes = pretes.slice(-3);
      }
      dire({ video: v, avance: 1 });
    })().catch((e) => { console.error(e); dire({ echec: true }); });
    return () => { vivant = false; };
  }, [scene, photos, essai]);
  return etat.scene === scene ? etat : { video: null, avance: 0, echec: false };
}
