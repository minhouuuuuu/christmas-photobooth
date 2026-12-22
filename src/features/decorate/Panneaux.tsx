'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { ajouter, changerItem, modifier, useDeco } from '@/lib/deco';
import { FILM_IDS, FILMS } from '@/lib/film/presets';
import { TABLEAUX } from '@/lib/paintings';
import { TEXTES } from '@/lib/police';
import { CADRE_IDS, CADRES, ORNEMENTS } from '@/lib/scene/cadres';
import { nouvelId } from '@/lib/scene/creer';
import { FONDS_TABLEAU, POLICES_TEXTE, type Fond, type PoliceTexte, type Scene } from '@/lib/scene/schema';
import { DECOUPES, ratioSticker } from '@/lib/scene/stickers';
import { useStudio } from '@/lib/studio';
import { VignetteCadre, VignetteFilm, VignetteScene, VignetteSticker } from './Vignettes';

function Choix({ nom, actif, onClick, children }: { nom: string; actif?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={actif} onClick={onClick} className="choix-visuel"><span className="cadre-visuel">{children}</span><span className="nom-visuel">{nom}</span></button>;
}
const NOMS_VI: Record<string, string> = { 'voile-bleue': 'Cánh buồm xanh', dame: 'Quý cô đội mũ', canotier: 'Chàng chèo thuyền', 'voilier-gris': 'Thuyền buồm xám', manoir: 'Lâu đài', promeneuse: 'Người dạo chơi', couple: 'Đôi tình nhân', maison: 'Nhà cửa sổ xanh', arbre: 'Cây lớn', 'dahlia-rouge': 'Thược dược đỏ', 'dahlia-grenat': 'Thược dược thẫm', 'dahlia-orange': 'Thược dược cam', 'dahlia-jaune': 'Thược dược vàng', 'dahlia-citron': 'Thược dược chanh', bouquet: 'Bó thược dược' };
// Prises dans les quatre tableaux
export const COULEURS = ['#26281D', '#F3F5EC', '#9A2F22', '#C4552F', '#326384', '#3F4A34', '#D8B25A', '#8FA9B8'];
const FONDS_UNIS = ['#D9DCC8', '#9A2F22', '#3F4A34', '#326384', '#B9C7CC', '#E5C9B4'];

export function PanneauCadres({ s }: { s: Scene }) {
  const photos = useStudio((x) => x.photos);
  const t = useTranslations();
  return <><div className="defile">{CADRE_IDS.filter((id) => CADRES[id].noel).concat('trang').map((id) => <Choix key={id} nom={CADRES[id].nom} actif={s.strips.every((b) => b.frame === id)} onClick={() => modifier((x) => ({ ...x, strips: x.strips.map((b) => ({ ...b, frame: id })) }))}><VignetteCadre scene={s} id={id} photos={photos} /></Choix>)}</div><Legende s={s} nom={t('caption')} /></>;
}
const Legende = ({ s, nom }: { s: Scene; nom: string }) => <input aria-label={nom} placeholder={nom} maxLength={60} value={s.strips[0].caption} onChange={(e) => { const v = e.target.value; modifier((x) => ({ ...x, strips: x.strips.map((b) => ({ ...b, caption: v })) }), 'legende'); }} className="champ w-full" />;
export function PanneauStickers() {
  const { h } = useDeco();
  const poser = (ref: string) => { const n = h?.present.items.length ?? 0; ajouter({ id: nouvelId(), kind: 'sticker', ref, x: 0.5 + ((n * 0.618) % 1 - 0.5) * 0.3, y: 0.5 + ((n * 0.382) % 1 - 0.5) * 0.3, scale: ref === 'day-den' ? 0.8 : Math.min(0.3, 0.24 / Math.sqrt(ratioSticker(ref))), rotation: 0, flip: false, behindStrip: false }); };
  return <>{[...DECOUPES.map((d) => [d.id as string, NOMS_VI[d.id]]), ...Object.entries(ORNEMENTS).map(([id, o]) => [id, o.nom])].map(([id, nom]) => <Choix key={id} nom={nom} onClick={() => poser(id)}><VignetteSticker id={id} /></Choix>)}</>;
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
  const t = useTranslations(), photos = useStudio((x) => x.photos), nu = { ...s, items: [], signature: false }, base = `${s.format}${s.film.id}${s.strips[0].frame}`;
  const formes: [Scene['canvas'], string][] = [['4:5', '4:5'], ['9:16', '9:16'], ['1:1', '1:1'], ['alone', t('stripOnly')]];
  const plans: [Scene['layout'], string][] = s.strips.length === 2 ? [['sideBySide', t('sideBySide')], ['crossed', t('crossed')], ['fan', t('fan')]] : [['tilted', t('tilted')], ['straight', t('straight')]];
  const fonds: [Fond, string][] = [[{ kind: 'texture', id: 'velours' }, t('velvet')], ...FONDS_TABLEAU.map((id): [Fond, string] => [{ kind: 'painting', id }, TABLEAUX[id].titre.split('(')[0].trim()]), [{ kind: 'texture', id: 'laque' }, t('lacquer')], [{ kind: 'texture', id: 'papier' }, t('paper')], ...FONDS_UNIS.map((id, n): [Fond, string] => [{ kind: 'color', id }, t('plain', { n: n + 1 })])];
  const seul = s.canvas === 'alone', toileFond: Scene = { ...nu, canvas: seul ? '4:5' : s.canvas };
  return (
    <>
      {fonds.map(([f, nom]) => <Choix key={f.kind + f.id} nom={nom} actif={!seul && s.background.kind === f.kind && s.background.id === f.id} onClick={() => modifier((x) => ({ ...x, background: f, canvas: x.canvas === 'alone' ? '4:5' : x.canvas }))}><VignetteScene scene={{ ...toileFond, background: f }} photos={photos} cle={`f${f.id}${base}${s.canvas}${s.layout}`} /></Choix>)}
      {formes.map(([c, nom]) => <Choix key={c} nom={nom} actif={s.canvas === c} onClick={() => modifier((x) => ({ ...x, canvas: c }))}><VignetteScene scene={{ ...nu, canvas: c }} photos={photos} cle={`c${c}${base}${s.background.id}${s.layout}`} /></Choix>)}
      {!seul && plans.map(([l, nom]) => <Choix key={l} nom={nom} actif={s.layout === l} onClick={() => modifier((x) => ({ ...x, layout: l }))}><VignetteScene scene={{ ...nu, layout: l }} photos={photos} cle={`l${l}${base}${s.background.id}${s.canvas}`} /></Choix>)}
    </>
  );
}
export function PanneauTexte({ s }: { s: Scene }) {
  const t = useTranslations(), { selection } = useDeco(), actuel = s.items.find((i) => i.id === selection && i.kind === 'text');
  const [brouillon, setBrouillon] = useState(''), [police, setPolice] = useState<PoliceTexte>('dancing'), [couleur, setCouleur] = useState(COULEURS[1]), [contour, setContour] = useState(false);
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
      <div className="rangee" role="group" aria-label={t('colour')}>{COULEURS.map((c) => <button key={c} type="button" aria-pressed={C === c} aria-label={`${t('colour')} ${c}`} onClick={() => regler({ couleur: c })} className="pastille" style={{ background: c }} />)}<label className="flex shrink-0 items-center gap-2 pl-2"><input type="checkbox" checked={B} onChange={(e) => regler({ contour: e.target.checked })} className="size-5 accent-seine" />{t('outline')}</label></div>
    </div>
  );
}
