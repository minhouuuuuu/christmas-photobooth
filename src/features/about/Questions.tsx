'use client';
import { ChevronDown } from 'lucide-react';
import { useLocale } from 'next-intl';
import questions from '@/contenu/questions.json';
import type { Langue } from '@/lib/preferences';

export function Questions() {
  const langue = useLocale() as Langue;
  return <div className="questions">{questions[langue].map((x) => <details key={x.id} name="question"><summary>{x.q}<ChevronDown aria-hidden size={18} strokeWidth={1.75} /></summary><p>{x.r}</p></details>)}</div>;
}
