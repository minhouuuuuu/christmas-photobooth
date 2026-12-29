'use client';
import { Columns4, Grid2x2, RectangleVertical, Rows4 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { Button } from '@/components/Button';
import { OwnBackgrounds } from '@/components/OwnBackgrounds';
import { Dial, percent } from '@/components/Dial';
import { Pills } from '@/components/Pills';
import { Tile } from '@/components/Tile';
import { add, changeItem, edit, useDeco } from '@/lib/deco';
import { FILM_IDS, FILMS, setting, type FilmSetting } from '@/lib/film/presets';
import { CENTER } from '@/lib/crop';
import { directionOf, possibleDirections, turn } from '@/lib/scene/formats';
import { thumb, ORDER, PAINTINGS } from '@/lib/paintings';
import { FRAMES, SHOWN_FRAMES, ORNAMENTS, SHOWN_ORNAMENTS } from '@/lib/scene/frames';
import { layOut, newId } from '@/lib/scene/create';
import { canvasSize } from '@/lib/scene/layout';
import { TEXTURES, SHOWN_TEXTURES } from '@/lib/scene/textures';
import { PATTERNS, SHOWN_PATTERNS } from '@/lib/scene/patterns';
import { type Background, type Scene } from '@/lib/scene/schema';
import { isSilhouette, SHOWN_GROUPS, SILHOUETTES, SHOWN_STICKERS } from '@/lib/scene/silhouettes';
import { lightness, autoColor, ratioSticker } from '@/lib/scene/stickers';
import { LANGS, type Lang } from '@/lib/preferences';
import { useBackgrounds } from '@/lib/backgrounds';
import { useStudio } from '@/lib/studio';
import { FrameThumb, FilmThumb, TextureThumb, PatternThumb, OrnamentThumb, SilhouetteThumb } from './Thumbs';

function Choice({ name, active, onClick, children }: { name: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className="visual-choice"><span className="frame-thumb">{children}</span><span className="thumb-name">{name}</span></button>;
}
export const COLORS = ['#F6F2E6', '#26281D', '#3A5C9B', '#9A2F22', '#E9AFB4', '#2F4634', '#D8B25A', '#C4552F', '#8FA9B8'];
const PLAIN_BACKGROUNDS = ['#F6F2E6', '#D9DCC8', '#E9DCC3', '#E5C9B4', '#E9AFB4', '#C4552F', '#9A2F22', '#D8B25A', '#B9C7CC', '#3A5C9B', '#1E2B4A', '#3F4A34', '#26281D'];

function Swatches({ name, value, onPick, children }: { name: string; value: string; onPick: (c: string) => void; children?: React.ReactNode }) {
  return <div className="row swatches" role="group" aria-label={name}>{COLORS.map((c) => <button key={c} type="button" aria-pressed={value.toLowerCase() === c.toLowerCase()} aria-label={`${name} ${c}`} onClick={() => onPick(c)} className="swatch" style={{ background: c }} />)}{children}</div>;
}
// ---------- phone: shelves, a single one open, a single row of drawings ----------
type Backgrounds = 'patterns' | 'textures' | 'paintings' | 'plains' | 'yourImages';
/** The open shelf stays open when changing tabs. Empty `background`: the shelf of the background in place. */
const useShelves = create<{ sticker: (typeof SHOWN_GROUPS)[number]; background: Backgrounds | null; film: Setting }>(() => ({ sticker: SHOWN_GROUPS[0], background: null, film: 'strength' }));
/** A scrolling row: what is chosen moves to the middle, at once on opening, by sliding afterwards. */
function useCentered(chosen: string) {
  const ref = useRef<HTMLDivElement>(null), open = useRef(false);
  useLayoutEffect(() => {
    const r = ref.current, b = r?.querySelector<HTMLElement>('[aria-pressed="true"]'), smooth = open.current && !matchMedia('(prefers-reduced-motion: reduce)').matches; open.current = true;
    if (r && b && r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' });
  }, [chosen]);
  return ref;
}
function Shelves<T extends string>({ name, list, open, onPick }: { name: string; list: { id: T; name: string; value?: string }[]; open: T; onPick: (x: T) => void }) {
  const ref = useCentered(open);
  return <div ref={ref} className="shelves" role="group" aria-label={name}>{list.map((x) => <button key={x.id} type="button" className="shelf" aria-label={x.name} aria-pressed={x.id === open} data-value={x.value} onClick={() => onPick(x.id)}><span>{x.name}</span></button>)}</div>;
}
/** The drawings of the open shelf. The row itself stays in place: the crop sheet it opened survives a change of shelf. */
function Row({ shelf, children }: { shelf: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), open = useRef(false);
  useLayoutEffect(() => {
    const r = ref.current!, b = r.querySelector<HTMLElement>('[aria-pressed="true"]'); r.scrollLeft = b ? b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2 : 0;
    if (open.current) r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); open.current = true;
  }, [shelf]);
  return <div ref={ref} className="lane">{children}</div>;
}

/** A family of tiles, with its title. On a computer, all are open. */
const Family = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="family" aria-label={title}><h3>{title}</h3><div className="tiles">{children}</div></section>;

export function FramesPanel({ s }: { s: Scene }) {
  const photos = useStudio((x) => x.photos), t = useTranslations(), lang = LANGS.indexOf(useLocale() as Lang), chosen = s.strips.every((b) => b.frame === s.strips[0].frame) ? s.strips[0].frame : '', ref = useCentered(chosen);
  return (
    <>
      <div ref={ref} className="scroller">{SHOWN_FRAMES.map((id) => <Choice key={id} name={FRAMES[id].name[lang]} active={chosen === id} onClick={() => edit((x) => ({ ...x, strips: x.strips.map((b) => ({ ...b, frame: id })) }))}><FrameThumb scene={s} id={id} photos={photos} /></Choice>)}</div>
      <div className="caption-row"><Caption s={s} name={t('caption')} /><StripDirection s={s} /></div>
    </>
  );
}
const Caption = ({ s, name }: { s: Scene; name: string }) => <input aria-label={name} placeholder={name} maxLength={60} value={s.strips[0].caption} onChange={(e) => { const v = e.target.value; edit((x) => ({ ...x, strips: x.strips.map((b) => ({ ...b, caption: v })) }), 'caption'); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} enterKeyHint="done" className="field min-w-0 flex-1" />;
const DIRECTIONS = { tall: [Rows4, 'stripTall'], wide: [Columns4, 'stripWide'], square: [Grid2x2, 'stripSquare'] } as const;
/** Tall, wide or square: the photos stay upright, only their arrangement changes. */
function StripDirection({ s }: { s: Scene }) {
  const t = useTranslations();
  return <Pills className="direction" role="group" aria-label={t('stripDirection')}>{possibleDirections(s.format).map((x) => { const [Icon, name] = DIRECTIONS[x]; return <button key={x} type="button" aria-label={t(name)} title={t(name)} data-pill={directionOf(s.format) === x ? 'yes' : ''} aria-pressed={directionOf(s.format) === x} onClick={() => edit((y) => layOut(y, { format: turn(y.format, x) }))}><Icon aria-hidden size={20} strokeWidth={1.5} /></button>; })}</Pills>;
}
const TITLES = { hoa: 'groupHoa', tim: 'groupTim', no: 'groupNo', xinh: 'groupXinh', kep: 'groupKep', christmas: 'groupChristmas', tet: 'groupTet', viet: 'groupViet' } as const;
export function StickersPanel({ s, wide }: { s: Scene; wide: boolean }) {
  const t = useTranslations(), lang = LANGS.indexOf(useLocale() as Lang), { selection } = useDeco(), [choice, setChoice] = useState<string | null>(null);
  const i = s.items.find((x) => x.id === selection), current = i?.kind === 'sticker' && isSilhouette(i.ref) ? i : null, auto = autoColor(s.background), color = current?.color ?? choice ?? auto;
  const put = (ref: string) => { const n = s.items.length; add({ id: newId(), kind: 'sticker', ref, ...(choice && isSilhouette(ref) ? { color: choice } : {}), x: 0.5 + ((n * 0.618) % 1 - 0.5) * 0.3, y: 0.5 + ((n * 0.382) % 1 - 0.5) * 0.3, scale: ref in ORNAMENTS ? (ORNAMENTS[ref].w > 1500 ? 0.8 : 0.42) : Math.min(0.42, 0.2 / Math.sqrt(ratioSticker(ref))), rotation: 0, flip: false, behindStrip: false }); };
  const dye = (c: string) => { setChoice(c); if (current) changeItem(current.id, (x) => (x.kind === 'sticker' ? { ...x, color: c } : x)); };
  // a light colour shows on a dark tile, otherwise the tile looks empty
  const clear = lightness(color) > 0.6;
  const { sticker: open } = useShelves(), swatches = <Swatches name={t('stickerColour')} value={color} onPick={dye} />;
  const tiles = (g: (typeof SHOWN_GROUPS)[number]) => <>
    {g === SHOWN_GROUPS[0] && SHOWN_ORNAMENTS.map((id) => <Tile key={id} name={ORNAMENTS[id].name[lang]} dark={clear} onClick={() => put(id)}><OrnamentThumb id={id} /></Tile>)}
    {SHOWN_STICKERS[g]?.map((id) => <Tile key={id} name={SILHOUETTES[id].name[lang]} dark={clear} onClick={() => put(id)}><SilhouetteThumb id={id} color={color} /></Tile>)}
  </>;
  if (!wide) return <><Shelves name={t('tabSticker')} list={SHOWN_GROUPS.map((id) => ({ id, name: t(TITLES[id]) }))} open={open} onPick={(sticker) => useShelves.setState({ sticker })} /><Row shelf={open}>{tiles(open)}</Row>{swatches}</>;
  return <>{swatches}<div className="families">{SHOWN_GROUPS.map((g) => <Family key={g} title={t(TITLES[g])}>{tiles(g)}</Family>)}</div></>;
}
type Setting = Exclude<keyof FilmSetting, 'id'>;
const SETTINGS: [Setting, number, number][] = [['strength', 0, 1], ['grain', 0, 2], ['exposure', -1, 1], ['leak', 0, 2], ['dust', 0, 2]];
/** The films on one line, then a single dial: that of the chosen setting. */
export function FilmPanel({ s }: { s: Scene }) {
  const t = useTranslations(), lang = LANGS.indexOf(useLocale() as Lang), photos = useStudio((x) => x.photos), photo = photos[0], { film: open } = useShelves(), fresh = setting(s.film.id), ref = useCentered(s.film.id);
  const films = photo && FILM_IDS.map((id) => <Choice key={id} name={FILMS[id].name[lang]} active={s.film.id === id} onClick={() => edit((x) => ({ ...x, film: { ...x.film, id } }))}><FilmThumb photo={photo} id={id} /></Choice>);
  const [key, min, max] = SETTINGS.find(([x]) => x === open)!;
  return (
    <>
      <div ref={ref} className="scroller">{films}</div>
      <Shelves name={t('adjust')} list={SETTINGS.map(([id]) => ({ id, name: t(id), value: s.film[id] !== fresh[id] ? percent(s.film[id]) : undefined }))} open={open} onPick={(film) => useShelves.setState({ film })} />
      <Dial key={key} name={t(key)} min={min} max={max} origin={fresh[key]} value={s.film[key]} onChange={(x) => edit((y) => ({ ...y, film: { ...y.film, [key]: x } }), `film-${key}`)} />
    </>
  );
}
/** A layout, drawn. */
const LAYOUTS: Record<Scene['layout'], [x: number, angle: number][]> = { sideBySide: [[6.4, 0], [13.6, 0]], crossed: [[9.2, 17], [10.8, -17]], fan: [[6, -13], [14, 13]], tilted: [[10, -10]], straight: [[10, 0]] };
const LayoutIcon = ({ id }: { id: Scene['layout'] }) => <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="var(--background, none)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">{LAYOUTS[id].map(([x, a], i) => <rect key={i} x={x - 2.6} y="3" width="5.2" height="14" rx=".8" transform={`rotate(${a} ${x} 10)`} />)}</svg>;
export function BackgroundPanel({ s, wide }: { s: Scene; wide: boolean }) {
  const t = useTranslations(), lang = LANGS.indexOf(useLocale() as Lang), [W, H] = canvasSize({ ...s, canvas: s.canvas === 'alone' ? '4:5' : s.canvas }), image = s.background.kind === 'image' && s.canvas !== 'alone' ? s.background : null;
  const shapes: [Scene['canvas'], string][] = [['4:5', t('sizePost')], ['9:16', t('sizeStory')], ['1:1', t('sizeSquare')], ['alone', t('stripOnly')]];
  const plans: [Scene['layout'], string][] = s.strips.length === 2 ? [['sideBySide', t('sideBySide')], ['crossed', t('crossed')], ['fan', t('fan')]] : [['tilted', t('tilted')], ['straight', t('straight')]];
  const alone = s.canvas === 'alone', put = (background: Background) => edit((x) => ({ ...x, background, canvas: x.canvas === 'alone' ? '4:5' : x.canvas }));
  const tile = (f: Background, name: string, drawing: React.ReactNode) => <Tile key={f.kind + f.id} name={name} active={!alone && s.background.kind === f.kind && s.background.id === f.id} onClick={() => put(f)}>{drawing}</Tile>;
  const inPlace = ({ pattern: 'patterns', texture: 'textures', painting: 'paintings', color: 'plains', image: 'yourImages' } as const)[s.background.kind], own = useBackgrounds((x) => x.list).length > 0;
  const { background } = useShelves(), open = (background === 'yourImages' && !own ? null : background) ?? inPlace, openShelf = (x: Backgrounds) => useShelves.setState({ background: x });
  const ownShelf = (show: boolean) => (
    <OwnBackgrounds active={image?.id ?? null} placement={image?.crop ?? CENTER} ratio={W / H} show={show} onPick={(id, crop) => { put({ kind: 'image', id, crop }); openShelf('yourImages'); }} onRemove={() => put({ kind: 'texture', id: SHOWN_TEXTURES[0] })}
      onChange={(crop) => edit((x) => (x.background.kind === 'image' ? { ...x, background: { ...x.background, crop } } : x), 'crop')} />
  );
  const families: Record<Exclude<Backgrounds, 'yourImages'>, () => React.ReactNode> = {
    patterns: () => SHOWN_PATTERNS.map((id) => tile({ kind: 'pattern', id }, PATTERNS[id].name[lang], <PatternThumb id={id} />)),
    textures: () => SHOWN_TEXTURES.map((id) => tile({ kind: 'texture', id }, TEXTURES[id].name[lang], <TextureThumb id={id} />)),
    // eslint-disable-next-line @next/next/no-img-element -- thumbnail already optimised by scripts/paintings.mjs
    paintings: () => ORDER.map((id) => tile({ kind: 'painting', id }, `${PAINTINGS[id].artist}, ${PAINTINGS[id].title}`, <img src={thumb(id)} alt="" loading="lazy" decoding="async" />)),
    plains: () => PLAIN_BACKGROUNDS.map((id, n) => tile({ kind: 'color', id }, t('plain', { n: n + 1 }), <span style={{ background: id }} />)),
  };
  const FAMILIES = Object.keys(families) as (keyof typeof families)[], changeShape = (canvas: Scene['canvas']) => edit((x) => layOut(x, { canvas })), changeBackground = (layout: Scene['layout']) => edit((x) => layOut(x, { layout }));
  if (!wide) return (
    <>
      <Shelves name={t('tabBack')} list={[...FAMILIES, ...(own ? ['yourImages' as const] : [])].map((id) => ({ id, name: t(id) }))} open={open} onPick={openShelf} />
      <Row shelf={open}>{ownShelf(open === 'yourImages')}{open !== 'yourImages' && families[open]()}</Row>
      <div className="shape-row">
        <Pills className="direction" role="group" aria-label={t('size')}>{shapes.map(([c, name]) => <button key={c} type="button" aria-label={name} title={name} data-pill={s.canvas === c ? 'yes' : ''} aria-pressed={s.canvas === c} onClick={() => changeShape(c)}>{c === 'alone' ? <RectangleVertical aria-hidden size={20} strokeWidth={1.5} /> : <span aria-hidden>{c}</span>}</button>)}</Pills>
        {!alone && <Pills className="direction" role="group" aria-label={t('layout')}>{plans.map(([l, name]) => <button key={l} type="button" aria-label={name} title={name} data-pill={s.layout === l ? 'yes' : ''} aria-pressed={s.layout === l} onClick={() => changeBackground(l)}><LayoutIcon id={l} /></button>)}</Pills>}
      </div>
    </>
  );
  return (
    <>
      <div className="row">
        <div className="chips" role="group" aria-label={t('size')}>{shapes.map(([c, name]) => <button key={c} type="button" className="chip" aria-pressed={s.canvas === c} onClick={() => changeShape(c)}>{name}</button>)}</div>
        {!alone && <div className="chips chips-more" role="group" aria-label={t('layout')}>{plans.map(([l, name]) => <button key={l} type="button" className="chip" aria-pressed={s.layout === l} onClick={() => changeBackground(l)}>{name}</button>)}</div>}
      </div>
      <div className="families"><Family title={t('yourImages')}>{ownShelf(true)}</Family>{FAMILIES.map((id) => <Family key={id} title={t(id)}>{families[id]()}</Family>)}</div>
    </>
  );
}
export function TextPanel({ s }: { s: Scene }) {
  const t = useTranslations(), { selection } = useDeco(), current = s.items.find((i) => i.id === selection && i.kind === 'text');
  const [draft, setDraft] = useState(''), [color, setColor] = useState(COLORS[0]), [outline, setOutline] = useState(false);
  const text = current?.kind === 'text' ? current : null, update = (p: Partial<{ color: string; outline: boolean; text: string }>, key?: string) => { if (text) changeItem(text.id, (i) => (i.kind === 'text' ? { ...i, ...p } : i), key); if (p.color) setColor(p.color); if (p.outline !== undefined) setOutline(p.outline); };
  const C = text?.color ?? color, B = text?.outline ?? outline;
  const put = () => { const x = draft.trim(); if (!x) return; add({ id: newId(), kind: 'text', text: x, color, outline, x: 0.5, y: 0.5, scale: Math.min(0.8, 0.16 + x.length * 0.028), rotation: 0, flip: false, behindStrip: false }); setDraft(''); };
  return (
    <div className="panel-text">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); if (text) useDeco.setState({ selection: null }); else put(); }}>
        <input aria-label={t('yourText')} placeholder={t('yourText')} maxLength={140} value={text ? text.text : draft} onChange={(e) => (text ? update({ text: e.target.value }, `text-${text.id}`) : setDraft(e.target.value))} className="field min-w-0 flex-1" />
        <Button variant="secondary" type="submit" className="!px-4">{t(text ? 'done' : 'addText')}</Button>
      </form>
      <label className="switch"><span>{t('outline')}</span><input type="checkbox" checked={B} onChange={(e) => update({ outline: e.target.checked })} /></label>
      <Swatches name={t('colour')} value={C} onPick={(c) => update({ color: c })} />
    </div>
  );
}
