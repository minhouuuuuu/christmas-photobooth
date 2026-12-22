'use client';
import { Columns4, Grid2x2, RectangleVertical, Rows4 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { Bouton } from '@/components/Bouton';
import { FondsPerso } from '@/components/FondsPerso';
import { Tuile } from '@/components/Tuile';
import { ajouter, changerItem, modifier, useDeco } from '@/lib/deco';
import { FILM_IDS, FILMS, reglage, type ReglageFilm } from '@/lib/film/presets';
import { CENTRE } from '@/lib/cadrage';
import { sensDe, sensPossibles, tourner } from '@/lib/scene/formats';
import { mini, ORDRE, TABLEAUX } from '@/lib/paintings';
import { TEXTES } from '@/lib/police';
import { CADRE_IDS, CADRES, ORNEMENTS } from '@/lib/scene/cadres';
import { mettreEnPage, nouvelId } from '@/lib/scene/creer';
import { toile } from '@/lib/scene/disposition';
import { FONDS_MATIERE, MATIERES } from '@/lib/scene/matieres';
import { MOTIF_IDS, MOTIFS } from '@/lib/scene/motifs';
import { POLICES_TEXTE, type Fond, type PoliceTexte, type Scene } from '@/lib/scene/schema';
import { estSilhouette, GROUPES, SILHOUETTE_IDS, SILHOUETTES } from '@/lib/scene/silhouettes';
import { clarte, couleurAuto, ratioSticker } from '@/lib/scene/stickers';
import { LANGUES, type Langue } from '@/lib/preferences';
import { useFonds } from '@/lib/fonds';
import { useStudio } from '@/lib/studio';
import { VignetteCadre, VignetteFilm, VignetteMatiere, VignetteMotif, VignetteOrnement, VignetteSilhouette } from './Vignettes';

function Choix({ nom, actif, onClick, children }: { nom: string; actif?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={actif} onClick={onClick} className="choix-visuel"><span className="cadre-visuel">{children}</span><span className="nom-visuel">{nom}</span></button>;
}
export const COULEURS = ['#F6F2E6', '#26281D', '#3A5C9B', '#9A2F22', '#E9AFB4', '#2F4634', '#D8B25A', '#C4552F', '#8FA9B8'];
const FONDS_UNIS = ['#F6F2E6', '#D9DCC8', '#E9DCC3', '#E5C9B4', '#E9AFB4', '#C4552F', '#9A2F22', '#D8B25A', '#B9C7CC', '#3A5C9B', '#1E2B4A', '#3F4A34', '#26281D'];

function Pastilles({ nom, valeur, surChoix, children }: { nom: string; valeur: string; surChoix: (c: string) => void; children?: React.ReactNode }) {
  return <div className="rangee" role="group" aria-label={nom}>{COULEURS.map((c) => <button key={c} type="button" aria-pressed={valeur.toLowerCase() === c.toLowerCase()} aria-label={`${nom} ${c}`} onClick={() => surChoix(c)} className="pastille" style={{ background: c }} />)}{children}</div>;
}
// ---------- téléphone : des rayons, un seul ouvert, une seule rangée de dessins ----------
type Fonds = 'patterns' | 'textures' | 'paintings' | 'plains' | 'yourImages';
/** Le rayon ouvert reste ouvert quand on change d'onglet. `fond` vide : celui du fond en place. */
const useRayons = create<{ sticker: (typeof GROUPES)[number]; fond: Fonds | null; film: Reglage }>(() => ({ sticker: GROUPES[0], fond: null, film: 'strength' }));
/** Une rangée qui défile : ce qui est choisi se place au milieu, tout de suite à l'ouverture, en glissant ensuite. */
function useCentre(choisi: string) {
  const ref = useRef<HTMLDivElement>(null), ouvert = useRef(false);
  useLayoutEffect(() => {
    const r = ref.current, b = r?.querySelector<HTMLElement>('[aria-pressed="true"]'), doux = ouvert.current && !matchMedia('(prefers-reduced-motion: reduce)').matches; ouvert.current = true;
    if (r && b && r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: doux ? 'smooth' : 'instant' });
  }, [choisi]);
  return ref;
}
function Rayons<T extends string>({ nom, liste, ouvert, surChoix }: { nom: string; liste: { id: T; nom: string; modifie?: boolean }[]; ouvert: T; surChoix: (x: T) => void }) {
  const ref = useCentre(ouvert);
  return <div ref={ref} className="rayons" role="group" aria-label={nom}>{liste.map((x) => <button key={x.id} type="button" className="rayon" aria-pressed={x.id === ouvert} data-modifie={x.modifie || undefined} onClick={() => surChoix(x.id)}><span>{x.nom}</span></button>)}</div>;
}
/** Les dessins du rayon ouvert. La rangée elle-même reste en place : la feuille de cadrage qu'elle a ouverte survit au changement de rayon. */
function Rang({ rayon, children }: { rayon: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), ouvert = useRef(false);
  useLayoutEffect(() => {
    const r = ref.current!, b = r.querySelector<HTMLElement>('[aria-pressed="true"]'); r.scrollLeft = b ? b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2 : 0;
    if (ouvert.current) r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); ouvert.current = true;
  }, [rayon]);
  return <div ref={ref} className="rang">{children}</div>;
}

