'use client';
import { styleCadre } from '@/lib/cadrage';
import { useState } from 'react';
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
  // pendant un passage animé, le navigateur fond déjà les deux écrans ; en avançant, le contenu arrive de plus loin que le tableau
  const [sens] = useState(() => document.documentElement.dataset.sens);
  return <section className={`absolute inset-0 ${sens ? '' : 'fondu-tableau'}`}>{perso ? <FondImporte url={perso.url} /> : <Tableau id={choisi ? tableau : id} />}<Grain /><div className={`absolute inset-0 ${sens === 'avant' ? 'arrive' : ''}`}>{children}</div></section>;
}
