'use client';
import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Feuille } from '@/components/Feuille';
import { copier } from '@/lib/copier';
import { attendre, commencer, envoyerMoities, estComplet, lienAttendu, montrer, ouvrirLien, repondre } from '@/lib/distance/duo';
import { ecrireLien, type Lien } from '@/lib/distance/lien';
import { assembler } from '@/lib/distance/moities';
import type { Cote } from '@/lib/distance/paquet';
import { tirer } from '@/lib/film/film';
import { reglage } from '@/lib/film/presets';
import { nouvellePhoto } from '@/lib/studio';

type Lu = NonNullable<Awaited<ReturnType<typeof ouvrirLien>>>;
type Etat = { vue: 'choix' } | { vue: 'charge' } | { vue: 'envoi' } | { vue: 'attente'; lien: Lien; neuf: boolean } | { vue: 'invite' | 'complet'; lien: Lien; lu: Lu } | { vue: 'perdu' } | { vue: 'echec'; de: 'envoi' | 'lecture' };
type Props = { /** Le lien ouvert, ou `envoi` pour en créer un avec les moitiés qu'on vient de prendre. */ depart: Lien | 'choix' | 'envoi'; surEntrer: () => void; surVoir: () => void; surFermer: () => void };

/** Une photo à deux, chacun chez soi : choisir son côté, envoyer le lien, compléter, puis voir les photos réunies. */
export function Distance({ depart, surEntrer, surVoir, surFermer }: Props) {
  const t = useTranslations(), [cote, setCote] = useState<Cote>('gauche'), [essai, setEssai] = useState(0);
  const [etat, setEtat] = useState<Etat>(() => { if (depart === 'envoi') return { vue: 'envoi' }; if (depart !== 'choix') return { vue: 'charge' }; const l = lienAttendu(); return l ? { vue: 'attente', lien: l, neuf: false } : { vue: 'choix' }; });

  const ouvrir = useCallback(async (lien: Lien) => {
    const lu = await ouvrirLien(lien); if (!lu) { if (lienAttendu()?.id === lien.id) attendre(null); return { vue: 'perdu' } as const; }
    return lu.etat === 'invite' && lienAttendu()?.id === lien.id ? ({ vue: 'attente', lien, neuf: false } as const) : ({ vue: lu.etat, lien, lu } as const);      // son propre lien : on attend l'autre
  }, []);
  useEffect(() => {
    if (depart === 'choix') return; let vivant = true;
    (depart === 'envoi' ? envoyerMoities().then((lien) => ({ vue: 'attente', lien, neuf: true }) as const) : ouvrir(depart)).then((e) => { if (vivant) setEtat(e); }, () => { if (vivant) setEtat({ vue: 'echec', de: depart === 'envoi' ? 'envoi' : 'lecture' }); });
    return () => { vivant = false; };
  }, [depart, essai, ouvrir]);

  // la réponse arrive souvent des heures après : on regarde à l'ouverture, au retour sur l'onglet, puis de moins en moins souvent
  const attendu = etat.vue === 'attente' ? etat.lien : null;
  useEffect(() => {
    if (!attendu) return; let vivant = true, id = 0, pause = 15_000;
    const voir = async () => { clearTimeout(id); if (!vivant || document.hidden) return; try { if (await estComplet(attendu)) { const e = await ouvrir(attendu); if (vivant) setEtat(e); return; } } catch { /* réseau absent : on reviendra */ } if (vivant) { id = window.setTimeout(voir, pause); pause = Math.min(120_000, pause * 1.5); } };
    id = window.setTimeout(voir, 1500); document.addEventListener('visibilitychange', voir); return () => { vivant = false; clearTimeout(id); document.removeEventListener('visibilitychange', voir); };
  }, [attendu, ouvrir]);

  const titre = etat.vue === 'invite' ? t('apartTurn') : etat.vue === 'complet' ? t('apartDone') : t('apart');
  return (
    <Feuille titre={titre} surFermer={surFermer} prudente={etat.vue !== 'choix'}>
      <div className="distance">
        {etat.vue === 'choix' && <>
          <p>{t('apartHow')}</p>
          <fieldset className="cotes"><legend>{t('apartSide')}</legend>
            {(['gauche', 'droite'] as const).map((c) => <label key={c} data-cote={c} className="cote"><input type="radio" name="cote" checked={cote === c} onChange={() => setCote(c)} className="case-couvrante" /><span aria-hidden className="cote-dessin"><i /><i /></span>{t(c === 'gauche' ? 'apartLeft' : 'apartRight')}</label>)}
          </fieldset>
          <p className="note">{t('apartPrivate')}</p>
          <Bouton data-fermer onClick={() => { commencer(cote); surEntrer(); }}>{t('enter')}</Bouton>
        </>}
        {(etat.vue === 'charge' || etat.vue === 'envoi') && <p role="status" className="distance-charge"><span className="attente" aria-hidden><i /></span>{t(etat.vue === 'envoi' ? 'apartSending' : 'apartOpening')}</p>}
        {etat.vue === 'attente' && <>
          <p>{t(etat.neuf ? 'apartReady' : 'apartWaiting')}</p><Adresse lien={etat.lien} /><p className="note">{t('apartPrivate')}</p>
          {!etat.neuf && <Bouton variante="discret" onClick={() => { attendre(null); setEtat({ vue: 'choix' }); }}>{t('apartNew')}</Bouton>}
        </>}
        {(etat.vue === 'invite' || etat.vue === 'complet') && <>
          <Apercu lu={etat.lu} /><p>{t(etat.vue === 'invite' ? 'apartInvite' : 'apartBoth')}</p>
          {etat.vue === 'invite'
            ? <Bouton data-fermer onClick={() => { repondre(etat.lien, etat.lu.paquet, etat.lu.images); surEntrer(); }}>{t('apartFinish')}</Bouton>
            : <Bouton data-fermer onClick={() => { montrer(etat.lien, etat.lu.paquet, etat.lu.images); surVoir(); }}>{t('seePhotos')}</Bouton>}
        </>}
        {etat.vue === 'perdu' && <><p role="alert">{t('apartGone')}</p><Bouton onClick={() => setEtat({ vue: 'choix' })}>{t('apartNew')}</Bouton></>}
        {etat.vue === 'echec' && <><p role="alert">{t(etat.de === 'envoi' ? 'apartFailed' : 'apartOpenFailed')}</p><Bouton onClick={() => { setEtat({ vue: etat.de === 'envoi' ? 'envoi' : 'charge' }); setEssai((n) => n + 1); }}>{t('retry')}</Bouton></>}
      </div>
    </Feuille>
  );
}

