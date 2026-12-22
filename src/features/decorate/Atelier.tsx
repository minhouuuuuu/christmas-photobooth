'use client';
import { BringToFront, Copy, Dices, FlipHorizontal2, Frame, Image as Peinture, Layers2, LocateFixed, PenLine, Redo2, RotateCcwSquare, RotateCwSquare, SendToBack, Sticker, Trash2, Type, Undo2, Film as Pellicule, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Decor } from '@/components/Decor';
import { audio } from '@/lib/audio/moteur';
import { papier as sonPapier } from '@/lib/audio/bruitages';
import { changerItem, decaler, defaire, dupliquer, modifier, ouvrirScene, quartDeTour, refaire, replacer, scene as lireScene, supprimer, useDeco } from '@/lib/deco';
import { useEcran } from '@/lib/ecran';
import { aller } from '@/lib/etapes';
import type { Photo } from '@/lib/film/film';
import { creerScene, garnir, graineSuivante } from '@/lib/scene/creer';
import { formatDe } from '@/lib/scene/formats';
import { useCadeau } from '@/lib/cadeau';
import { useLegende } from '@/lib/scene/useLegende';
import { useStudio } from '@/lib/studio';
import { PanneauCadres, PanneauFilm, PanneauFond, PanneauStickers, PanneauTexte } from './Panneaux';
import { Toile } from './Toile';

const ONGLETS = [['tabFrame', Frame], ['tabSticker', Sticker], ['tabText', Type], ['tabFilm', Pellicule], ['tabBack', Peinture]] as const satisfies readonly (readonly [string, LucideIcon])[];
type Onglet = (typeof ONGLETS)[number][0];
/** L'onglet qui modifie un élément le garde sélectionné ; les autres le relâchent. */
const EDITE: Partial<Record<Onglet, 'sticker' | 'text'>> = { tabSticker: 'sticker', tabText: 'text' };

/** La dernière légende écrite toute seule. */
let legendeAuto = '';

