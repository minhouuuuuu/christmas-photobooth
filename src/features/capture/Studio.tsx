'use client';
import { ImageUp, Square, SwitchCamera } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Reprendre } from '@/components/Reprendre';
import { audio, debloquerAudio } from '@/lib/audio/moteur';
import { pistePerso, pistePrincipale } from '@/lib/audio/pistes';
import { MUSIQUE } from '@/config';
import { chargerParoles, versA } from '@/lib/audio/paroles';
import { styleCadre } from '@/lib/cadrage';
import { aller } from '@/lib/etapes';
import { tirer } from '@/lib/film/film';
import { completer, useDuo } from '@/lib/distance/duo';
import { FILM_IDS, FILMS, reglage, type FilmId } from '@/lib/film/presets';
import { FORMATS, nombre, type FormatId } from '@/lib/scene/formats';
import { LANGUES, type Langue } from '@/lib/preferences';
import { completes, nouvellePhoto, remplacer, useStudio, vider } from '@/lib/studio';
import { filmer } from '@/lib/timelapse/clips';
import type { Geometrie } from '../booth/geometrie';
import { Croquis } from './Croquis';
import { MoitieEnFace } from './MoitieEnFace';
import { Modeles } from './Modeles';
import { Declencheur, type DeclencheurRef } from './Declencheur';
import { autrePose, choisirPoses, GUIDES, type Guide, type Pose } from './poses';
import { jouer, planLibre, planMusique } from './seance';

type Props = { geo: Geometrie; pret: boolean; prendre: () => HTMLCanvasElement | null; /** La même image, en petit, pour le timelapse. */ apercevoir: () => HTMLCanvasElement | null; /** Passe à la caméra suivante. Faux s'il n'y en a qu'une. */ changerCamera: () => Promise<boolean> };
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

