import { limiteur } from '@/lib/avis';
import { depotPret, ecrire, existe, lire } from '@/lib/distance/depot';
import { idValable } from '@/lib/distance/lien';
import { POIDS_MAX, type Part } from '@/lib/distance/paquet';

// Garde des photos chiffrées sur l'appareil, le temps qu'on les récupère. La clé reste dans le lien : ici, on ne voit que des octets. Rien n'est écrit dans les journaux.
type Ctx = { params: Promise<{ id: string; part: string }> };
const refus = (status: number) => new Response(null, { status, headers: { 'cache-control': 'no-store' } }), passe = limiteur(20, 60 * 60 * 1000);
async function lieu({ params }: Ctx) { const { id, part } = await params; return idValable(id) && (part === 'a' || part === 'b') ? { id, part: part as Part } : null; }

export async function PUT(req: Request, ctx: Ctx) {
  const l = await lieu(ctx); if (!l) return refus(404); if (!depotPret()) return refus(503);
  const origine = req.headers.get('origin'); if (!origine || !URL.canParse(origine) || new URL(origine).host !== req.headers.get('host')) return refus(403);      // seulement depuis le site
  if (Number(req.headers.get('content-length') ?? 0) > POIDS_MAX) return refus(413); if (!passe(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'inconnu')) return refus(429);
  const octets = Buffer.from(await req.arrayBuffer()); if (octets.length > POIDS_MAX) return refus(413); if (octets.length < 1000) return refus(400);
  try { if (l.part === 'b' && !(await existe(l.id, 'a'))) return refus(404); return refus((await ecrire(l.id, l.part, octets)) ? 204 : 409); } catch { return refus(502); }
}
export async function GET(_: Request, ctx: Ctx) {
  const l = await lieu(ctx); if (!l) return refus(404); if (!depotPret()) return refus(503);
  try { const o = await lire(l.id, l.part); return o ? new Response(o, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } }) : refus(404); } catch { return refus(502); }
}
export async function HEAD(_: Request, ctx: Ctx) {
  const l = await lieu(ctx); if (!l) return refus(404); if (!depotPret()) return refus(503);
  try { return refus((await existe(l.id, l.part)) ? 200 : 404); } catch { return refus(502); }
}
