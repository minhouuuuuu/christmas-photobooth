// Bruitages provisoires, synthétisés en WebAudio. Aucun fichier à charger, aucun droit à demander.
// Chaque fonction programme un son à l'instant t (AudioContext.currentTime) vers la sortie `out`.

export type Repere = { debut: number; acoups: { t: number; avance: number }[]; lacher: number; impact: number };

function bruit(ctx: BaseAudioContext, duree: number) {
  const b = ctx.createBuffer(1, Math.ceil(duree * ctx.sampleRate), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
function enveloppe(ctx: BaseAudioContext, out: AudioNode, t: number, attaque: number, chute: number, niveau: number) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(niveau, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + attaque + chute);
  g.connect(out); return g;
}
function filtre(ctx: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.8) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
function souffle(ctx: BaseAudioContext, out: AudioNode, t: number, { f, q = 0.8, type = 'bandpass', attaque = 0.002, chute = 0.05, niveau = 0.4 }: { f: number; q?: number; type?: BiquadFilterType; attaque?: number; chute?: number; niveau?: number }) {
  const s = bruit(ctx, attaque + chute + 0.02); s.connect(filtre(ctx, type, f, q)).connect(enveloppe(ctx, out, t, attaque, chute, niveau)); s.start(t);
}
function note(ctx: BaseAudioContext, out: AudioNode, t: number, { f, f2 = f, forme = 'sine', attaque = 0.002, chute = 0.08, niveau = 0.4 }: { f: number; f2?: number; forme?: OscillatorType; attaque?: number; chute?: number; niveau?: number }) {
  const o = ctx.createOscillator(); o.type = forme; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + attaque + chute);
  o.connect(enveloppe(ctx, out, t, attaque, chute, niveau)); o.start(t); o.stop(t + attaque + chute + 0.03);
}
const v = (x: number, k = 0.08) => x * (1 + (Math.random() - 0.5) * 2 * k);           // jamais deux fois pareil

export function top(ctx: BaseAudioContext, out: AudioNode, t: number, fort = false) {                                // métronome en bois
  note(ctx, out, t, { f: v(fort ? 1250 : 940, .02), f2: fort ? 900 : 680, forme: 'triangle', chute: .055, niveau: .5 });
  souffle(ctx, out, t, { f: 2300, q: 2, chute: .018, niveau: .25 });
}
export function obturateur(ctx: BaseAudioContext, out: AudioNode, t: number) {                                       // miroir, rideau, retour
  souffle(ctx, out, t, { f: v(3400), q: 1.1, chute: .022, niveau: .7 }); note(ctx, out, t, { f: v(190), f2: 90, chute: .045, niveau: .45 });
  souffle(ctx, out, t + v(.062), { f: v(2300), q: 1.4, chute: .030, niveau: .55 }); note(ctx, out, t + .066, { f: 150, f2: 80, chute: .05, niveau: .3 });
}
export function tissu(ctx: BaseAudioContext, out: AudioNode, t: number, duree = .9) {                                 // le rideau
  const s = bruit(ctx, duree), f = filtre(ctx, 'bandpass', 700, .6); f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1900, t + duree * .5); f.frequency.linearRampToValueAtTime(700, t + duree);
  s.connect(f).connect(enveloppe(ctx, out, t, duree * .35, duree * .65, .22)); s.start(t);
  for (let i = 0; i < 9; i++) souffle(ctx, out, t + (duree * i) / 10 + Math.random() * .03, { f: 5200, q: 6, chute: .02, niveau: .10 });   // anneaux
}

// Moteur d'impression. Rend la liste des à-coups { t, avance (0 à 1) } : l'animation de la bande
// doit suivre CES valeurs, c'est ce qui donne l'impression que la machine imprime vraiment.
export function moteur(ctx: BaseAudioContext, out: AudioNode, t: number, duree = 2.8, parSeconde = 11) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .12); g.gain.setValueAtTime(.16, t + duree - .12); g.gain.exponentialRampToValueAtTime(0.0001, t + duree); g.connect(out);
  const lp = filtre(ctx, 'lowpass', 620, .7); lp.connect(g);
  for (const [f, d] of [[58, 0], [116, 5], [174, -7]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .7, t); o.frequency.linearRampToValueAtTime(f, t + .15); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + duree + .02); }
  const n = Math.round(duree * parSeconde), acoups: Repere['acoups'] = [];
  for (let i = 0; i < n; i++) {
    const ti = t + .10 + ((duree - .22) * i) / n; acoups.push({ t: ti, avance: (i + 1) / n });
    note(ctx, out, ti, { f: v(410, .05), f2: 230, forme: 'square', chute: .022, niveau: .10 });      // engrenage
    souffle(ctx, out, ti + .006, { f: v(3100, .15), q: .7, attaque: .012, chute: .045, niveau: .13 }); // papier qui avance
  }
  return acoups;
}
export function coupe(ctx: BaseAudioContext, out: AudioNode, t: number) { souffle(ctx, out, t, { f: 4200, q: .9, chute: .05, niveau: .55 }); note(ctx, out, t + .03, { f: 240, f2: 110, chute: .06, niveau: .4 }); }
export function toc(ctx: BaseAudioContext, out: AudioNode, t: number, force = 1) {                                    // la bande tombe dans le bac en bois
  note(ctx, out, t, { f: v(205), f2: 118, chute: .11, niveau: .55 * force }); note(ctx, out, t, { f: v(530), f2: 380, forme: 'triangle', chute: .04, niveau: .22 * force });
  souffle(ctx, out, t, { f: 1500, q: .6, chute: .05, niveau: .28 * force }); souffle(ctx, out, t + v(.085, .2), { f: 2600, q: .8, chute: .07, niveau: .12 * force });
}
export function papier(ctx: BaseAudioContext, out: AudioNode, t: number) { for (let i = 0; i < 5; i++) souffle(ctx, out, t + i * v(.035, .3), { f: v(3600, .3), q: .6, attaque: .01, chute: .05, niveau: .13 }); }
export function ciseaux(ctx: BaseAudioContext, out: AudioNode, t: number) { souffle(ctx, out, t, { f: 5200, q: 2.5, attaque: .03, chute: .06, niveau: .25 }); souffle(ctx, out, t + .10, { f: 7000, q: 3, chute: .02, niveau: .35 }); }

// Scène complète : deux bandes. Rend les repères dont l'animation a besoin.
export function impression(ctx: BaseAudioContext, out: AudioNode, t: number, { bandes = 2, duree = 2.8, chute = .34 } = {}) {
  const reperes: Repere[] = []; let d = t;
  for (let i = 0; i < bandes; i++) {
    top(ctx, out, d); const acoups = moteur(ctx, out, d + .12, duree), finMoteur = d + .12 + duree; coupe(ctx, out, finMoteur + .04);
    const impact = finMoteur + .10 + chute; toc(ctx, out, impact, 1); toc(ctx, out, impact + .13, .28);       // petit rebond
    reperes.push({ debut: d, acoups, lacher: finMoteur + .10, impact }); d = impact + .45;
  }
  return { reperes, fin: d };
}
