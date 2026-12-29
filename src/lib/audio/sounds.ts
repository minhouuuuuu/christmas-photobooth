// Provisional sound effects, synthesised with WebAudio. No file to load, no rights to clear.
// Each function schedules a sound at time t (AudioContext.currentTime) to the `out` output.

export type Cue = { start: number; jolts: { t: number; progress: number }[]; release: number; impact: number };

function noise(ctx: BaseAudioContext, duration: number) {
  const b = ctx.createBuffer(1, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
function envelope(ctx: BaseAudioContext, out: AudioNode, t: number, attack: number, fall: number, level: number) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + fall);
  g.connect(out); return g;
}
function filter(ctx: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.8) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
function whoosh(ctx: BaseAudioContext, out: AudioNode, t: number, { f, q = 0.8, type = 'bandpass', attack = 0.002, fall = 0.05, level = 0.4 }: { f: number; q?: number; type?: BiquadFilterType; attack?: number; fall?: number; level?: number }) {
  const s = noise(ctx, attack + fall + 0.02); s.connect(filter(ctx, type, f, q)).connect(envelope(ctx, out, t, attack, fall, level)); s.start(t);
}
function note(ctx: BaseAudioContext, out: AudioNode, t: number, { f, f2 = f, shape = 'sine', attack = 0.002, fall = 0.08, level = 0.4 }: { f: number; f2?: number; shape?: OscillatorType; attack?: number; fall?: number; level?: number }) {
  const o = ctx.createOscillator(); o.type = shape; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + attack + fall);
  o.connect(envelope(ctx, out, t, attack, fall, level)); o.start(t); o.stop(t + attack + fall + 0.03);
}
const v = (x: number, k = 0.08) => x * (1 + (Math.random() - 0.5) * 2 * k);           // never the same twice

export function tick(ctx: BaseAudioContext, out: AudioNode, t: number, strong = false) {                                // wooden metronome
  note(ctx, out, t, { f: v(strong ? 1250 : 940, .02), f2: strong ? 900 : 680, shape: 'triangle', fall: .055, level: .5 });
  whoosh(ctx, out, t, { f: 2300, q: 2, fall: .018, level: .25 });
}
export function shutterSound(ctx: BaseAudioContext, out: AudioNode, t: number) {                                       // mirror, curtain, return
  whoosh(ctx, out, t, { f: v(3400), q: 1.1, fall: .022, level: .7 }); note(ctx, out, t, { f: v(190), f2: 90, fall: .045, level: .45 });
  whoosh(ctx, out, t + v(.062), { f: v(2300), q: 1.4, fall: .030, level: .55 }); note(ctx, out, t + .066, { f: 150, f2: 80, fall: .05, level: .3 });
}
export function fabric(ctx: BaseAudioContext, out: AudioNode, t: number, duration = .9) {                                 // the curtain
  const s = noise(ctx, duration), f = filter(ctx, 'bandpass', 700, .6); f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1900, t + duration * .5); f.frequency.linearRampToValueAtTime(700, t + duration);
  s.connect(f).connect(envelope(ctx, out, t, duration * .35, duration * .65, .22)); s.start(t);
  for (let i = 0; i < 9; i++) whoosh(ctx, out, t + (duration * i) / 10 + Math.random() * .03, { f: 5200, q: 6, fall: .02, level: .10 });   // rings
}

// Print motor. Returns the list of jolts { t, progress (0 to 1) }: the strip animation
// must follow THESE values, that is what makes the machine feel like it is really printing.
export function engine(ctx: BaseAudioContext, out: AudioNode, t: number, duration = 2.8, perSecond = 11) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .12); g.gain.setValueAtTime(.16, t + duration - .12); g.gain.exponentialRampToValueAtTime(0.0001, t + duration); g.connect(out);
  const lp = filter(ctx, 'lowpass', 620, .7); lp.connect(g);
  for (const [f, d] of [[58, 0], [116, 5], [174, -7]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .7, t); o.frequency.linearRampToValueAtTime(f, t + .15); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + duration + .02); }
  const n = Math.round(duration * perSecond), jolts: Cue['jolts'] = [];
  for (let i = 0; i < n; i++) {
    const ti = t + .10 + ((duration - .22) * i) / n; jolts.push({ t: ti, progress: (i + 1) / n });
    note(ctx, out, ti, { f: v(410, .05), f2: 230, shape: 'square', fall: .022, level: .10 });      // gears
    whoosh(ctx, out, ti + .006, { f: v(3100, .15), q: .7, attack: .012, fall: .045, level: .13 }); // paper moving forward
  }
  return jolts;
}
export function cut(ctx: BaseAudioContext, out: AudioNode, t: number) { whoosh(ctx, out, t, { f: 4200, q: .9, fall: .05, level: .55 }); note(ctx, out, t + .03, { f: 240, f2: 110, fall: .06, level: .4 }); }
export function thud(ctx: BaseAudioContext, out: AudioNode, t: number, strength = 1) {                                    // the strip drops into the wooden tray
  note(ctx, out, t, { f: v(205), f2: 118, fall: .11, level: .55 * strength }); note(ctx, out, t, { f: v(530), f2: 380, shape: 'triangle', fall: .04, level: .22 * strength });
  whoosh(ctx, out, t, { f: 1500, q: .6, fall: .05, level: .28 * strength }); whoosh(ctx, out, t + v(.085, .2), { f: 2600, q: .8, fall: .07, level: .12 * strength });
}
export function paper(ctx: BaseAudioContext, out: AudioNode, t: number) { for (let i = 0; i < 5; i++) whoosh(ctx, out, t + i * v(.035, .3), { f: v(3600, .3), q: .6, attack: .01, fall: .05, level: .13 }); }
export function scissors(ctx: BaseAudioContext, out: AudioNode, t: number) { whoosh(ctx, out, t, { f: 5200, q: 2.5, attack: .03, fall: .06, level: .25 }); whoosh(ctx, out, t + .10, { f: 7000, q: 3, fall: .02, level: .35 }); }

// Whole scene: two strips. Returns the cues the animation needs.
export function printing(ctx: BaseAudioContext, out: AudioNode, t: number, { strips = 2, duration = 2.8, fall = .34 } = {}) {
  const cues: Cue[] = []; let d = t;
  for (let i = 0; i < strips; i++) {
    tick(ctx, out, d); const jolts = engine(ctx, out, d + .12, duration), motorEnd = d + .12 + duration; cut(ctx, out, motorEnd + .04);
    const impact = motorEnd + .10 + fall; thud(ctx, out, impact, 1); thud(ctx, out, impact + .13, .28);       // small bounce
    cues.push({ start: d, jolts, release: motorEnd + .10, impact }); d = impact + .45;
  }
  return { cues, end: d };
}
