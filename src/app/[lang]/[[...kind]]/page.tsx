import type { Metadata } from 'next';
import { Experience } from '@/features/Experience';
import { LANGS, type Lang } from '@/lib/i18n/langs';
import { KINDS, type Kind } from '@/lib/links';
import { preview } from '@/lib/previews';

type Props = { params: Promise<{ lang: string; kind?: string[] }> };

// The same booth as at the root. These addresses exist for the preview of a link, one per kind and per language.
export const dynamicParams = false;
export const generateStaticParams = () => LANGS.flatMap((lang) => KINDS.map((k) => ({ lang, kind: k === 'site' ? [] : [k] })));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { lang, kind } = await params; return preview((kind?.[0] ?? 'site') as Kind, lang as Lang); }
export default function Page() { return <Experience />; }
