import { Feedback, letter, limiter } from '@/lib/feedback';

// Receives feedback and passes it on to the author by email, through Resend. Nothing is stored or written to the logs.
// The author's address and the key stay in the environment variables: FEEDBACK_EMAIL and RESEND_API_KEY.
const allow = limiter(5, 60 * 60 * 1000);
const refuse = (status: number) => Response.json({ ok: false }, { status });

export async function POST(req: Request) {
  const key = process.env.RESEND_API_KEY, recipient = process.env.FEEDBACK_EMAIL || process.env.AVIS_EMAIL;      // AVIS_*: former names, still read where they are already set
  if (!key || !recipient) return refuse(503);
  const origin = req.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== req.headers.get('host')) return refuse(403);      // only from the site
  const raw = await req.text(); if (raw.length > 8000) return refuse(413);
  let got: unknown; try { got = JSON.parse(raw); } catch { return refuse(400); }
  const feedback = Feedback.safeParse(got); if (!feedback.success) return refuse(400);
  if (feedback.data.site) return Response.json({ ok: true });                    // bot: we do not tell it that it failed
  if (!allow(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) return refuse(429);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ from: process.env.FEEDBACK_SENDER || process.env.AVIS_EXPEDITEUR || 'Photobooth <onboarding@resend.dev>', to: [recipient], ...letter(feedback.data) }),
    });
    return r.ok ? Response.json({ ok: true }) : refuse(502);
  } catch { return refuse(502); }
}
