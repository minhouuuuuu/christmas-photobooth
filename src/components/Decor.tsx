'use client';
import type { TableauId } from '@/lib/paintings';
import { Grain } from './Grain';
import { Tableau } from './Tableau';

/** Un tableau plein cadre avec son grain, pour les scènes après la cabine. */
export function Decor({ id, children }: { id: TableauId; children: React.ReactNode }) {
  return <section className="fondu-tableau absolute inset-0"><Tableau id={id} /><Grain />{children}</section>;
}
