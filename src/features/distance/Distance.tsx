'use client';
import { Check, Copy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { copy } from '@/lib/copy';
import { linkTo } from '@/lib/links';
import { setAwaitedLink, beginDuo, sendHalves, isComplete, awaitedLink, show, openLink, answer } from '@/lib/distance/duo';
import { writeLink, type Link } from '@/lib/distance/link';
import { joinHalves } from '@/lib/distance/halves';
import type { Side } from '@/lib/distance/packet';
import { printPhoto } from '@/lib/film/film';
import { setting } from '@/lib/film/presets';
import { newPhoto } from '@/lib/studio';

type Opened = NonNullable<Awaited<ReturnType<typeof openLink>>>;
type State = { view: 'choice' } | { view: 'loading' } | { view: 'send' } | { view: 'waiting'; link: Link; fresh: boolean } | { view: 'invite' | 'complete'; link: Link; got: Opened } | { view: 'lost' } | { view: 'failed'; from: 'send' | 'read' };
type Props = { /** The opened link, or `send` to create one with the halves just taken. */ initial: Link | 'choice' | 'send'; onEnter: () => void; onView: () => void; onClose: () => void };

/** One photo for two, each at home: choose a side, send the link, complete, then see the photos joined. */
export function Distance({ initial, onEnter, onView, onClose }: Props) {
  const t = useTranslations(), [side, setSide] = useState<Side>('left'), [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>(() => { if (initial === 'send') return { view: 'send' }; if (initial !== 'choice') return { view: 'loading' }; const l = awaitedLink(); return l ? { view: 'waiting', link: l, fresh: false } : { view: 'choice' }; });

  const openPacket = useCallback(async (link: Link) => {
    const got = await openLink(link); if (!got) { if (awaitedLink()?.id === link.id) setAwaitedLink(null); return { view: 'lost' } as const; }
    return got.state === 'invite' && awaitedLink()?.id === link.id ? ({ view: 'waiting', link, fresh: false } as const) : ({ view: got.state, link, got } as const);      // one's own link: waiting for the other
  }, []);
  useEffect(() => {
    if (initial === 'choice') return; let alive = true;
    (initial === 'send' ? sendHalves().then((link) => ({ view: 'waiting', link, fresh: true }) as const) : openPacket(initial)).then((e) => { if (alive) setState(e); }, () => { if (alive) setState({ view: 'failed', from: initial === 'send' ? 'send' : 'read' }); });
    return () => { alive = false; };
  }, [initial, attempt, openPacket]);

  // the answer often comes hours later: check on opening, on returning to the tab, then less and less often
  const expected = state.view === 'waiting' ? state.link : null;
  useEffect(() => {
    if (!expected) return; let alive = true, id = 0, pause = 15_000;
    const check = async () => { clearTimeout(id); if (!alive || document.hidden) return; try { if (await isComplete(expected)) { const e = await openPacket(expected); if (alive) setState(e); return; } } catch { /* no network: we will come back */ } if (alive) { id = window.setTimeout(check, pause); pause = Math.min(120_000, pause * 1.5); } };
    id = window.setTimeout(check, 1500); document.addEventListener('visibilitychange', check); return () => { alive = false; clearTimeout(id); document.removeEventListener('visibilitychange', check); };
  }, [expected, openPacket]);

  const title = state.view === 'invite' ? t('apartTurn') : state.view === 'complete' ? t('apartDone') : t('apart');
  return (
    <Sheet title={title} onClose={onClose} careful={state.view !== 'choice'}>
      <div className="distance">
        {state.view === 'choice' && <>
          <p>{t('apartHow')}</p>
          <fieldset className="sides"><legend>{t('apartSide')}</legend>
            {(['left', 'right'] as const).map((c) => <label key={c} data-side={c} className="side"><input type="radio" name="side" checked={side === c} onChange={() => setSide(c)} className="cover-input" /><span aria-hidden className="side-sketch"><i /><i /></span>{t(c === 'left' ? 'apartLeft' : 'apartRight')}</label>)}
          </fieldset>
          <p className="note">{t('apartPrivate')}</p>
          <Button data-close onClick={() => { beginDuo(side); onEnter(); }}>{t('enter')}</Button>
        </>}
        {(state.view === 'loading' || state.view === 'send') && <p role="status" className="distance-loading"><span className="spinner" aria-hidden><i /></span>{t(state.view === 'send' ? 'apartSending' : 'apartOpening')}</p>}
        {state.view === 'waiting' && <>
          <p>{t(state.fresh ? 'apartReady' : 'apartWaiting')}</p><Address link={state.link} /><p className="note">{t('apartPrivate')}</p>
          {!state.fresh && <Button variant="quiet" onClick={() => { setAwaitedLink(null); setState({ view: 'choice' }); }}>{t('apartNew')}</Button>}
        </>}
        {(state.view === 'invite' || state.view === 'complete') && <>
          <Preview got={state.got} /><p>{t(state.view === 'invite' ? 'apartInvite' : 'apartBoth')}</p>
          {state.view === 'invite'
            ? <Button data-close onClick={() => { answer(state.link, state.got.packet, state.got.images); onEnter(); }}>{t('apartFinish')}</Button>
            : <Button data-close onClick={() => { show(state.link, state.got.packet, state.got.images); onView(); }}>{t('seePhotos')}</Button>}
        </>}
        {state.view === 'lost' && <><p role="alert">{t('apartGone')}</p><Button onClick={() => setState({ view: 'choice' })}>{t('apartNew')}</Button></>}
        {state.view === 'failed' && <><p role="alert">{t(state.from === 'send' ? 'apartFailed' : 'apartOpenFailed')}</p><Button onClick={() => { setState({ view: state.from === 'send' ? 'send' : 'loading' }); setAttempt((n) => n + 1); }}>{t('retry')}</Button></>}
      </div>
    </Sheet>
  );
}

function Address({ link }: { link: Link }) {
  const t = useTranslations(), lang = useLocale(), url = linkTo('duo', lang, writeLink(link)), [copied, setCopied] = useState(false), sharing = 'share' in navigator && matchMedia('(pointer: coarse)').matches;
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(false), 2500); return () => clearTimeout(id); }, [copied]);
  const take = (e: React.MouseEvent<HTMLElement>) => void copy(url, e.currentTarget.closest('dialog') ?? document.body).then(() => setCopied(true));
  return (
    <>
      <p className="field address">{url.replace(/^https?:\/\//, '')}</p>
      <div className="two-buttons">
        {sharing && <Button onClick={() => void navigator.share({ text: t('apartMessage'), url }).catch(() => {})}>{t('apartSend')}</Button>}
        <Button variant={sharing ? 'secondary' : 'primary'} onClick={take}>{copied ? <Check aria-hidden size={18} strokeWidth={2} /> : <Copy aria-hidden size={18} strokeWidth={1.75} />}{t(copied ? 'copied' : 'copyLink')}</Button>
      </div>
    </>
  );
}

/** The first two photos of the link, developed: a half and an empty place, or the two joined. */
function Preview({ got }: { got: Opened }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current!.replaceChildren(...got.images.slice(0, 2).map((im) => { const c = document.createElement('canvas'); printPhoto(newPhoto(got.state === 'complete' ? im : joinHalves(im, null, got.packet.side)), setting(got.packet.film), 440, 330, c); return c; })); }, [got]);
  return <div ref={box} aria-hidden className="distance-preview" />;
}
