'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import type { Photo } from '@/lib/film/film';
import { shareable } from '@/lib/save';
import type { Scene } from '@/lib/scene/schema';
import { useStudio } from '@/lib/studio';
import { build, sibling, useImage } from './images';

// Bare addresses: no photo, no text, no gift link in them. The person pastes the image, once there.
/** Each use has its format, and the places where it exists on a computer. `null`: the format chosen on screen. */
export const USAGES = [
  { id: 'story', name: 'shareStory', canvas: '9:16', networks: [['Facebook', 'https://www.facebook.com/stories/create']] },
  { id: 'message', name: 'shareMessage', canvas: null, networks: [['Instagram', 'https://www.instagram.com/direct/inbox/'], ['Messenger', 'https://www.facebook.com/messages/'], ['Zalo', 'https://chat.zalo.me/'], ['WhatsApp', 'https://web.whatsapp.com/']] },
  { id: 'post', name: 'sharePost', canvas: '4:5', networks: [['Facebook', 'https://www.facebook.com/'], ['Threads', 'https://www.threads.com/'], ['X', 'https://x.com/intent/post']] },
] as const;
type Usage = (typeof USAGES)[number];

/** Copies the image as PNG, the only format accepted everywhere, at the networks' display size. To be called inside the click. */
export async function copyImage(image: Blob) {
  const png = async () => {
    const b = await createImageBitmap(image), e = Math.min(1, 1080 / b.width), c = document.createElement('canvas'); c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
    return new Promise<Blob>((ok, fail) => c.toBlob((p) => (p ? ok(p) : fail(new Error('toBlob'))), 'image/png'));
  };
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);      // the promise is passed as it is: awaiting it first would let the gesture expire
}

type Props = { scene: Scene; photos: (Photo | null)[]; /** The back of the strips, if asked for. */ back: File[]; onSave: () => void; onFail: () => void; onClose: () => void };
/**
 * Story, message or post: one tap, and the image goes out in the right format. On a phone, the system sheet receives it, and the app is chosen there.
 * A site cannot itself open an app's story with the image in it: only apps are allowed to.
 */
export function Share({ scene: s, photos, back, onSave, onFail, onClose }: Props) {
  const t = useTranslations(), [targets] = useState(() => USAGES.map((u) => ({ u: u as Usage, scene: sibling(s, u.canvas ?? s.canvas) }))), [choice, setChoice] = useState<Usage | null>(null);
  const [copied, setCopied] = useState<'running' | 'done' | 'failed' | null>(null), [kept, setKept] = useState(false), [touchScreen] = useState(() => matchMedia('(pointer: coarse)').matches);
  useEffect(() => { void (async () => { for (const c of targets) await build(c.scene, photos).catch(() => {}); })(); }, [targets, photos]);

  async function send(f: File[]) { try { await navigator.share({ files: f }); useStudio.setState({ saved: true }); } catch (e) { if ((e as Error).name !== 'AbortError') onFail(); } }
  function choose(u: Usage, image: File) {
    const files = u.id === 'story' ? [image] : [image, ...back]; if (touchScreen && shareable(files)) { void send(files); return; }
    setChoice(u); setCopied('running'); copyImage(image).then(() => setCopied('done'), () => setCopied('failed'));
  }
  return (
    <Sheet title={t('share')} onClose={onClose}>
      <div className="share">{targets.map(({ u, scene }) => <Tile key={u.id} name={t(u.name)} scene={scene} photos={photos} active={choice === u} onPick={(f) => choose(u, f)} />)}</div>
      {choice ? <div key={choice.id} className="share-next">
        <p role="status">{t(copied === 'running' ? 'preparing' : copied === 'done' ? 'shareReady' : 'shareFailed')}</p>
        {copied === 'failed' && <Button onClick={() => { onSave(); setKept(true); }}>{t(kept ? 'saved' : 'save')}</Button>}
        <div className="share-networks">
          {choice.networks.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">{name}</a>)}
          {choice.id === 'post' && <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" onClick={onSave} className="btn btn-secondary">Instagram</a>}
        </div>
        {choice.id !== 'message' && <p className="note">{t(choice.id === 'post' ? 'shareInstagram' : 'shareStoryPhone')}</p>}
      </div> : <p className="share-next">{t(touchScreen ? 'sharePick' : 'shareChoose')}</p>}
    </Sheet>
  );
}

function Tile({ name, scene, photos, active, onPick }: { name: string; scene: Scene; photos: (Photo | null)[]; active: boolean; onPick: (f: File) => void }) {
  const image = useImage(scene, photos);
  return (
    <button type="button" className="share-tile" aria-pressed={active} disabled={!image} aria-busy={!image || undefined} onClick={() => image && onPick(image.file)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local blob */}
      <span className="share-image">{image ? <img src={image.url} alt="" /> : <span className="spinner" aria-hidden><i /></span>}</span>{name}
    </button>
  );
}
