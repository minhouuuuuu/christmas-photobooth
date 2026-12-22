'use client';
import { styleCadre } from '@/lib/cadrage';
import { fondAccueil, useFonds } from '@/lib/fonds';
import type { TableauId } from '@/lib/paintings';
import { usePreferences } from '@/lib/preferences';
import { Grain } from './Grain';
import { Tableau } from './Tableau';

/** L'image de la personne, à la place d'un tableau. */
/* eslint-disable @next/next/no-img-element -- blob local */
export function FondImporte({ url, className = '' }: { url: string; className?: string }) { const p = useFonds((s) => s.placement); return <div className={`absolute inset-0 overflow-hidden ${className}`}><img src={url} alt="" className="h-full w-full object-cover" style={styleCadre(p)} /></div>; }

/** Un décor plein cadre avec son grain, pour les scènes après la cabine. Celui choisi à l'accueil, sinon le tableau prévu pour la scène. */
export function Decor({ id, children }: { id: TableauId; children: React.ReactNode }) {
  const { tableau, choisi } = usePreferences(), perso = useFonds(fondAccueil);
  return <section className="fondu-tableau absolute inset-0">{perso ? <FondImporte url={perso.url} /> : <Tableau id={choisi ? tableau : id} />}<Grain />{children}</section>;
}