/** Une famille de tuiles, avec son titre. Sur ordinateur, toutes sont ouvertes. */
const Famille = ({ titre, children }: { titre: string; children: React.ReactNode }) => <section className="famille" aria-label={titre}><h3>{titre}</h3><div className="tuiles">{children}</div></section>;

export function PanneauCadres({ s }: { s: Scene }) {
  const photos = useStudio((x) => x.photos), t = useTranslations(), langue = LANGUES.indexOf(useLocale() as Langue), choisi = s.strips.every((b) => b.frame === s.strips[0].frame) ? s.strips[0].frame : '', ref = useCentre(choisi);
  return (
    <>
      <div ref={ref} className="defile">{CADRE_IDS.filter((id) => CADRES[id].noel).concat('trang').map((id) => <Choix key={id} nom={CADRES[id].nom[langue]} actif={choisi === id} onClick={() => modifier((x) => ({ ...x, strips: x.strips.map((b) => ({ ...b, frame: id })) }))}><VignetteCadre scene={s} id={id} photos={photos} /></Choix>)}</div>
      <div className="ligne-legende"><Legende s={s} nom={t('caption')} /><SensBande s={s} /></div>
    </>
  );
}
const Legende = ({ s, nom }: { s: Scene; nom: string }) => <input aria-label={nom} placeholder={nom} maxLength={60} value={s.strips[0].caption} onChange={(e) => { const v = e.target.value; modifier((x) => ({ ...x, strips: x.strips.map((b) => ({ ...b, caption: v })) }), 'legende'); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} enterKeyHint="done" className="champ min-w-0 flex-1" />;
const SENS = { haut: [Rows4, 'sensHaut'], large: [Columns4, 'sensLarge'], carre: [Grid2x2, 'sensCarre'] } as const;
/** En hauteur, en largeur ou en carré : les photos restent droites, seule leur disposition change. */
function SensBande({ s }: { s: Scene }) {
  const t = useTranslations();
  return <div className="sens" role="group" aria-label={t('sens')}>{sensPossibles(s.format).map((x) => { const [Icone, nom] = SENS[x]; return <button key={x} type="button" aria-label={t(nom)} title={t(nom)} aria-pressed={sensDe(s.format) === x} onClick={() => modifier((y) => mettreEnPage(y, { format: tourner(y.format, x) }))}><Icone aria-hidden size={20} strokeWidth={1.5} /></button>; })}</div>;
}
const TITRES = { hoa: 'groupHoa', tim: 'groupTim', no: 'groupNo', xinh: 'groupXinh', kep: 'groupKep', noel: 'groupNoel', viet: 'groupViet' } as const;
export function PanneauStickers({ s, large }: { s: Scene; large: boolean }) {
  const t = useTranslations(), langue = LANGUES.indexOf(useLocale() as Langue), { selection } = useDeco(), [choix, setChoix] = useState<string | null>(null);
  const i = s.items.find((x) => x.id === selection), actuel = i?.kind === 'sticker' && estSilhouette(i.ref) ? i : null, auto = couleurAuto(s.background), couleur = actuel?.couleur ?? choix ?? auto;
  const poser = (ref: string) => { const n = s.items.length; ajouter({ id: nouvelId(), kind: 'sticker', ref, ...(choix && estSilhouette(ref) ? { couleur: choix } : {}), x: 0.5 + ((n * 0.618) % 1 - 0.5) * 0.3, y: 0.5 + ((n * 0.382) % 1 - 0.5) * 0.3, scale: ref === 'day-den' ? 0.8 : Math.min(0.42, 0.2 / Math.sqrt(ratioSticker(ref))), rotation: 0, flip: false, behindStrip: false }); };
  const teindre = (c: string) => { setChoix(c); if (actuel) changerItem(actuel.id, (x) => (x.kind === 'sticker' ? { ...x, couleur: c } : x)); };
  // une couleur claire se montre sur une tuile sombre, sinon la tuile paraît vide
  const claire = clarte(couleur) > 0.6;
  const { sticker: ouvert } = useRayons(), pastilles = <Pastilles nom={t('stickerColour')} valeur={couleur} surChoix={teindre} />;
  const tuiles = (g: (typeof GROUPES)[number]) => <>
    {SILHOUETTE_IDS.filter((id) => SILHOUETTES[id].groupe === g).map((id) => <Tuile key={id} nom={SILHOUETTES[id].nom[langue]} sombre={claire} onClick={() => poser(id)}><VignetteSilhouette id={id} couleur={couleur} /></Tuile>)}
    {g === 'noel' && Object.entries(ORNEMENTS).map(([id, o]) => <Tuile key={id} nom={o.nom[langue]} sombre={claire} onClick={() => poser(id)}><VignetteOrnement id={id} /></Tuile>)}
  </>;
  if (!large) return <><Rayons nom={t('tabSticker')} liste={GROUPES.map((id) => ({ id, nom: t(TITRES[id]) }))} ouvert={ouvert} surChoix={(sticker) => useRayons.setState({ sticker })} /><Rang rayon={ouvert}>{tuiles(ouvert)}</Rang>{pastilles}</>;
  return <>{pastilles}<div className="familles">{GROUPES.map((g) => <Famille key={g} titre={t(TITRES[g])}>{tuiles(g)}</Famille>)}</div></>;
}
type Reglage = Exclude<keyof ReglageFilm, 'id'>;
const REGLAGES: [Reglage, number, number][] = [['strength', 0, 1], ['grain', 0, 2], ['exposure', -1, 1], ['leak', 0, 2], ['dust', 0, 2]];
/** Un curseur. La partie colorée part de zéro, qui n'est pas toujours à gauche. */
function Curseur({ s, cle, min, max, nom }: { s: Scene; cle: Reglage; min: number; max: number; nom: string }) {
  const v = s.film[cle], p = (x: number) => (x - min) / (max - min), zero = p(Math.max(0, min));
  return <input type="range" aria-label={nom} min={min} max={max} step={0.05} value={v} className="curseur" style={{ '--a': Math.min(zero, p(v)), '--b': Math.max(zero, p(v)) } as React.CSSProperties} onChange={(e) => { const x = Number(e.target.value); modifier((y) => ({ ...y, film: { ...y.film, [cle]: x } }), `film-${cle}`); }} />;
}
/** Les films sur une ligne, les réglages juste en dessous. Sur téléphone, un seul curseur à la fois : celui du réglage choisi. */
export function PanneauFilm({ s, large }: { s: Scene; large: boolean }) {
  const t = useTranslations(), langue = LANGUES.indexOf(useLocale() as Langue), photos = useStudio((x) => x.photos), photo = photos[0], { film: ouvert } = useRayons(), neuf = reglage(s.film.id), ref = useCentre(s.film.id);
  const films = photo && FILM_IDS.map((id) => <Choix key={id} nom={FILMS[id].nom[langue]} actif={s.film.id === id} onClick={() => modifier((x) => ({ ...x, film: { ...x.film, id } }))}><VignetteFilm photo={photo} id={id} /></Choix>);
  if (large) return <><div className="defile">{films}</div><div className="reglettes">{REGLAGES.map(([cle, min, max]) => <div key={cle} className="reglette"><span aria-hidden>{t(cle)}</span><Curseur s={s} cle={cle} min={min} max={max} nom={t(cle)} /></div>)}</div></>;
  const [cle, min, max] = REGLAGES.find(([x]) => x === ouvert)!;
  return (
    <>
      <div ref={ref} className="defile">{films}</div>
      <Rayons nom={t('adjust')} liste={REGLAGES.map(([id]) => ({ id, nom: t(id), modifie: s.film[id] !== neuf[id] }))} ouvert={ouvert} surChoix={(film) => useRayons.setState({ film })} />
      <div className="reglette"><Curseur key={cle} s={s} cle={cle} min={min} max={max} nom={t(cle)} /><output aria-hidden>{Math.round(s.film[cle] * 100)}</output></div>
    </>
  );
}
/** Une disposition, dessinée. */
const DISPOSITIONS: Record<Scene['layout'], [x: number, angle: number][]> = { sideBySide: [[6.4, 0], [13.6, 0]], crossed: [[9.2, 17], [10.8, -17]], fan: [[6, -13], [14, 13]], tilted: [[10, -10]], straight: [[10, 0]] };
const Disposition = ({ id }: { id: Scene['layout'] }) => <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="var(--fond, none)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">{DISPOSITIONS[id].map(([x, a], i) => <rect key={i} x={x - 2.6} y="3" width="5.2" height="14" rx=".8" transform={`rotate(${a} ${x} 10)`} />)}</svg>;
export function PanneauFond({ s, large }: { s: Scene; large: boolean }) {
  const t = useTranslations(), langue = LANGUES.indexOf(useLocale() as Langue), [W, H] = toile({ ...s, canvas: s.canvas === 'alone' ? '4:5' : s.canvas }), image = s.background.kind === 'image' && s.canvas !== 'alone' ? s.background : null;
  const formes: [Scene['canvas'], string][] = [['4:5', t('sizePost')], ['9:16', t('sizeStory')], ['1:1', t('sizeSquare')], ['alone', t('stripOnly')]];
  const plans: [Scene['layout'], string][] = s.strips.length === 2 ? [['sideBySide', t('sideBySide')], ['crossed', t('crossed')], ['fan', t('fan')]] : [['tilted', t('tilted')], ['straight', t('straight')]];
  const seul = s.canvas === 'alone', poser = (background: Fond) => modifier((x) => ({ ...x, background, canvas: x.canvas === 'alone' ? '4:5' : x.canvas }));
  const tuile = (f: Fond, nom: string, dessin: React.ReactNode) => <Tuile key={f.kind + f.id} nom={nom} actif={!seul && s.background.kind === f.kind && s.background.id === f.id} onClick={() => poser(f)}>{dessin}</Tuile>;
  const enPlace = ({ pattern: 'patterns', texture: 'textures', painting: 'paintings', color: 'plains', image: 'yourImages' } as const)[s.background.kind], miens = useFonds((x) => x.liste).length > 0;
  const { fond } = useRayons(), ouvert = (fond === 'yourImages' && !miens ? null : fond) ?? enPlace, ouvrir = (x: Fonds) => useRayons.setState({ fond: x });
  const perso = (montrer: boolean) => (
    <FondsPerso actif={image?.id ?? null} placement={image?.cadrage ?? CENTRE} ratio={W / H} montrer={montrer} surChoix={(id, cadrage) => { poser({ kind: 'image', id, cadrage }); ouvrir('yourImages'); }} surRetirer={() => poser({ kind: 'texture', id: 'velours' })}
      surChange={(cadrage) => modifier((x) => (x.background.kind === 'image' ? { ...x, background: { ...x.background, cadrage } } : x), 'cadrage')} />
  );
  const familles: Record<Exclude<Fonds, 'yourImages'>, () => React.ReactNode> = {
    patterns: () => MOTIF_IDS.map((id) => tuile({ kind: 'pattern', id }, MOTIFS[id].nom[langue], <VignetteMotif id={id} />)),
    textures: () => FONDS_MATIERE.map((id) => tuile({ kind: 'texture', id }, MATIERES[id].nom[langue], <VignetteMatiere id={id} />)),
    // eslint-disable-next-line @next/next/no-img-element -- vignette déjà optimisée par scripts/tableaux.mjs
    paintings: () => ORDRE.map((id) => tuile({ kind: 'painting', id }, `${TABLEAUX[id].artiste}, ${TABLEAUX[id].titre}`, <img src={mini(id)} alt="" loading="lazy" decoding="async" />)),
    plains: () => FONDS_UNIS.map((id, n) => tuile({ kind: 'color', id }, t('plain', { n: n + 1 }), <span style={{ background: id }} />)),
  };
  const FAMILLES = Object.keys(familles) as (keyof typeof familles)[], changerForme = (canvas: Scene['canvas']) => modifier((x) => mettreEnPage(x, { canvas })), changerPlan = (layout: Scene['layout']) => modifier((x) => mettreEnPage(x, { layout }));
  if (!large) return (
    <>
      <Rayons nom={t('tabBack')} liste={[...FAMILLES, ...(miens ? ['yourImages' as const] : [])].map((id) => ({ id, nom: t(id) }))} ouvert={ouvert} surChoix={ouvrir} />
      <Rang rayon={ouvert}>{perso(ouvert === 'yourImages')}{ouvert !== 'yourImages' && familles[ouvert]()}</Rang>
      <div className="ligne-formes">
        <div className="sens" role="group" aria-label={t('size')}>{formes.map(([c, nom]) => <button key={c} type="button" aria-label={nom} title={nom} aria-pressed={s.canvas === c} onClick={() => changerForme(c)}>{c === 'alone' ? <RectangleVertical aria-hidden size={20} strokeWidth={1.5} /> : <span aria-hidden>{c}</span>}</button>)}</div>
        {!seul && <div className="sens" role="group" aria-label={t('layout')}>{plans.map(([l, nom]) => <button key={l} type="button" aria-label={nom} title={nom} aria-pressed={s.layout === l} onClick={() => changerPlan(l)}><Disposition id={l} /></button>)}</div>}
      </div>
    </>
  );
  return (
    <>
      <div className="rangee">
        <div className="puces" role="group" aria-label={t('size')}>{formes.map(([c, nom]) => <button key={c} type="button" className="puce" aria-pressed={s.canvas === c} onClick={() => changerForme(c)}>{nom}</button>)}</div>
        {!seul && <div className="puces puces-suite" role="group" aria-label={t('layout')}>{plans.map(([l, nom]) => <button key={l} type="button" className="puce" aria-pressed={s.layout === l} onClick={() => changerPlan(l)}>{nom}</button>)}</div>}
      </div>
      <div className="familles"><Famille titre={t('yourImages')}>{perso(true)}</Famille>{FAMILLES.map((id) => <Famille key={id} titre={t(id)}>{familles[id]()}</Famille>)}</div>
    </>
  );
}
export function PanneauTexte({ s }: { s: Scene }) {
  const t = useTranslations(), { selection } = useDeco(), actuel = s.items.find((i) => i.id === selection && i.kind === 'text');
  const [brouillon, setBrouillon] = useState(''), [police, setPolice] = useState<PoliceTexte>('dancing'), [couleur, setCouleur] = useState(COULEURS[0]), [contour, setContour] = useState(false);
  const texte = actuel?.kind === 'text' ? actuel : null, regler = (p: Partial<{ police: PoliceTexte; couleur: string; contour: boolean; texte: string }>, cle?: string) => { if (texte) changerItem(texte.id, (i) => (i.kind === 'text' ? { ...i, ...p } : i), cle); if (p.police) setPolice(p.police); if (p.couleur) setCouleur(p.couleur); if (p.contour !== undefined) setContour(p.contour); };
  const P = texte?.police ?? police, C = texte?.couleur ?? couleur, B = texte?.contour ?? contour;
  const poser = () => { const x = brouillon.trim(); if (!x) return; ajouter({ id: nouvelId(), kind: 'text', texte: x, police, couleur, contour, x: 0.5, y: 0.5, scale: Math.min(0.8, 0.16 + x.length * 0.028), rotation: -0.05, flip: false, behindStrip: false }); setBrouillon(''); };
  return (
    <div className="panneau-texte">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); if (texte) useDeco.setState({ selection: null }); else poser(); }}>
        <input aria-label={t('yourText')} placeholder={t('yourText')} maxLength={140} value={texte ? texte.texte : brouillon} onChange={(e) => (texte ? regler({ texte: e.target.value }, `texte-${texte.id}`) : setBrouillon(e.target.value))} className="champ min-w-0 flex-1" />
        <Bouton variante="secondaire" type="submit" className="!px-4">{t(texte ? 'done' : 'addText')}</Bouton>
      </form>
      <div className="rangee" role="group" aria-label={t('tabText')}>{POLICES_TEXTE.map((p) => <button key={p} type="button" aria-pressed={P === p} title={TEXTES[p].nom} onClick={() => regler({ police: p })} className="ecriture" style={{ fontFamily: `var(${TEXTES[p].variable})`, fontStyle: TEXTES[p].style }}>{(texte?.texte || brouillon).slice(0, 12) || t('fontSample')}</button>)}</div>
      <Pastilles nom={t('colour')} valeur={C} surChoix={(c) => regler({ couleur: c })}><label className="flex shrink-0 items-center gap-2 pl-2"><input type="checkbox" checked={B} onChange={(e) => regler({ contour: e.target.checked })} className="size-5 accent-seine" />{t('outline')}</label></Pastilles>
    </div>
  );
}
