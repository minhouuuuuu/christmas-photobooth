'use client';
import { cropStyle } from '@/lib/crop';
import { useState } from 'react';
import { homeBackground, useBackgrounds } from '@/lib/backgrounds';
import type { PaintingId } from '@/lib/paintings';
import { usePreferences } from '@/lib/preferences';
import { Grain } from './Grain';
import { Painting } from './Painting';

/** The person's own image, in place of a painting. */
/* eslint-disable @next/next/no-img-element -- local blob */
export function ImportedBackground({ url, className = '' }: { url: string; className?: string }) { const p = useBackgrounds((s) => s.placement); return <div className={`absolute inset-0 overflow-hidden ${className}`}><img src={url} alt="" className="h-full w-full object-cover" style={cropStyle(p)} /></div>; }

/** A full-frame backdrop with its grain, for the scenes after the booth. The one chosen on the home screen, or else the painting meant for the scene. */
export function Backdrop({ id, children }: { id: PaintingId; children: React.ReactNode }) {
  const { painting, chosen } = usePreferences(), own = useBackgrounds(homeBackground);
  // during an animated transition, the browser already crossfades the two screens
  const [direction] = useState(() => document.documentElement.dataset.direction);
  return <section className={`absolute inset-0 ${direction ? '' : 'painting-fade'}`}>{own ? <ImportedBackground url={own.url} /> : <Painting id={chosen ? painting : id} />}<Grain /><div className="scene absolute inset-0">{children}</div></section>;
}
