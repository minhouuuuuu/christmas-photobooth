import { limiter } from '@/lib/feedback';
import { storeReady, write, exists, read } from '@/lib/distance/store';
import { isValidId } from '@/lib/distance/link';
import { WEIGHT_MAX, type Part } from '@/lib/distance/packet';

// Keeps photos encrypted on the device, for as long as it takes to collect them. The key stays in the link: only bytes are seen here. Nothing is written to the logs.
type Ctx = { params: Promise<{ id: string; part: string }> };
const refuse = (status: number) => new Response(null, { status, headers: { 'cache-control': 'no-store' } }), allow = limiter(20, 60 * 60 * 1000);
async function spot({ params }: Ctx) { const { id, part } = await params; return isValidId(id) && (part === 'a' || part === 'b') ? { id, part: part as Part } : null; }

export async function PUT(req: Request, ctx: Ctx) {
  const l = await spot(ctx); if (!l) return refuse(404); if (!storeReady()) return refuse(503);
  const origin = req.headers.get('origin'); if (!origin || !URL.canParse(origin) || new URL(origin).host !== req.headers.get('host')) return refuse(403);      // only from the site
  if (Number(req.headers.get('content-length') ?? 0) > WEIGHT_MAX) return refuse(413); if (!allow(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) return refuse(429);
  const bytes = Buffer.from(await req.arrayBuffer()); if (bytes.length > WEIGHT_MAX) return refuse(413); if (bytes.length < 1000) return refuse(400);
  try { if (l.part === 'b' && !(await exists(l.id, 'a'))) return refuse(404); return refuse((await write(l.id, l.part, bytes)) ? 204 : 409); } catch { return refuse(502); }
}
export async function GET(_: Request, ctx: Ctx) {
  const l = await spot(ctx); if (!l) return refuse(404); if (!storeReady()) return refuse(503);
  try { const o = await read(l.id, l.part); return o ? new Response(o, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } }) : refuse(404); } catch { return refuse(502); }
}
export async function HEAD(_: Request, ctx: Ctx) {
  const l = await spot(ctx); if (!l) return refuse(404); if (!storeReady()) return refuse(503);
  try { return refuse((await exists(l.id, l.part)) ? 200 : 404); } catch { return refuse(502); }
}
