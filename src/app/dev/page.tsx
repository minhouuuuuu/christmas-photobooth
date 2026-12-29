import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Button } from '@/components/Button';
import { Painting } from '@/components/Painting';
import { ORDER } from '@/lib/paintings';

export const metadata: Metadata = { robots: { index: false } };
const SIZES = [[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]];
const SENTENCE = 'Thược dược ở Đà Lạt, trời đẹp lắm. Nắng ấm, gió nhẹ.';

export default function Controls() {
  if (process.env.VERCEL_ENV === 'production') notFound();
  return (
    <main className="space-y-10 bg-paper p-6">
      {(['primary', 'secondary', 'quiet', 'inverse'] as const).map((v) => (
        <section key={v} className={`flex flex-wrap gap-4 p-4 ${v === 'inverse' ? 'bg-dahlia' : ''}`}>
          <Button variant={v}>Vào chụp</Button>
          {(['hover', 'focus', 'pressed'] as const).map((e) => <Button key={e} variant={v} state={e}>Vào chụp</Button>)}
          <Button variant={v} busy>Vào chụp</Button>
          <Button variant={v} disabled>Vào chụp</Button>
        </section>
      ))}
      <section data-lines>
        {[400, 500, 600].map((g) => [16, 28, 40].map((s) => <p key={`${g}-${s}`} style={{ fontWeight: g, fontSize: s, lineHeight: 1.4 }}>{SENTENCE}</p>))}
      </section>
      {ORDER.map((id) => (
        <section key={id} className="flex items-start gap-4 overflow-x-auto">
          {SIZES.map(([w, h]) => <div key={w} className="relative shrink-0" style={{ width: w / 3, height: h / 3 }}><Painting id={id} mobile={w < 600} /></div>)}
        </section>
      ))}
    </main>
  );
}
