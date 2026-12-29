import { notFound } from 'next/navigation';
import { TempoTuner } from './TempoTuner';

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound();
  return <TempoTuner />;
}
