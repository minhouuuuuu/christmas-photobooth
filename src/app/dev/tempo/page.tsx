import { notFound } from 'next/navigation';
import { ReglageTempo } from './ReglageTempo';

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound();
  return <ReglageTempo />;
}
