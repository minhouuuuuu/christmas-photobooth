'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import initial from '@/lib/audio/tempo-map.json';
import * as Sounds from '@/lib/audio/sounds';
import { unlockAudio } from '@/lib/audio/engine';
import { makeSchedule, estimateTempo, RHYTHM, tappedTempo } from '@/lib/audio/tempo';

const SOUNDS = {
  'Curtain': (c, o, t) => Sounds.fabric(c, o, t), 'Metronome': (c, o, t) => [0, 0.5, 1].forEach((d, i) => Sounds.tick(c, o, t + d, i === 0)), 'Shutter': Sounds.shutterSound,
  'Motor': (c, o, t) => Sounds.engine(c, o, t), 'Cut': Sounds.cut, 'Thud': (c, o, t) => Sounds.thud(c, o, t), 'Paper': Sounds.paper, 'Scissors': Sounds.scissors, 'Whole print': (c, o, t) => Sounds.printing(c, o, t),
} as Record<string, (c: BaseAudioContext, o: AudioNode, t: number) => unknown>;

export function TempoTuner() {
  const [tempoMap, setTempoMap] = useState(initial), [buffer, setBuffer] = useState<AudioBuffer | null>(null), [info, setInfo] = useState(`Loading ${initial.source}`);
  const [click, setClick] = useState(true), wave = useRef<HTMLCanvasElement>(null), cursor = useRef<HTMLDivElement>(null), stopRef = useRef<(() => void) | null>(null), taps = useRef<number[]>([]);

  useEffect(() => {
    const ctx = new OfflineAudioContext(1, 1, 44100);
    fetch(`/audio/${initial.source}`).then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).then((b) => { setBuffer(b); setInfo(`${b.duration.toFixed(1)} s`); }).catch(() => setInfo('music.mp3 not found'));
  }, []);
  const view = { from: tempoMap.start - 1, a: tempoMap.start + tempoMap.duration + 1 };
  useEffect(() => {
    const c = wave.current; if (!c || !buffer) return; const W = (c.width = c.clientWidth * 2), H = (c.height = 280), x = c.getContext('2d')!, d = buffer.getChannelData(0), sr = buffer.sampleRate;
    const X = (t: number) => ((t - view.from) / (view.a - view.from)) * W; x.fillStyle = '#326384';
    for (let i = 0; i < W; i++) { const a = Math.floor((view.from + (i / W) * (view.a - view.from)) * sr), n = Math.floor(((view.a - view.from) * sr) / W); let m = 0; for (let k = a; k < a + n; k += 4) m = Math.max(m, Math.abs(d[k] ?? 0)); x.fillRect(i, H / 2 - (m * H) / 2, 1, m * H); }
    const cal = makeSchedule(tempoMap, RHYTHM); x.fillStyle = 'rgba(38,40,29,.45)';
    for (let t = cal.first; t < tempoMap.duration; t += cal.bar) x.fillRect(X(tempoMap.start + t), 0, 2, H);
    x.fillStyle = '#9A2F22'; cal.photos.forEach((p) => x.fillRect(X(tempoMap.start + p) - 2, 0, 5, H));
  });
  const stop = () => { stopRef.current?.(); stopRef.current = null; };
  function play() {
    stop(); const a = unlockAudio(); if (!a || !buffer) return;
    const cal = makeSchedule(tempoMap, RHYTHM), t0 = a.ctx.currentTime + 0.1, g = a.ctx.createGain(); g.connect(a.soundEffects);
    const s = a.ctx.createBufferSource(); s.buffer = buffer; s.connect(a.music); s.start(t0, tempoMap.start, tempoMap.duration);
    if (click) for (let i = 0; i * cal.beat + cal.first < tempoMap.duration; i++) Sounds.tick(a.ctx, g, t0 + cal.first + i * cal.beat, i % tempoMap.beatsPerBar === 0);
    cal.photos.forEach((p) => Sounds.shutterSound(a.ctx, g, t0 + p));
    let id = 0; const follow = () => { const t = tempoMap.start + a.ctx.currentTime - t0; if (cursor.current) cursor.current.style.left = `${((t - view.from) / (view.a - view.from)) * 100}%`; id = requestAnimationFrame(follow); }; follow();
    stopRef.current = () => { cancelAnimationFrame(id); g.disconnect(); try { s.stop(); } catch { /* already finished */ } };
  }
  useEffect(() => () => stopRef.current?.(), []);
  function estimate() {
    if (!buffer) return; const sr = buffer.sampleRate, a = Math.floor(tempoMap.start * sr), e = estimateTempo(buffer.getChannelData(0).subarray(a, a + 40 * sr), sr);
    setTempoMap({ ...tempoMap, bpm: e.bpm, firstBeat: Math.round((tempoMap.start + e.firstBeat) * 1000) / 1000 }); setInfo(`Estimate: ${e.bpm} BPM, confiance ${Math.round(e.confidence * 100)} %`);
  }
  function tapTempo() { const m = performance.now() / 1000, l = taps.current; if (l.length && m - l[l.length - 1] > 2) l.length = 0; l.push(m); const b = tappedTempo(l); if (b) setTempoMap({ ...tempoMap, bpm: b }); }
  const beat = 60 / tempoMap.bpm, field = (key: keyof typeof initial, name: string, step: number) => (
    <label className="flex flex-col">{name}<input type="number" step={step} value={tempoMap[key]} onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v) && (key === 'start' || v > 0)) setTempoMap({ ...tempoMap, [key]: v }); }} className="h-11 w-36 rounded-lg border border-ink bg-paper px-3" /></label>
  );
  return (
    <main className="min-h-svh space-y-6 bg-paper p-6">
      <h1 className="text-[length:var(--t-28)]">Song tempo</h1>
      <p role="status">{info}. Photos in red, first beats of each bar in grey.</p>
      <div className="relative"><canvas ref={wave} className="h-35 w-full bg-cloud" /><div ref={cursor} className="absolute inset-y-0 w-0.5 bg-rust" /></div>
      <div className="flex flex-wrap items-end gap-4">{field('bpm', 'BPM', 0.1)}{field('beatsPerBar', 'Beats per bar', 1)}{field('firstBeat', 'First beat (s)', 0.005)}{field('start', 'Start (s)', 0.1)}{field('duration', 'Duration (s)', 1)}</div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={play} disabled={!buffer}>Listen</Button><Button variant="secondary" onClick={stop}>Stop</Button>
        <Button variant="secondary" onClick={() => setTempoMap({ ...tempoMap, firstBeat: Math.round((tempoMap.firstBeat + beat) * 1000) / 1000 })}>Shift by one beat</Button>
        <Button variant="secondary" onClick={() => setTempoMap({ ...tempoMap, bpm: tempoMap.bpm / 2 })}>÷2</Button><Button variant="secondary" onClick={() => setTempoMap({ ...tempoMap, bpm: tempoMap.bpm * 2 })}>×2</Button>
        <Button variant="secondary" onClick={tapTempo}>Tap the tempo</Button><Button variant="secondary" onClick={estimate} disabled={!buffer}>Estimate</Button>
        <label className="flex items-center gap-2"><input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} className="size-5" />Click</label>
      </div>
      <pre className="overflow-x-auto bg-cloud p-4 font-sans">{JSON.stringify(tempoMap)}</pre>
      <p>Once it lines up, paste this line into src/lib/audio/tempo-map.json, then run <code>pnpm excerpt</code>.</p>
      <h2 className="text-[length:var(--t-28)]">Sound effects</h2>
      <div className="flex flex-wrap gap-3">{Object.entries(SOUNDS).map(([n, f]) => <Button key={n} variant="secondary" onClick={() => { const a = unlockAudio(); if (a) f(a.ctx, a.soundEffects, a.ctx.currentTime + 0.05); }}>{n}</Button>)}</div>
    </main>
  );
}
