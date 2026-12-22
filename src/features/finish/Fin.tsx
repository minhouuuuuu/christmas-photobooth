'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Bouton } from '@/components/Bouton';
import { Credit } from '@/components/Credit';
import { Decor } from '@/components/Decor';
import { modifier, useDeco } from '@/lib/deco';
import { aller } from '@/lib/etapes';
import { dessinerVerso, enBlob, exporter } from '@/lib/scene/dessiner';
import { dateCourte } from '@/lib/scene/legende';
import { useLegende } from '@/lib/scene/useLegende';
import { preparer, ressources } from '@/lib/scene/ressources';
import { useStudio, vider } from '@/lib/studio';
import { copierImage, Partager } from './Partager';

type Pret = { cle: unknown; url: string; fichiers: File[]; partageable: boolean };

export function Fin() {
  const { tampon } = useLegende();
  const t = useTranslations(), s = useDeco((d) => d.h?.present), photos = useStudio((x) => x.photos), [dos, setDos] = useState(() => !!s?.strips.some((b) => b.back.message));
  const [pret, setPret] = useState<Pret | null>(null), [etat, setEtat] = useState<'garde' | 'appui' | 'echec' | null>(null), [essai, setEssai] = useState(0);
  const [partage, setPartage] = useState<'encours' | 'faite' | 'echec' | null>(null);

  // Les fichiers sont prêts AVANT le clic : Safari refuse le partage si le geste a expiré.
  useEffect(() => {
    if (!s) return; let vivant = true, url = '';
    (async () => {
      await preparer(s); await new Promise((ok) => setTimeout(ok, 30)); if (!vivant) return; const nom = `christmas-photobooth-${dateCourte(new Date())}`, transparent = s.canvas === 'alone';
      const image = await enBlob(exporter(s, ressources(photos)), transparent ? 'image/png' : 'image/jpeg', 0.93), fichiers = [new File([image], `${nom}.${transparent ? 'png' : 'jpg'}`, { type: image.type })];
      if (dos) for (const [i, b] of s.strips.entries()) { const v = await enBlob(dessinerVerso(b, s.format, tampon, 1), 'image/jpeg', 0.9); fichiers.push(new File([v], `${nom}-${t('flip').toLowerCase().replaceAll(' ', '-')}-${i + 1}.jpg`, { type: v.type })); }
      if (!vivant) return; url = URL.createObjectURL(image); let partageable = false; try { partageable = !!navigator.canShare?.({ files: fichiers }); } catch { /* API partielle */ }
      setPret({ cle: s, url, fichiers, partageable });
    })().catch(() => { if (vivant) setEtat('echec'); });
    return () => { vivant = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
  }, [s, photos, dos, t, essai, tampon]);
  if (!s) return null;
  const attente = !pret || pret.cle !== s;

  function garder() {
    if (!pret) return;
    pret.fichiers.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20_000); }, i * 350)); setEtat('garde');
  }
  // téléphone : la feuille du système, image jointe. Ordinateur : elle ne propose presque aucun réseau, on copie l'image et on donne le choix
  function ouvrirPartage() {
    if (!pret) return; if (pret.partageable && matchMedia('(pointer: coarse)').matches) { void partager(); return; }
    setPartage('encours'); copierImage(pret.fichiers[0]).then(() => setPartage((p) => p && 'faite'), () => setPartage((p) => p && 'echec'));
  }
  async function partager() { if (!pret) return; try { await navigator.share({ files: pret.fichiers }); } catch (e) { if ((e as Error).name !== 'AbortError') { garder(); setEtat('appui'); } } }

  return (
    <Decor id="bg-1">
      <div className="absolute inset-x-0 bottom-66 top-17 grid place-items-center p-3 lg:bottom-0 lg:right-105">
        {/* eslint-disable-next-line @next/next/no-img-element -- blob local, à garder d'un appui long */}
        {pret && <img src={pret.url} alt={t('composition')} className={`max-h-[calc(100svh-22rem)] max-w-full object-contain lg:max-h-[calc(100svh-7rem)] transition-opacity ${attente ? 'opacity-60' : ''} ${s.canvas === 'alone' ? '' : 'shadow-[0_2px_4px_rgb(38_40_29/.35),-8px_18px_38px_rgb(38_40_29/.4)]'}`} data-resultat />}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-66 flex-col items-center justify-center gap-2 bg-papier px-4 pb-[env(safe-area-inset-bottom)] lg:left-auto lg:h-full lg:w-105 lg:gap-4">
        <div className="flex gap-3"><Bouton onClick={garder} occupe={attente && etat !== 'echec'}>{t('save')}</Bouton><Bouton variante="secondaire" onClick={ouvrirPartage} disabled={attente}>{t('share')}</Bouton></div>
        <p role="status" className="min-h-6 text-center">{etat === 'echec' ? t('exportFailed') : attente ? t('preparing') : etat === 'appui' ? t('holdToSave') : etat === 'garde' ? t('saved') : t('privacy')}</p>
        {etat === 'echec' && <Bouton variante="discret" onClick={() => { setEtat(null); setEssai((n) => n + 1); }}>{t('retry')}</Bouton>}
        <div className="flex flex-col"><label className="flex min-h-9 items-center gap-2"><input type="checkbox" checked={s.signature} onChange={(e) => { const v = e.target.checked; modifier((x) => ({ ...x, signature: v })); }} className="size-5 accent-seine" />{t('signature')}</label><label className="flex min-h-9 items-center gap-2"><input type="checkbox" checked={dos} onChange={(e) => setDos(e.target.checked)} className="size-5 accent-seine" />{t('withBack')}</label></div>
        <div className="flex items-center gap-3"><Bouton variante="discret" onClick={() => { vider(); aller('booth'); }}>{t('takeMore')}</Bouton><Credit className="!p-0 !shadow-none" /></div>
      </div>
      {partage && <Partager copie={partage} surGarder={garder} surAutre={pret?.partageable ? () => void partager() : undefined} surFermer={() => setPartage(null)} />}
    </Decor>
  );
}
