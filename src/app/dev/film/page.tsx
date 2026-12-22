import { notFound } from 'next/navigation';
import { ControleFilm } from './ControleFilm';

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound();
  return <ControleFilm />;
}