export function Atelier() {
  const t = useTranslations(), { h, selection, verso } = useDeco(), { w: W, h: H, bas } = useEcran(), [onglet, setOnglet] = useState<Onglet>('tabFrame'), contenu = useRef<HTMLDivElement>(null);
  const { photos, format, film } = useStudio(), { legende } = useLegende(), mot = useCadeau((x) => x.cadeau?.message ?? '');

  // on arrive avec une composition déjà jolie ; si les photos n'ont pas changé, on retrouve la sienne
  useEffect(() => {
    if (photos.some((p) => !p)) return; const l = photos as Photo[], s = lireScene();
    if (s && formatDe(s.format) === format) {
      let k = 0; const strips = s.strips.map((b) => ({ ...b, photoIds: b.photoIds.map(() => l[k++].id) }));
      if (strips.some((b, i) => b.photoIds.join() !== s.strips[i].photoIds.join())) ouvrirScene({ ...s, strips }); return;
    }
    ouvrirScene(creerScene(l, format, film, legende, mot));
  }, [photos, format, film, legende, mot]);
  // la langue ou la date du cadeau a changé : une légende que personne n'a réécrite suit
  useEffect(() => { const avant = legendeAuto; legendeAuto = legende; if (avant && avant !== legende && lireScene()?.strips.some((b) => b.caption === avant)) modifier((x) => ({ ...x, strips: x.strips.map((b) => (b.caption === avant ? { ...b, caption: legende } : b)) }), 'legende-auto'); }, [legende]);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') useDeco.setState({ selection: null }); if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || (e.target as HTMLElement).matches('input:not([type=range]):not([type=checkbox]), textarea')) return; e.preventDefault(); if (e.shiftKey) refaire(); else defaire(); };
    addEventListener('keydown', touche); return () => removeEventListener('keydown', touche);
  }, []);
  useEffect(() => { contenu.current?.scrollTo(0, 0); }, [onglet]);
  if (!h) return <Decor id="bg-1"><p role="status" className="sr-only">{t('preparing')}</p></Decor>;
  const s = h.present, choisi = verso === null ? s.items.find((i) => i.id === selection) : undefined, large = W >= 900, bande = verso === null && s.canvas !== 'alone' && selection?.startsWith('bande-') ? selection : null;
  const HAUT = 248 + bas, panneau = large ? { left: W - 436, top: 16, width: 420, height: H - 32 } : { left: 0, top: H - HAUT, width: W, height: HAUT };
  const place = large ? { x: 24, y: 72, w: W - 436 - 48, h: H - 72 - 84 } : { x: 10, y: 64, w: W - 20, h: H - 64 - panneau.height - 58 };

  const outil = (Icone: LucideIcon, nom: string, onClick: () => void, inactif = false, appuye?: boolean, court?: string) => <button key={nom} type="button" aria-label={nom} title={nom} aria-pressed={appuye} disabled={inactif} onClick={onClick} className={`outil ${court ? 'outil-nomme' : ''}`}><Icone aria-hidden size={20} strokeWidth={1.5} />{court && <span aria-hidden>{court}</span>}</button>;
  function retourner() { const a = audio(); if (a) sonPapier(a.ctx, a.bruitages, a.ctx.currentTime + 0.01); useDeco.setState({ verso: verso === null ? 0 : null, selection: null }); }
  const melanger = () => modifier((x) => garnir(x, graineSuivante(x.seed)));

  return (
    <Decor id="bg-1">
      <div aria-hidden className="absolute inset-0" onPointerDown={() => useDeco.setState({ selection: null })} />
      <div className="pointer-events-none absolute grid place-items-center" style={{ left: place.x, top: place.y, width: place.w, height: place.h }}><Toile scene={s} w={place.w} h={place.h} prevoir={onglet === 'tabFrame'} /></div>
      <div className="absolute flex justify-center px-2" style={{ left: 0, width: large ? W - 436 : W, top: place.y + place.h + (large ? 16 : 6) }}>
        <div className="barre" role="toolbar">
          {bande ? <>
            {outil(RotateCcwSquare, t('turnLeft'), () => quartDeTour(bande, -1))}{outil(RotateCwSquare, t('turn'), () => quartDeTour(bande, 1))}{outil(LocateFixed, t('resetPlace'), () => replacer(bande), !s.strips[Number(bande.slice(6))]?.pose)}{outil(Undo2, t('undo'), defaire, !h.passe.length)}
          </> : choisi ? <>
            {outil(Undo2, t('undo'), defaire, !h.passe.length)}{outil(Copy, t('duplicate'), () => dupliquer(choisi.id))}{outil(FlipHorizontal2, t('mirror'), () => changerItem(choisi.id, (i) => ({ ...i, flip: !i.flip })))}
            {outil(BringToFront, t('forward'), () => decaler(choisi.id, 1))}{large && outil(SendToBack, t('backward'), () => decaler(choisi.id, -1))}
            {outil(Layers2, t(choisi.behindStrip ? 'inFront' : 'behind'), () => changerItem(choisi.id, (i) => ({ ...i, behindStrip: !i.behindStrip })), false, choisi.behindStrip)}{outil(Trash2, t('remove'), () => supprimer(choisi.id))}
          </> : <>
            {outil(Undo2, t('undo'), defaire, !h.passe.length)}{outil(Redo2, t('redo'), refaire, !h.futur.length)}{verso === null && outil(Dices, t('shuffle'), melanger, false, undefined, t('shuffle'))}{outil(PenLine, t(verso === null ? 'flip' : 'front'), retourner, false, undefined, t(verso === null ? 'backShort' : 'frontShort'))}
          </>}
          <Bouton className="!h-11 !px-4" onClick={() => { if (verso !== null) { retourner(); return; } useDeco.setState({ selection: null }); aller('finish'); }}>{t('done')}</Bouton>
        </div>
      </div>
      <div className={`panneau ${large ? 'panneau-cote' : ''}`} style={{ ...panneau, paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {verso !== null ? <PanneauVerso k={verso} /> : <>
          <div role="tablist" className="onglets" style={{ '--n': ONGLETS.findIndex(([id]) => id === onglet) } as React.CSSProperties}><i aria-hidden className="onglet-actif" />{ONGLETS.map(([id, Icone]) => <button key={id} type="button" role="tab" aria-selected={onglet === id} onClick={() => { setOnglet(id); if (!choisi || choisi.kind !== EDITE[id]) useDeco.setState({ selection: null }); }} className="onglet"><Icone aria-hidden size={18} strokeWidth={1.5} />{t(id)}</button>)}</div>
          <div ref={contenu} role="tabpanel" key={onglet} className={`contenu ${large ? 'contenu-large' : 'contenu-bas'} ${large && onglet !== 'tabFilm' ? 'contenu-colonne' : ''}`}>
            {onglet === 'tabFrame' && <PanneauCadres s={s} />}{onglet === 'tabSticker' && <PanneauStickers s={s} large={large} />}{onglet === 'tabText' && <PanneauTexte s={s} />}{onglet === 'tabFilm' && <PanneauFilm s={s} large={large} />}{onglet === 'tabBack' && <PanneauFond s={s} large={large} />}
          </div>
        </>}
      </div>
    </Decor>
  );
}

function PanneauVerso({ k }: { k: number }) {
  const t = useTranslations(), s = useDeco((d) => d.h!.present), message = s.strips[k].back.message;
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      {s.strips.length === 2 && <div className="puces" role="group">{[0, 1].map((i) => <button key={i} type="button" aria-pressed={i === k} onClick={() => useDeco.setState({ verso: i })} className="puce">{t(i ? 'forThem' : 'forYou')}</button>)}</div>}
      <textarea aria-label={t('backMessage')} placeholder={t('backMessage')} maxLength={280} value={message} onChange={(e) => { const v = e.target.value; modifier((x) => ({ ...x, strips: x.strips.map((b, i) => (i === k ? { ...b, back: { message: v } } : b)) }), `dos-${k}`); }} className="champ min-h-0 flex-1 resize-none md:max-h-60" />
    </div>
  );
}
