'use client';
import { useEffect, useRef } from 'react';
import { blur, srcset, source, PAINTINGS, type PaintingId } from '@/lib/paintings';

/** The painting, full frame. Never blurred or veiled: it is a painting, not wallpaper. */
export function Painting({ id, mobile = false, className = '', onReady }: { id: PaintingId; mobile?: boolean; className?: string; /** The image is loaded and decoded, or will never come. */ onReady?: () => void }) {
  const t = PAINTINGS[id], image = useRef<HTMLImageElement>(null);
  useEffect(() => { if (onReady) image.current!.decode().then(onReady, onReady); }, [onReady]);
  return (
    <picture className={`absolute inset-0 block overflow-hidden ${className}`}>
      <source type="image/avif" srcSet={srcset(id, 'avif')} sizes="100vw" />
      <source type="image/webp" srcSet={srcset(id, 'webp')} sizes="100vw" />
      <img
        ref={image} src={source(id, 1600, 'webp')} alt={`${t.artist}, ${t.title}`} fetchPriority="high" decoding="async"
        className={`painting h-full w-full object-cover ${mobile ? 'painting-mobile' : ''}`}
        style={{ '--pos-mobile': t.mobile, '--pos-desktop': t.desktop, backgroundImage: `url(${blur(id)})`, backgroundSize: 'cover' } as React.CSSProperties}
      />
    </picture>
  );
}
