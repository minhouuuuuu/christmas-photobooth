'use client';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Cadrer } from '@/components/Cadrer';
import { Feuille } from '@/components/Feuille';
import { Molette } from '@/components/Molette';
import { styleCadre } from '@/lib/cadrage';
import { importerModeles, placerModele, retirerModeles, tournerModele } from '@/lib/modeles';
import { FORMATS, nombre } from '@/lib/scene/formats';
import { useStudio, VOILE } from '@/lib/studio';

/** Les photos à reproduire : une place par pose de la séance. */
export function Modeles({ surFermer }: { surFermer: () => void }) {
  const t = useTranslations(), { modeles, voile, format, regler } = useStudio(), n = nombre(format), [pw, ph] = FORMATS[format].photo;
  const champ = useRef<HTMLInputElement>(null), depuis = useRef<number | null>(null), [occupe, setOccupe] = useState(false), [ratees, setRatees] = useState(0), [cadre, setCadre] = useState<string | null>(null);
  const liste = Array.from({ length: n }, (_, k) => modeles[k] ?? null), vides = liste.filter((m) => !m).length, courant = liste.find((m) => m?.id === cadre);
  const choisir = (k: number | null) => { depuis.current = k; champ.current?.click(); };
  async function recevoir(f: File[]) { if (!f.length) return; setOccupe(true); setRatees(await importerModeles(f, n, depuis.current)); setOccupe(false); }
  return (
    <Feuille titre={t('refs')} surFermer={surFermer} claire>
        <div className="flex flex-col gap-3">
          <ol className="modeles" style={{ gridTemplateColumns: `repeat(${n % 3 ? 4 : 3}, 1fr)` }}>
            {liste.map((m, k) => (
              <li key={k}>
                <button type="button" aria-label={t(m ? 'refEdit' : 'refAdd', { n: k + 1 })} disabled={occupe} onClick={() => (m ? setCadre(m.id) : choisir(k))} className={`modele ${m ? '' : 'modele-vide'}`} style={{ aspectRatio: pw / ph }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- image locale de la personne */}
                  {m ? <img src={m.url} alt="" style={styleCadre(m.placement)} /> : <Plus aria-hidden size={20} strokeWidth={1.75} />}<b aria-hidden>{k + 1}</b>
                </button>
              </li>
            ))}
          </ol>
          {ratees > 0 && <p role="alert">{t('importFailed', { n: ratees })}</p>}
          {vides < n && <div className="reglette"><span aria-hidden>{t('refOpacity')}</span><Molette nom={t('refOpacity')} min={0.1} max={0.7} trait={0.025} origine={VOILE} valeur={voile} surChange={(x) => regler({ voile: x })} /></div>}
          <div className="deux-boutons">
            {vides ? <Bouton variante={vides < n ? 'secondaire' : 'principal'} occupe={occupe} onClick={() => choisir(null)}>{t('refUpload', { n: vides })}</Bouton> : <Bouton variante="secondaire" onClick={() => retirerModeles()}>{t('refClear')}</Bouton>}
            {vides < n && <Bouton data-fermer>{t('done')}</Bouton>}
          </div>
          <input ref={champ} type="file" accept="image/*,.heic,.heif" multiple hidden aria-label={t('refs')} onChange={(e) => { void recevoir([...(e.target.files ?? [])]); e.target.value = ''; }} />
          {courant && <Cadrer titre={t('crop')} url={courant.url} ratio={pw / ph} placement={courant.placement} surChange={(p) => placerModele(courant.id, p)} surTourner={() => void tournerModele(courant)} surRetirer={() => retirerModeles(courant.id)} surFermer={() => setCadre(null)} />}
        </div>
    </Feuille>
  );
}
