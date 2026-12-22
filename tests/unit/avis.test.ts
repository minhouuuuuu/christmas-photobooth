import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Avis, lettre, limiteur, MOT_MAX } from '@/lib/avis';

const bon: Avis = { mot: 'Dễ thương lắm', humeur: 'love', contact: '', langue: 'vi', site: '' };

describe('ce que le formulaire peut envoyer', () => {
  it('un mot ou une humeur suffit, rien du tout est refusé', () => { expect(Avis.safeParse({ ...bon, humeur: null }).success).toBe(true); expect(Avis.safeParse({ ...bon, mot: '' }).success).toBe(true); expect(Avis.safeParse({ ...bon, mot: '  ', humeur: null }).success).toBe(false); });
  it('refuse un champ en plus, un texte trop long, un contact sur deux lignes', () => { for (const x of [{ ...bon, photo: 'data:' }, { ...bon, mot: 'a'.repeat(MOT_MAX + 1) }, { ...bon, contact: 'a@b.fr\nBcc: x@y.fr' }]) expect(Avis.safeParse(x).success).toBe(false); });
});
it('la lettre est en texte brut, et répond à une vraie adresse seulement', () => {
  const l = lettre({ ...bon, mot: '<b>hi</b>', contact: 'linh@example.com' }); expect(l).not.toHaveProperty('html'); expect(l.text).toContain('<b>hi</b>'); expect(l.reply_to).toBe('linh@example.com');
  expect(lettre({ ...bon, contact: '@linh.hn' })).not.toHaveProperty('reply_to'); expect(lettre({ ...bon, contact: '@linh.hn' }).text).toContain('@linh.hn');
});
it('le limiteur bloque au-delà du seuil, par personne, puis relâche', () => {
  const passe = limiteur(2, 1000); expect([passe('a', 0), passe('a', 1), passe('a', 2), passe('b', 2)]).toEqual([true, true, false, true]); expect(passe('a', 1500)).toBe(true);
});

describe('la route', () => {
  const envoi = vi.fn<(...a: unknown[]) => Promise<Response>>(async () => new Response('{}')); let POST: (r: Request) => Promise<Response>;
  const demande = (corps: unknown, en: Record<string, string> = {}) => POST(new Request('http://site.test/api/avis', { method: 'POST', headers: { host: 'site.test', origin: 'http://site.test', 'x-forwarded-for': '1.1.1.1', ...en }, body: typeof corps === 'string' ? corps : JSON.stringify(corps) }));
  beforeEach(async () => { vi.resetModules(); envoi.mockClear(); envoi.mockImplementation(async () => new Response('{}')); vi.stubGlobal('fetch', envoi); vi.stubEnv('RESEND_API_KEY', 'cle-test'); vi.stubEnv('AVIS_EMAIL', 'auteur@example.com'); ({ POST } = await import('@/app/api/avis/route')); });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('transmet un avis à l’auteur, et la réponse ne montre pas son adresse', async () => {
    const r = await demande(bon); expect(r.status).toBe(200); expect(await r.text()).not.toContain('auteur@'); expect(envoi).toHaveBeenCalledOnce();
    const [url, o] = envoi.mock.calls[0] as [string, RequestInit]; expect(url).toBe('https://api.resend.com/emails'); expect(JSON.parse(o.body as string)).toMatchObject({ to: ['auteur@example.com'], text: expect.stringContaining('Dễ thương lắm') });
  });
  it('sans réglage : 503, sans rien envoyer', async () => { vi.stubEnv('AVIS_EMAIL', ''); expect((await demande(bon)).status).toBe(503); expect(envoi).not.toHaveBeenCalled(); });
  it('refuse un autre site, un corps illisible, trop long ou invalide', async () => {
    expect((await demande(bon, { origin: 'http://ailleurs.test' })).status).toBe(403); expect((await demande('{')).status).toBe(400); expect((await demande('x'.repeat(9000))).status).toBe(413); expect((await demande({ ...bon, langue: 'de' })).status).toBe(400); expect(envoi).not.toHaveBeenCalled();
  });
  it('un robot reçoit « ok » et rien ne part', async () => { expect((await demande({ ...bon, site: 'http://spam.test' })).status).toBe(200); expect(envoi).not.toHaveBeenCalled(); });
  it('cinq avis par heure et par adresse', async () => { const l = []; for (let i = 0; i < 6; i++) l.push((await demande(bon)).status); expect(l).toEqual([200, 200, 200, 200, 200, 429]); expect((await demande(bon, { 'x-forwarded-for': '2.2.2.2' })).status).toBe(200); });
  it('une panne de Resend se voit', async () => { envoi.mockImplementation(async () => new Response('', { status: 500 })); expect((await demande(bon)).status).toBe(502); envoi.mockImplementation(async () => { throw new Error('réseau'); }); expect((await demande(bon)).status).toBe(502); });
});