function Adresse({ lien }: { lien: Lien }) {
  const t = useTranslations(), url = `${location.origin}/${ecrireLien(lien)}`, [copie, setCopie] = useState(false), partage = 'share' in navigator && matchMedia('(pointer: coarse)').matches;
  useEffect(() => { if (!copie) return; const id = setTimeout(() => setCopie(false), 2500); return () => clearTimeout(id); }, [copie]);
  const prendre = (e: React.MouseEvent<HTMLElement>) => void copier(url, e.currentTarget.closest('dialog') ?? document.body).then(() => setCopie(true));
  return (
    <>
      <p className="champ adresse">{url.replace(/^https?:\/\//, '')}</p>
      <div className="deux-boutons">
        {partage && <Bouton onClick={() => void navigator.share({ text: t('apartMessage'), url }).catch(() => {})}>{t('apartSend')}</Bouton>}
        <Bouton variante={partage ? 'secondaire' : 'principal'} onClick={prendre}>{copie ? <Check aria-hidden size={18} strokeWidth={2} /> : <Copy aria-hidden size={18} strokeWidth={1.75} />}{t(copie ? 'copied' : 'copyLink')}</Bouton>
      </div>
    </>
  );
}

/** Les deux premières photos du lien, développées : une moitié et une place vide, ou les deux réunies. */
function Apercu({ lu }: { lu: Lu }) {
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => { boite.current!.replaceChildren(...lu.images.slice(0, 2).map((im) => { const c = document.createElement('canvas'); tirer(nouvellePhoto(lu.etat === 'complet' ? im : assembler(im, null, lu.paquet.cote)), reglage(lu.paquet.film), 440, 330, c); return c; })); }, [lu]);
  return <div ref={boite} aria-hidden className="distance-apercu" />;
}
