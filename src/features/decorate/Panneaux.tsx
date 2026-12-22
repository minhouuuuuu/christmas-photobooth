'use client';
import { Columns4, Grid2x2, Rows4 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { FondsPerso } from '@/components/FondsPerso';
import { Tuile } from '@/components/Tuile';
import { ajouter, changerItem, modifier, useDeco } from '@/lib/deco';
import { FILM_IDS, FILMS } from '@/lib/film/presets';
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
/** Une famille de tuiles. Son titre disparaît sur téléphone, où tout défile sur deux rangs. */
const Famille = ({ titre, children }: { titre: string; children: React.ReactNode }) => <section className="famille" aria-label={titre}><h3>{titre}</h3><div className="tuiles">{children}</div></section>;

export function PanneauCadres({ s }: { s: Scene }) {
  const photos = useStudio((x) => x.photos);
  const t = useTranslations();
  return <><div className="defile">{CADRE_IDS.filter((id) => CADRES[id].noel).concat('trang').map((id) => <Choix key={id} nom={CADRES[id].nom} actif={s.strips.every((b) => b.frame === id)} onClick={() => modifier((x) => ({ ...x, strips: x.strips.map((b) => ({ ...b, frame: id })) }))}><VignetteCadre scene={s} id={id} photos={photos} /></Choix>)}</div><div className="ligne-legende"><Legende s={s} nom={t('caption')} /><SensBande s={s} /></div></>;
}
const Legende = ({ s, nom }: { s: Scene; nom: string }) => <input aria-label={nom} placeholder={nom} maxLength={60} value={s.strips[0].caption} onChange={(e) => { const v = e.target.value; modifier((x) => ({ ...x, strips: x.strips.map((b) => ({ ...b, caption: v })) }), 'legende'); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} enterKeyHint="done" className="champ min-w-0 flex-1" />;
const SENS = { haut: [Rows4, 'sensHaut'], large: [Columns4, 'sensLarge'], carre: [Grid2x2, 'sensCarre'] } as const;
/** En hauteur, en largeur ou en carré : les photos restent droites, seule leur disposition change. */
function SensBande({ s }: { s: Scene }) {
  const t = useTranslations();
  return <div className="sens" role="group" aria-label={t('sens')}>{sensPossibles(s.format).map((x) => { const [Icone, nom] = SENS[x]; return <button key={x} type="button" aria-label={t(nom)} title={t(nom)} aria-pressed={sensDe(s.format) === x} onClick={() => modifier((y) => mettreEnPage(y, { format: tourner(y.format, x) }))}><Icone aria-hidden size={20} strokeWidth={1.5} /></button>; })}</div>;
}
const TITRES = { hoa: 'groupHoa', tim: 'groupTim', no: 'groupNo', xinh: 'groupXinh', kep: 'groupKep', noel: 'groupNoel', viet: 'groupViet' } as const;
export function PanneauStickers({ s }: { s: Scene }) {
  const t = useTranslations(), langue = LANGUES.indexOf(useLocale() as Langue), { selection } = useDeco(), [choix, setChoix] = useState<string | null>(null);
  const i = s.items.find((x) => x.id === selection), actuel = i?.kind === 'sticker' && estSilhouette(i.ref) ? i : null, auto = couleurAuto(s.background), couleur = actuel?.couleur ?? choix ?? auto;
  const poser = (ref: string) => { const n = s.items.length; ajouter({ id: nouvelId(), kind: 'sticker', ref, ...(choix && estSilhouette(ref) ? { couleur: choix } : {}), x: 0.5 + ((n * 0.618) % 1 - 0.5) * 0.3, y: 0.5 + ((n * 0.382) % 1 - 0.5) * 0.3, scale: ref === 'day-den' ? 0.8 : Math.min(0.42, 0.2 / Math.sqrt(ratioSticker(ref))), rotation: 0, flip: false, behindStrip: false }); };
  const teindre = (c: string) => { setChoix(c); if (actuel) changerItem(actuel.id, (x) => (x.kind === 'sticker' ? { ...x, couleur: c } : x)); };
  // une couleur claire se montre sur une tuile sombre, sinon la tuile paraît vide
  const claire = clarte(couleur) > 0.6;
  return (
    <>
      <Pastilles nom={t('stickerColour')} valeur={couleur} surChoix={teindre} />
      <div className="familles">
        {GROUPES.map((g) => (
          <Famille key={g} titre={t(TITRES[g])}>
            {SILHOUETTE_IDS.filter((id) => SILHOUETTES[id].groupe === g).map((id) => <Tuile key={id} nom={SILHOUETTES[id].nom[langue]} sombre={claire} onClick={() => poser(id)}><VignetteSilhouette id={id} couleur={couleur} /></Tuile>)}
            {g === 'noel' && Object.entries(ORNEMENTS).map(([id, o]) => <Tuile key={id} nom={o.nom[langue]} sombre={claire} onClick={() => poser(id)}><VignetteOrnement id={id} /></Tuile>)}
          </Famille>
        ))}
      </div>
    </>
  );
}
export function PanneauFilm({ s }: { s: Scene }) {
  const t = useTranslations(), photos = useStudio((x) => x.photos), photo = photos[0];
  const regle = (cle: 'strength' | 'grain' | 'exposure' | 'leak' | 'dust', nom: string, min: number, max: number) => <label key={cle} className="reglette"><span>{nom}</span><input type="range" min={min} max={max} step={0.05} value={s.film[cle]} onChange={(e) => { const v = Number(e.target.value); modifier((x) => ({ ...x, film: { ...x.film, [cle]: v } }), `film-${cle}`); }} /></label>;
  return (
    <>
      {photo && FILM_IDS.map((id) => <Choix key={id} nom={FILMS[id].label} actif={s.film.id === id} onClick={() => modifier((x) => ({ ...x, film: { ...x.film, id } }))}><VignetteFilm photo={photo} id={id} /></Choix>)}
      <div className="reglettes">{regle('strength', t('strength'), 0, 1)}{regle('grain', t('grain'), 0, 2)}{regle('exposure', t('exposure'), -1, 1)}{regle('leak', t('leak'), 0, 2)}{regle('dust', t('dust'), 0, 2)}</div>
    </>
  );
}
export function PanneauFond({ s }: { s: Scene }) {
  const t = useTranslations(), langue = LANGUES.indexOf(useLocale() as Langue), [W, H] = toile({ ...s, canvas: s.canvas === 'alone' ? '4:5' : s.canvas }), image = s.background.kind === 'image' && s.canvas !== 'alone' ? s.background : null;
  const formes: [Scene['canvas'], string][] = [['4:5', t('sizePost')], ['9:16', t('sizeStory')], ['1:1', t('sizeSquare')], ['alone', t('stripOnly')]];
  const plans: [Scene['layout'], string][] = s.strips.length === 2 ? [['sideBySide', t('sideBySide')], ['crossed', t('crossed')], ['fan', t('fan')]] : [['tilted', t('tilted')], ['straight', t('straight')]];
  const seul = s.canvas === 'alone', poser = (background: Fond) => modifier((x) => ({ ...x, background, canvas: x.canvas === 'alone' ? '4:5' : x.canvas }));
  const tuile = (f: Fond, nom: string, dessin: React.ReactNode) => <Tuile key={f.kind + f.id} nom={nom} actif={!seul && s.background.kind === f.kind && s.background.id === f.id} onClick={() => poser(f)}>{dessin}</Tuile>;
  return (
    <>
      <div className="rangee">
        <div className="puces" role="group" aria-label={t('size')}>{formes.map(([c, nom]) => <button key={c} type="button" className="puce" aria-pressed={s.canvas === c} onClick={() => modifier((x) => mettreEnPage(x, { canvas: c }))}>{nom}</button>)}</div>
        {!seul && <div className="puces puces-suite" role="group" aria-label={t('layout')}>{plans.map(([l, nom]) => <button key={l} type="button" className="puce" aria-pressed={s.layout === l} onClick={() => modifier((x) => mettreEnPage(x, { layout: l }))}>{nom}</button>)}</div>}
      </div>
      <div className="familles">
        <Famille titre={t('yourImages')}>
          <FondsPerso actif={image?.id ?? null} placement={image?.cadrage ?? CENTRE} ratio={W / H} surChoix={(id, cadrage) => poser({ kind: 'image', id, cadrage })} surRetirer={() => poser({ kind: 'texture', id: 'velours' })}
            surChange={(cadrage) => modifier((x) => (x.background.kind === 'image' ? { ...x, background: { ...x.background, cadrage } } : x), 'cadrage')} />
        </Famille>
        <Famille titre={t('patterns')}>{MOTIF_IDS.map((id) => tuile({ kind: 'pattern', id }, MOTIFS[id].nom[langue], <VignetteMotif id={id} />))}</Famille>
        <Famille titre={t('textures')}>{FONDS_MATIERE.map((id) => tuile({ kind: 'texture', id }, MATIERES[id].nom[langue], <VignetteMatiere id={id} />))}</Famille>
        {/* eslint-disable-next-line @next/next/no-img-element -- vignette déjà optimisée par scripts/tableaux.mjs */}
        <Famille titre={t('paintings')}>{ORDRE.map((id) => tuile({ kind: 'painting', id }, `${TABLEAUX[id].artiste}, ${TABLEAUX[id].titre}`, <img src={mini(id)} alt="" loading="lazy" />))}</Famille>
        <Famille titre={t('plains')}>{FONDS_UNIS.map((id, n) => tuile({ kind: 'color', id }, t('plain', { n: n + 1 }), <span style={{ background: id }} />))}</Famille>
      </div>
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
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (texte) useDeco.setState({ selection: null }); else poser(); }}>
        <input aria-label={t('yourText')} placeholder={t('yourText')} maxLength={140} value={texte ? texte.texte : brouillon} onChange={(e) => (texte ? regler({ texte: e.target.value }, `texte-${texte.id}`) : setBrouillon(e.target.value))} className="champ min-w-0 flex-1" />
        <Bouton variante="secondaire" type="submit" className="!px-4">{t(texte ? 'done' : 'addText')}</Bouton>
      </form>
      <div className="rangee" role="group" aria-label={t('tabText')}>{POLICES_TEXTE.map((p) => <button key={p} type="button" aria-pressed={P === p} title={TEXTES[p].nom} onClick={() => regler({ police: p })} className="ecriture" style={{ fontFamily: `var(${TEXTES[p].variable})`, fontStyle: TEXTES[p].style }}>{(texte?.texte || brouillon).slice(0, 12) || 'Thương'}</button>)}</div>
      <Pastilles nom={t('colour')} valeur={C} surChoix={(c) => regler({ couleur: c })}><label className="flex shrink-0 items-center gap-2 pl-2"><input type="checkbox" checked={B} onChange={(e) => regler({ contour: e.target.checked })} className="size-5 accent-seine" />{t('outline')}</label></Pastilles>
    </div>
  );
}