export function Studio({ geo, pret, prendre, apercevoir, changerCamera }: Props) {
  const t = useTranslations(), langue = useLocale();
  const s = useStudio();
  const [etat, setEtat] = useState<'repos' | 'charge' | 'seance'>('repos');
  const [poses, setPoses] = useState<(Pose | null)[]>([]);
  const [cases, setCases] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const [chiffre, setChiffre] = useState(0);
  const duo = useDuo((d) => d.duo);
  const [erreurMusique, setErreurMusique] = useState(false);
  const [vers, setVers] = useState<string | null>(null);      // null : pas de paroles pour cette séance
  const [modeles, setModeles] = useState(false), [seule, setSeule] = useState(false);      // seule : cet appareil n'a qu'une caméra
  const fleur = useRef<DeclencheurRef>(null), segments = useRef<HTMLDivElement>(null), eclair = useRef<HTMLDivElement>(null);
  const apercu = useRef<HTMLCanvasElement>(null), fichier = useRef<HTMLInputElement>(null), arret = useRef<(() => void) | null>(null);
  const v = geo.cible, vitre = { left: v.x + v.e, top: v.y + v.e, width: v.w - 2 * v.e, height: v.h - 2 * v.e };
  const carre = FORMATS[s.format].photo[0] === FORMATS[s.format].photo[1];
  const prises = s.photos.filter(Boolean).length, entamee = s.cibles === null && prises > 0 && prises < nombre(s.format);
  const gardees = s.cibles === null && completes(s.photos, s.format);      // on est revenu en arrière : les photos attendent
  const reprise = s.cibles !== null, choix = s.mode === 'libre' ? 'libre' : s.piste ? 'perso' : 'musique';

  // juste après « arrêter », la même place change de rôle : un double appui ouvrait autre chose
  const arretA = useRef(-Infinity);
  function arreter() {
    arretA.current = performance.now();
    arret.current?.(); arret.current = null; setEtat('repos'); setChiffre(0); fleur.current?.fermer(0);
    if (apercu.current) apercu.current.style.opacity = '0';
    if (eclair.current) eclair.current.style.opacity = '0';
  }
  useEffect(() => () => arret.current?.(), []);
  useEffect(() => { if (!seule) return; const id = setTimeout(() => setSeule(false), 2600); return () => clearTimeout(id); }, [seule]);
  // caméra coupée en pleine séance : on s'arrête, les poses déjà prises restent
  useEffect(() => { if (!pret && arret.current) queueMicrotask(arreter); });

  async function demarrer() {
    if (etat !== 'repos' || !pret) return;
    setEtat('charge'); setErreurMusique(false); debloquerAudio();
    const { mode, format, cibles, photos, guide, delai, piste } = useStudio.getState(), n = nombre(format);
    const manquantes = photos.length === n && photos.some(Boolean) ? photos.flatMap((p, k) => (p ? [] : [k])) : [];
    const aFaire = cibles ?? (manquantes.length ? manquantes : Array.from({ length: n }, (_, k) => k));
    if (!cibles && !manquantes.length) { vider(); s.regler({ photos: Array(n).fill(null), ecarts: [] }); }
    const a = audio(), enMusique = mode === 'musique' && !cibles;
    const morceau = enMusique && a ? (piste ?? (await Promise.race([pistePrincipale(a.ctx), pause(6000).then(() => null)]))) : null;
    const paroles = morceau?.id === 'principal' ? await Promise.race([chargerParoles(), pause(1500).then(() => [])]) : []; let chante = '';
    setVers(paroles.length ? '' : null);
    for (let k = 0; a && a.ctx.state !== 'running' && k < 8; k++) await pause(50);
    const secours = { id: 'principal' as const, tampon: null, decalage: 0, carte: { bpm: 107.8, tempsParMesure: 4, premierTemps: 0, debut: 0 }, droitsConfirmes: false };
    const plan = enMusique ? planMusique(morceau ?? secours, aFaire.length) : planLibre(delai, aFaire.length);
    const vers = morceau ? paroles.filter((p) => p.t - morceau.carte.debut < plan.fin - 1.5) : [];      // un vers qui commencerait juste avant la fin n'aurait pas le temps d'être lu
    const liste = duo?.role === 'second' ? Array<null>(n).fill(null) : choisirPoses(guide, n);      // la seconde personne répond à la photo de l'autre, sans autre consigne
    setPoses(liste); setCases(aFaire); setI(0); setEtat('seance');
    const film = duo ? null : filmer(apercevoir);      // à distance, les deux moitiés n'ont pas bougé ensemble
    const duree = 1; let finApercu = -Infinity, dernierI = 0, dernierC = 0;

    arret.current = jouer({
      plan, piste: enMusique ? (morceau ?? secours) : null,
      surImage(x, temps) {
        fleur.current?.fermer(x.avance); if (temps >= 0 && x.avantPhoto > 0.12) film?.image(temps);
        const seg = segments.current?.children[x.i]?.firstElementChild as HTMLElement | undefined; if (seg) seg.style.transform = `scaleX(${x.avance})`;
        if (x.i !== dernierI) { dernierI = x.i; setI(x.i); }
        const c = x.avantPhoto > 0 && x.restant <= 3 && temps >= plan.debuts[x.i] ? x.restant : 0; if (c !== dernierC) { dernierC = c; setChiffre(c); }
        if (vers.length) { const l = versA(vers, temps + morceau!.carte.debut); if (l !== chante) { chante = l; setVers(l); } }
        if (apercu.current) apercu.current.style.opacity = temps < finApercu ? '1' : '0';
        // l'éclair de l'obturateur
        const depuis = x.i ? temps - plan.photos[x.i - 1] : Infinity, fin = temps - plan.photos[plan.photos.length - 1], apres = fin >= 0 ? fin : depuis;
        eclair.current!.style.opacity = String(Math.max(0, 1 - apres / 0.22) * 0.6);
      },
      surPhoto(k, ecart) {
        const image = prendre(); if (!image) return;
        const photo = nouvellePhoto(duo ? completer(image, aFaire[k]) : image); remplacer(aFaire[k], photo); film?.ranger(photo, useStudio.getState().photos);
        useStudio.setState((e) => ({ ecarts: [...e.ecarts, ecart] }));
        const [w, h] = FORMATS[format].photo;
        if (apercu.current) tirer(photo, reglage(useStudio.getState().film), w / 2, h / 2, apercu.current);
        finApercu = plan.photos[k] + duree;
      },
      surFin() {
        arret.current = null; const ranger = () => { setEtat('repos'); setChiffre(0); };
        if (useStudio.getState().photos.some((p) => !p)) { ranger(); return; }                // une image n'est jamais arrivée : on peut compléter
        aller('review', { avec: () => { ranger(); s.regler({ cibles: null, auto: enMusique && !duo }); } });
      },
    });
  }

  function choisirMode(m: string) {
    setErreurMusique(false);
    if (m === 'libre') s.regler({ mode: 'libre', format: s.format === 'pair4' && !duo ? 'strip4' : s.format, photos: [] });
    else { s.regler({ mode: 'musique', format: 'pair4', piste: m === 'perso' ? s.piste : null, photos: [] }); if (m === 'perso') fichier.current?.click(); }
  }
  async function recevoirMusique(f?: File) {
    if (!f) return; const a = debloquerAudio(); if (!a) return;
    try { s.regler({ piste: await pistePerso(a.ctx, f), mode: 'musique', format: 'pair4', photos: [] }); setErreurMusique(false); } catch { setErreurMusique(true); }
  }

  const nom = (p: Pose | null | undefined) => p?.nom[langue] ?? '';
  const actuelle = poses[cases[i]], suivante = i + 1 < cases.length ? poses[cases[i + 1]] : null;
  // le modèle de la pose en cours ; avant de commencer, celui de la première
  const prochaine = etat === 'seance' ? cases[i] : (s.cibles?.[0] ?? Math.max(0, s.photos.findIndex((p) => !p))), modele = duo ? null : (s.modeles[prochaine] ?? null), total = nombre(s.format), fournis = s.modeles.slice(0, total).filter(Boolean).length;

  return (
    <div data-seance={etat} data-ecart-max={s.ecarts.length ? Math.max(...s.ecarts).toFixed(1) : undefined}>
      <div data-foyer className="pointer-events-none absolute overflow-hidden" style={vitre}>
        {duo && <MoitieEnFace duo={duo} k={prochaine} film={s.film} nommee={etat !== 'seance'} />}
        {carre && <><i className="absolute inset-y-0 left-0 w-[12.5%] bg-encre/70" /><i className="absolute inset-y-0 right-0 w-[12.5%] bg-encre/70" /></>}
        {/* eslint-disable-next-line @next/next/no-img-element -- image locale de la personne */}
        {modele && <div className={`absolute inset-y-0 overflow-hidden ${carre ? 'inset-x-[12.5%]' : 'inset-x-0'} transition-opacity duration-200`} style={{ opacity: chiffre ? s.voile * 0.4 : s.voile }}><img key={modele.id} src={modele.url} alt="" data-modele className="h-full w-full object-cover" style={styleCadre(modele.placement)} /></div>}
        <canvas ref={apercu} aria-hidden className="absolute left-1/2 top-1/2 h-[64%] w-auto -translate-1/2 border-[6px] border-papier opacity-0 shadow-[0_8px_30px_rgb(38_40_29/.6)] transition-opacity duration-100" />
        {etat === 'seance' && (modele || actuelle) && (
          <div className={`absolute bottom-2 w-[24%] max-w-36 -rotate-2 ${duo?.cote === 'gauche' ? 'right-2' : 'left-2'} bg-papier p-1 shadow-[0_2px_6px_rgb(38_40_29/.4)]`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- la même image, nette, pour la suivre pendant que le voile s'efface */}
            {modele ? <span className="block overflow-hidden" style={{ aspectRatio: FORMATS[s.format].photo.join(' / ') }}><img src={modele.url} alt="" className="h-full w-full object-cover" style={styleCadre(modele.placement)} /></span> : <Croquis pose={actuelle!} className="block w-full" />}
          </div>
        )}
        {chiffre > 0 && !geo.mob && <span key={chiffre} className="chiffre">{chiffre}</span>}
      </div>

      {/* téléphone : le chiffre se pose sur le bois, près de l'objectif, pour ne couvrir aucun visage */}
      {chiffre > 0 && geo.mob && <span key={chiffre} className="chiffre chiffre-haut" style={{ top: v.y / 2 + 2, width: Math.min(92, v.y - 18), fontSize: Math.min(92, v.y - 18) * 0.6 }}>{chiffre}</span>}

      <div className="entree-douce sur-sombre absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-[max(14px,env(safe-area-inset-bottom))]" style={{ top: v.y + v.h + 10 }}>
        {etat === 'seance' ? (
          <>
            <button type="button" title={t('otherPose')} onClick={() => setPoses((l) => l.map((p, k) => (k === cases[i] ? autrePose(s.guide, l) : p)))} className="titre-pose" disabled={!actuelle || !!modele}>{modele ? t('photoN', { n: prochaine + 1 }) : nom(actuelle) || t('look')}</button>
            <div ref={segments} aria-hidden className="mt-2 flex w-full max-w-md gap-1">
              {cases.map((k, n) => <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-papier/35"><i className="block h-full origin-left bg-papier" style={{ transform: `scaleX(${n < i ? 1 : 0})` }} /></span>)}
            </div>
            {vers === null ? <p className="mt-1.5 h-6 text-center text-nuage">{suivante && !s.modeles[cases[i + 1]] ? t('next', { pose: nom(suivante) }) : ''}</p> : <p key={vers} data-paroles className="paroles">{vers}</p>}
          </>
        ) : reprise ? <p className="titre-pose">{t('retakeOne')}</p> : entamee ? (
          <>
            <p className="titre-pose">{t('sessionLeft', { n: nombre(s.format) - prises })}</p>
            <Reprendre variante="discret" className="sur-sombre" />
          </>
        ) : gardees ? (
          <>
            <p className="titre-pose">{t('photosKept')}</p>
            <div className="mt-2 flex items-center gap-2"><Bouton variante="papier" onClick={() => aller('review')}>{t('seePhotos')}</Bouton><Reprendre variante="discret" className="sur-sombre" /></div>
          </>
        ) : (
          <div className="options">
            {MUSIQUE && <Choix label={t('mode')} valeur={choix} changer={choisirMode} options={[['musique', t('withMusic')], ['perso', t('myMusic')], ['libre', t('ownPace')]]} />}
            {s.mode === 'libre' && !duo && <Choix label={t('format')} valeur={s.format} changer={(f) => s.regler({ format: f as FormatId, photos: [] })} options={[...(MUSIQUE ? [] : [['pair4', t('format8')] as [string, string]]), ['strip4', t('format4')], ['strip3', t('format3')], ['sheet6', t('format6')]]} />}
            {s.mode === 'libre' && <Choix label={t('timer')} valeur={String(s.delai)} changer={(d) => s.regler({ delai: Number(d) as 3 | 5 | 10 })} options={[3, 5, 10].map((n) => [String(n), t('seconds', { n })])} />}
            {duo?.role !== 'second' && <Choix label={t('who')} valeur={s.guide} changer={(g) => s.regler({ guide: g as Guide })} options={GUIDES.map((g) => [g, t(g)])} />}
            <Choix label={t('film')} valeur={s.film} changer={(f) => s.regler({ film: f as FilmId })} options={FILM_IDS.map((f) => [f, FILMS[f].nom[LANGUES.indexOf(langue as Langue)]])} />
          </div>
        )}
        {entamee && etat === 'repos' && <p aria-hidden className="mt-auto pb-2 font-semibold">{t('shootRest')}</p>}
        <div className={`flex items-center gap-8 ${entamee && etat === 'repos' ? '' : 'mt-auto'}`}>
          <button type="button" className="rond" aria-label={t('flipCamera')} disabled={etat !== 'repos'} onClick={() => void changerCamera().then((ok) => setSeule(!ok))}><SwitchCamera aria-hidden size={22} strokeWidth={1.5} /><span aria-hidden>{t('flipShort')}</span></button>
          <Declencheur ref={fleur} label={t(entamee ? 'shootRest' : 'shoot')} onClick={demarrer} disabled={!pret || etat !== 'repos'} />
          {etat === 'seance'
            ? <button type="button" className="rond" aria-label={t('stop')} onClick={arreter}><Square aria-hidden size={20} strokeWidth={1.5} /><span aria-hidden>{t('stop')}</span></button>
            : duo ? <span aria-hidden className="size-12" /> : <button type="button" className="rond" disabled={etat !== 'repos'} onClick={() => { if (performance.now() - arretA.current > 600) setModeles(true); }}><ImageUp aria-hidden size={22} strokeWidth={1.5} /><span>{t('refs')}{fournis > 0 && ` ${fournis}/${total}`}</span></button>}
        </div>
      </div>
      <p role="status" className="sr-only">{etat === 'seance' ? `${nom(actuelle)} ${chiffre || ''}` : ''}</p>
      {seule && <p role="status" className="etiquette absolute left-1/2 top-16 -translate-x-1/2">{t('oneCamera')}</p>}
      {modeles && <Modeles surFermer={() => setModeles(false)} />}
      {erreurMusique && <p role="alert" className="etiquette absolute left-1/2 top-16 -translate-x-1/2">{t('badMusic')}</p>}
      {MUSIQUE && <input ref={fichier} type="file" accept="audio/*" hidden onChange={(e) => { void recevoirMusique(e.target.files?.[0]); e.target.value = ''; }} />}
      <div ref={eclair} aria-hidden className="pointer-events-none fixed inset-0 z-50 bg-[#fff6e6] opacity-0" />
    </div>
  );
}

function Choix({ label, valeur, changer, options }: { label: string; valeur: string; changer: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="choix-nomme"><span>{label}</span><select value={valeur} onChange={(e) => changer(e.target.value)} onPointerDown={(e) => { e.currentTarget.dataset.souris = ""; }} onKeyDown={(e) => { delete e.currentTarget.dataset.souris; }} onBlur={(e) => { delete e.currentTarget.dataset.souris; }} className="choix">
      {options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select></label>
  );
}
