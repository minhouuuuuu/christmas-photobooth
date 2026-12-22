import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Bouton } from '@/components/Bouton';
import { Tableau } from '@/components/Tableau';
import { ORDRE } from '@/lib/paintings';

export const metadata: Metadata = { robots: { index: false } };
const TAILLES = [[360, 640], [390, 844], [768, 1024], [1024, 700], [1440, 900]];
const PHRASE = 'Thược dược ở Đà Lạt, trời đẹp lắm. Nắng ấm, gió nhẹ.';

export default function Controle() {
  if (process.env.VERCEL_ENV === 'production') notFound();
  return (
    <main className="space-y-10 bg-papier p-6">
      {(['principal', 'secondaire', 'discret', 'inverse'] as const).map((v) => (
        <section key={v} className={`flex flex-wrap gap-4 p-4 ${v === 'inverse' ? 'bg-dahlia' : ''}`}>
          <Bouton variante={v}>Vào chụp</Bouton>
          {(['survol', 'focus', 'appuye'] as const).map((e) => <Bouton key={e} variante={v} etat={e}>Vào chụp</Bouton>)}
          <Bouton variante={v} occupe>Vào chụp</Bouton>
          <Bouton variante={v} disabled>Vào chụp</Bouton>
        </section>
      ))}
      <section data-phrases>
        {['--f-titre', '--f-ui', '--f-enseigne', '--f-tampon'].map((f) => [16, 28, 40].map((s) => <p key={f + s} style={{ fontFamily: `var(${f})`, fontSize: s, lineHeight: 1.4 }}>{PHRASE}</p>))}
      </section>
      {ORDRE.map((id) => (
        <section key={id} className="flex items-start gap-4 overflow-x-auto">
          {TAILLES.map(([w, h]) => <div key={w} className="relative shrink-0" style={{ width: w / 3, height: h / 3 }}><Tableau id={id} mobile={w < 600} /></div>)}
        </section>
      ))}
    </main>
  );
}
