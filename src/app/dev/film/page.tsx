import { notFound } from 'next/navigation';
import { FilmCheck } from './FilmCheck';

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound();
  return <FilmCheck />;
}
