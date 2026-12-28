import { notFound } from 'next/navigation';
import { Catalogue } from './Catalogue';

export default function Page() { if (process.env.VERCEL_ENV === 'production') notFound(); return <Catalogue />; }
