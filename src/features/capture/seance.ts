import { audio } from '@/lib/audio/moteur';
import { obturateur, top } from '@/lib/audio/bruitages';
import type { Piste } from '@/lib/audio/pistes';
import { calendrier, RYTHME } from '@/lib/audio/tempo';

/** `unite` : durée d'un chiffre du décompte (un temps de la musique, une demi-seconde au moins), `temps` : un temps de la musique. Instants en secondes depuis le départ. `debuts[i]` : la pose i commence, `photos[i]` : elle est prise. */
export type Plan = { avant: number; tops: number[]; debuts: number[]; photos: number[]; unite: number; temps: number; fin: number };

export function planMusique(piste: Piste, poses: number): Plan {
  const c = calendrier(piste.carte, { poses, ...RYTHME });
  return { avant: 3 * c.temps, tops: [-3, -2, -1].map((n) => n * c.temps), debuts: c.photos.map((_, i) => (i ? c.photos[i - 1] : 0)), photos: c.photos, unite: c.temps * Math.max(1, Math.ceil(0.5 / c.temps - 1e-6)), temps: c.temps, fin: c.fin };
}
/** À son rythme : `delai` secondes par pose, puis une seconde pour voir la photo. */
export function planLibre(delai: number, poses: number, apercu = 1): Plan {
  const debuts = Array.from({ length: poses }, (_, i) => i * (delai + apercu)), photos = debuts.map((d) => d + delai);
  return { avant: 0, tops: photos.flatMap((t) => [t - 3, t - 2, t - 1]), debuts, photos, unite: 1, temps: 1, fin: photos[poses - 1] + apercu };
}

export type Instant = { i: number; avance: number; restant: number; avantPhoto: number };
/** Où en est la séance à l'instant t. `restant` : temps (ou secondes) avant la photo. */
export function lire(plan: Plan, t: number): Instant {
  const n = plan.photos.length, k = plan.photos.findIndex((p) => t < p), i = k < 0 ? n - 1 : k;
  const avantPhoto = plan.photos[i] - t, duree = plan.photos[i] - plan.debuts[i];
  return { i, avance: k < 0 ? 1 : Math.min(1, Math.max(0, (t - plan.debuts[i]) / duree)), restant: Math.max(0, Math.ceil(avantPhoto / plan.unite - 1e-6)), avantPhoto };
}

/** Vrai juste avant une photo, ou pendant la lecture des modèles : le viseur se fige pour laisser le fil principal au travail en cours. */
export const priorite = { photo: false };
const MARGE = 0.09;

type Options = {
  plan: Plan; piste: Piste | null;
  surImage: (x: Instant, t: number) => void;
  surPhoto: (i: number, ecartMs: number) => void;
  surFin: () => void;
};

/**
 * Joue une séance. L'horloge audio est la seule horloge : aucun setTimeout ne décide d'une photo.
 * Sans audio (bloqué ou absent), l'horloge du navigateur prend le relais et la séance reste jouable.
 */
export function jouer({ plan, piste, surImage, surPhoto, surFin }: Options) {
  const a = audio(), son = a && a.ctx.state === 'running' ? a : null;
  let decalage = 0, cacheA = 0, image = 0, prise = 0, fini = false;
  const maintenant = () => (son ? son.ctx.currentTime : performance.now() / 1000 - decalage);
  // un casque Bluetooth fait entendre le son en retard : l'image attend le son
  const latence = () => (son ? Math.min(0.5, son.ctx.outputLatency || 0) : 0);
  const depart = maintenant() + 0.15 + plan.avant;
  let bus: GainNode | null = null, source: AudioBufferSourceNode | null = null;
  if (son) {
    bus = son.ctx.createGain(); bus.connect(son.bruitages);
    plan.tops.forEach((t, i) => top(son.ctx, bus!, depart + t, i % 3 === 0));
    plan.photos.forEach((t) => obturateur(son.ctx, bus!, depart + t));
    if (piste?.tampon) {
      source = son.ctx.createBufferSource(); source.buffer = piste.tampon;
      const g = son.ctx.createGain(); source.connect(g).connect(son.musique);
      const sortie = depart + plan.fin; g.gain.setValueAtTime(1, sortie - plan.temps * 3); g.gain.linearRampToValueAtTime(0.0001, sortie + 0.6);
      source.start(depart, piste.decalage); source.stop(sortie + 0.7);
    } else if (piste) for (let t = 0, i = 0; t < plan.fin; t += plan.temps, i++) if (!plan.photos.some((p) => Math.abs(p - t) < 0.1)) top(son.ctx, bus, depart + t, i % piste.carte.tempsParMesure === 0);
  }
  // onglet caché ou appel : tout s'arrête, puis reprend à la pose en cours
  const visibilite = () => {
    if (document.hidden) { if (son) void son.ctx.suspend(); else cacheA = performance.now(); }
    else if (son) void son.ctx.resume(); else decalage += (performance.now() - cacheA) / 1000;
  };
  const reveiller = () => { if (son && son.ctx.state !== 'running' && !document.hidden) void son.ctx.resume(); };
  document.addEventListener('visibilitychange', visibilite); addEventListener('pointerdown', reveiller);

  const arreter = () => {
    if (fini) return; fini = true; priorite.photo = false;
    cancelAnimationFrame(image); document.removeEventListener('visibilitychange', visibilite); removeEventListener('pointerdown', reveiller);
    if (bus && son) { bus.gain.setTargetAtTime(0, son.ctx.currentTime, 0.02); const b = bus; setTimeout(() => b.disconnect(), 200); }
  };
  const boucle = () => {
    if (fini) return;
    const t = maintenant() - latence() - depart;
    while (prise < plan.photos.length && t >= plan.photos[prise]) { const i = prise++; surPhoto(i, (t - plan.photos[i]) * 1000); if (fini) return; }
    const x = lire(plan, t); priorite.photo = x.avantPhoto > 0 && x.avantPhoto < MARGE;
    surImage(x, t);
    if (t >= plan.fin) { arreter(); surFin(); return; }
    image = requestAnimationFrame(boucle);
  };
  image = requestAnimationFrame(boucle);
  return () => { if (!fini) { try { source?.stop(); } catch { /* pas encore partie */ } } arreter(); };
}
