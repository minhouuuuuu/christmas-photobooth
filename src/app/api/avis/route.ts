import { Avis, lettre, limiteur } from '@/lib/avis';

// Reçoit un avis et le transmet par courriel à l'auteur, via Resend. Rien n'est enregistré ni écrit dans les journaux.
// L'adresse de l'auteur et la clé restent dans les variables d'environnement : AVIS_EMAIL et RESEND_API_KEY.
const passe = limiteur(5, 60 * 60 * 1000);
const refus = (status: number) => Response.json({ ok: false }, { status });

export async function POST(req: Request) {
  const cle = process.env.RESEND_API_KEY, pour = process.env.AVIS_EMAIL;
  if (!cle || !pour) return refus(503);
  const origine = req.headers.get('origin');
  if (!origine || !URL.canParse(origine) || new URL(origine).host !== req.headers.get('host')) return refus(403);      // seulement depuis le site
  const brut = await req.text(); if (brut.length > 8000) return refus(413);
  let lu: unknown; try { lu = JSON.parse(brut); } catch { return refus(400); }
  const avis = Avis.safeParse(lu); if (!avis.success) return refus(400);
  if (avis.data.site) return Response.json({ ok: true });                    // robot : on ne lui dit pas qu'il a échoué
  if (!passe(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'inconnu')) return refus(429);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { authorization: `Bearer ${cle}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ from: process.env.AVIS_EXPEDITEUR || 'Christmas Photobooth <onboarding@resend.dev>', to: [pour], ...lettre(avis.data) }),
    });
    return r.ok ? Response.json({ ok: true }) : refus(502);
  } catch { return refus(502); }
}
