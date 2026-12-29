'use client';
import { useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import initiale from '@/lib/audio/carte.json';
import * as Sons from '@/lib/audio/bruitages';
import { debloquerAudio } from '@/lib/audio/moteur';
import { calendrier, estimerTempo, RYTHME, tempoTape } from '@/lib/audio/tempo';

const SONS = {
  'Rideau': (c, o, t) => Sons.tissu(c, o, t), 'Métronome': (c, o, t) => [0, 0.5, 1].forEach((d, i) => Sons.top(c, o, t + d, i === 0)), 'Obturateur': Sons.obturateur,
  'Moteur': (c, o, t) => Sons.moteur(c, o, t), 'Coupe': Sons.coupe, 'Toc': (c, o, t) => Sons.toc(c, o, t), 'Papier': Sons.papier, 'Ciseaux': Sons.ciseaux, 'Impression entière': (c, o, t) => Sons.impression(c, o, t),
} as Record<string, (c: BaseAudioContext, o: AudioNode, t: number) => unknown>;

export function ReglageTempo() {
  const [carte, setCarte] = useState(initiale), [tampon, setTampon] = useState<AudioBuffer | null>(null), [info, setInfo] = useState(`Chargement de ${initiale.source}`);
  const [clic, setClic] = useState(true), onde = useRef<HTMLCanvasElement>(null), curseur = useRef<HTMLDivElement>(null), arret = useRef<(() => void) | null>(null), appuis = useRef<number[]>([]);

  useEffect(() => {
    const ctx = new OfflineAudioContext(1, 1, 44100);
    fetch(`/audio/${initiale.source}`).then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).then((b) => { setTampon(b); setInfo(`${b.duration.toFixed(1)} s`); }).catch(() => setInfo('music.mp3 introuvable'));
  }, []);
  const vue = { de: carte.debut - 1, a: carte.debut + carte.duree + 1 };
  useEffect(() => {
    const c = onde.current; if (!c || !tampon) return; const W = (c.width = c.clientWidth * 2), H = (c.height = 280), x = c.getContext('2d')!, d = tampon.getChannelData(0), sr = tampon.sampleRate;
    const X = (t: number) => ((t - vue.de) / (vue.a - vue.de)) * W; x.fillStyle = '#326384';
    for (let i = 0; i < W; i++) { const a = Math.floor((vue.de + (i / W) * (vue.a - vue.de)) * sr), n = Math.floor(((vue.a - vue.de) * sr) / W); let m = 0; for (let k = a; k < a + n; k += 4) m = Math.max(m, Math.abs(d[k] ?? 0)); x.fillRect(i, H / 2 - (m * H) / 2, 1, m * H); }
    const cal = calendrier(carte, RYTHME); x.fillStyle = 'rgba(38,40,29,.45)';
    for (let t = cal.premier; t < carte.duree; t += cal.mesure) x.fillRect(X(carte.debut + t), 0, 2, H);
    x.fillStyle = '#9A2F22'; cal.photos.forEach((p) => x.fillRect(X(carte.debut + p) - 2, 0, 5, H));
  });
  const stop = () => { arret.current?.(); arret.current = null; };
  function jouer() {
    stop(); const a = debloquerAudio(); if (!a || !tampon) return;
    const cal = calendrier(carte, RYTHME), t0 = a.ctx.currentTime + 0.1, g = a.ctx.createGain(); g.connect(a.bruitages);
    const s = a.ctx.createBufferSource(); s.buffer = tampon; s.connect(a.musique); s.start(t0, carte.debut, carte.duree);
    if (clic) for (let i = 0; i * cal.temps + cal.premier < carte.duree; i++) Sons.top(a.ctx, g, t0 + cal.premier + i * cal.temps, i % carte.tempsParMesure === 0);
    cal.photos.forEach((p) => Sons.obturateur(a.ctx, g, t0 + p));
    let id = 0; const suivre = () => { const t = carte.debut + a.ctx.currentTime - t0; if (curseur.current) curseur.current.style.left = `${((t - vue.de) / (vue.a - vue.de)) * 100}%`; id = requestAnimationFrame(suivre); }; suivre();
    arret.current = () => { cancelAnimationFrame(id); g.disconnect(); try { s.stop(); } catch { /* déjà fini */ } };
  }
  useEffect(() => () => arret.current?.(), []);
  function estimer() {
    if (!tampon) return; const sr = tampon.sampleRate, a = Math.floor(carte.debut * sr), e = estimerTempo(tampon.getChannelData(0).subarray(a, a + 40 * sr), sr);
    setCarte({ ...carte, bpm: e.bpm, premierTemps: Math.round((carte.debut + e.premierTemps) * 1000) / 1000 }); setInfo(`Estimation : ${e.bpm} BPM, confiance ${Math.round(e.confiance * 100)} %`);
  }
  function taper() { const m = performance.now() / 1000, l = appuis.current; if (l.length && m - l[l.length - 1] > 2) l.length = 0; l.push(m); const b = tempoTape(l); if (b) setCarte({ ...carte, bpm: b }); }
  const temps = 60 / carte.bpm, champ = (cle: keyof typeof initiale, nom: string, pas: number) => (
    <label className="flex flex-col">{nom}<input type="number" step={pas} value={carte[cle]} onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v) && (cle === 'debut' || v > 0)) setCarte({ ...carte, [cle]: v }); }} className="h-11 w-36 rounded-lg border border-encre bg-papier px-3" /></label>
  );
  return (
    <main className="min-h-svh space-y-6 bg-papier p-6">
      <h1 className="text-[length:var(--t-28)]">Tempo du morceau</h1>
      <p role="status">{info}. En rouge, les photos ; en gris, les premiers temps de mesure.</p>
      <div className="relative"><canvas ref={onde} className="h-35 w-full bg-nuage" /><div ref={curseur} className="absolute inset-y-0 w-0.5 bg-canot" /></div>
      <div className="flex flex-wrap items-end gap-4">{champ('bpm', 'BPM', 0.1)}{champ('tempsParMesure', 'Temps par mesure', 1)}{champ('premierTemps', 'Premier temps (s)', 0.005)}{champ('debut', 'Début (s)', 0.1)}{champ('duree', 'Durée (s)', 1)}</div>
      <div className="flex flex-wrap gap-3">
        <Bouton onClick={jouer} disabled={!tampon}>Écouter</Bouton><Bouton variante="secondaire" onClick={stop}>Arrêter</Bouton>
        <Bouton variante="secondaire" onClick={() => setCarte({ ...carte, premierTemps: Math.round((carte.premierTemps + temps) * 1000) / 1000 })}>Décaler d’un temps</Bouton>
        <Bouton variante="secondaire" onClick={() => setCarte({ ...carte, bpm: carte.bpm / 2 })}>÷2</Bouton><Bouton variante="secondaire" onClick={() => setCarte({ ...carte, bpm: carte.bpm * 2 })}>×2</Bouton>
        <Bouton variante="secondaire" onClick={taper}>Taper le tempo</Bouton><Bouton variante="secondaire" onClick={estimer} disabled={!tampon}>Estimer</Bouton>
        <label className="flex items-center gap-2"><input type="checkbox" checked={clic} onChange={(e) => setClic(e.target.checked)} className="size-5" />Clic</label>
      </div>
      <pre className="overflow-x-auto bg-nuage p-4 font-sans">{JSON.stringify(carte)}</pre>
      <p>Une fois calé, colle cette ligne dans src/lib/audio/carte.json, puis lance <code>pnpm extrait</code>.</p>
      <h2 className="text-[length:var(--t-28)]">Bruitages</h2>
      <div className="flex flex-wrap gap-3">{Object.entries(SONS).map(([n, f]) => <Bouton key={n} variante="secondaire" onClick={() => { const a = debloquerAudio(); if (a) f(a.ctx, a.bruitages, a.ctx.currentTime + 0.05); }}>{n}</Bouton>)}</div>
    </main>
  );
}
