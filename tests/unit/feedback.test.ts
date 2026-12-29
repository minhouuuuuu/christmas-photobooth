import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Feedback, letter, limiter, NOTE_MAX } from '@/lib/feedback';

const valid: Feedback = { note: 'Dễ thương lắm', mood: 'love', contact: '', lang: 'vi', site: '' };

describe('what the form can send', () => {
  it('a note or a mood is enough, nothing at all is refused', () => { expect(Feedback.safeParse({ ...valid, mood: null }).success).toBe(true); expect(Feedback.safeParse({ ...valid, note: '' }).success).toBe(true); expect(Feedback.safeParse({ ...valid, note: '  ', mood: null }).success).toBe(false); });
  it('refuses an extra field, an overlong text, a contact on two lines', () => { for (const x of [{ ...valid, photo: 'data:' }, { ...valid, note: 'a'.repeat(NOTE_MAX + 1) }, { ...valid, contact: 'a@b.fr\nBcc: x@y.fr' }]) expect(Feedback.safeParse(x).success).toBe(false); });
});
it('the letter is plain text, and replies to a real address only', () => {
  const l = letter({ ...valid, note: '<b>hi</b>', contact: 'linh@example.com' }); expect(l).not.toHaveProperty('html'); expect(l.text).toContain('<b>hi</b>'); expect(l.reply_to).toBe('linh@example.com');
  expect(letter({ ...valid, contact: '@linh.hn' })).not.toHaveProperty('reply_to'); expect(letter({ ...valid, contact: '@linh.hn' }).text).toContain('@linh.hn');
});
it('the limiter blocks past the threshold, per person, then lets go', () => {
  const allow = limiter(2, 1000); expect([allow('a', 0), allow('a', 1), allow('a', 2), allow('b', 2)]).toEqual([true, true, false, true]); expect(allow('a', 1500)).toBe(true);
});

describe('the route', () => {
  const sending = vi.fn<(...a: unknown[]) => Promise<Response>>(async () => new Response('{}')); let POST: (r: Request) => Promise<Response>;
  const ask = (body: unknown, extra: Record<string, string> = {}) => POST(new Request('http://site.test/api/feedback', { method: 'POST', headers: { host: 'site.test', origin: 'http://site.test', 'x-forwarded-for': '1.1.1.1', ...extra }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
  beforeEach(async () => { vi.resetModules(); sending.mockClear(); sending.mockImplementation(async () => new Response('{}')); vi.stubGlobal('fetch', sending); vi.stubEnv('RESEND_API_KEY', 'test-key'); vi.stubEnv('FEEDBACK_EMAIL', 'author@example.com'); ({ POST } = await import('@/app/api/feedback/route')); });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('passes feedback on to the author, and the response does not show their address', async () => {
    const r = await ask(valid); expect(r.status).toBe(200); expect(await r.text()).not.toContain('author@'); expect(sending).toHaveBeenCalledOnce();
    const [url, o] = sending.mock.calls[0] as [string, RequestInit]; expect(url).toBe('https://api.resend.com/emails'); expect(JSON.parse(o.body as string)).toMatchObject({ to: ['author@example.com'], text: expect.stringContaining('Dễ thương lắm') });
  });
  it('without configuration: 503, and nothing sent', async () => { vi.stubEnv('FEEDBACK_EMAIL', ''); vi.stubEnv('AVIS_EMAIL', ''); expect((await ask(valid)).status).toBe(503); expect(sending).not.toHaveBeenCalled(); });
  it('the former variable name still works', async () => { vi.stubEnv('FEEDBACK_EMAIL', ''); vi.stubEnv('AVIS_EMAIL', 'former@example.com'); expect((await ask(valid)).status).toBe(200); expect(JSON.parse((sending.mock.calls[0][1] as RequestInit).body as string).to).toEqual(['former@example.com']); });
  it('refuses another site, and a body that is unreadable, too long or invalid', async () => {
    expect((await ask(valid, { origin: 'http://elsewhere.test' })).status).toBe(403); expect((await ask('{')).status).toBe(400); expect((await ask('x'.repeat(9000))).status).toBe(413); expect((await ask({ ...valid, lang: 'de' })).status).toBe(400); expect(sending).not.toHaveBeenCalled();
  });
  it('a bot gets “ok” and nothing is sent', async () => { expect((await ask({ ...valid, site: 'http://spam.test' })).status).toBe(200); expect(sending).not.toHaveBeenCalled(); });
  it('five messages per hour and per address', async () => { const l = []; for (let i = 0; i < 6; i++) l.push((await ask(valid)).status); expect(l).toEqual([200, 200, 200, 200, 200, 429]); expect((await ask(valid, { 'x-forwarded-for': '2.2.2.2' })).status).toBe(200); });
  it('a Resend outage shows', async () => { sending.mockImplementation(async () => new Response('', { status: 500 })); expect((await ask(valid)).status).toBe(502); sending.mockImplementation(async () => { throw new Error('network'); }); expect((await ask(valid)).status).toBe(502); });
});
