import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('l’extrait est calé sur le morceau d’origine', async ({ page }) => {
  const { debut, source } = JSON.parse(readFileSync('src/lib/audio/carte.json', 'utf8')) as { debut: number; source: string };
  await page.goto('/dev/film');
  const d = await page.evaluate(async ([debut, source]) => {
    const lire = async (u: string) => { const r = await fetch(u); return r.ok ? new OfflineAudioContext(1, 1, 22050).decodeAudioData(await r.arrayBuffer()) : null; };
    const [e, m] = await Promise.all([lire('/audio/excerpt.m4a'), lire(`/audio/${source}`)]); if (!e || !m) return null;
    const a = e.getChannelData(0), b = m.getChannelData(0), t0 = Math.round(debut * 22050), n = 22050; let best = -1, dec = 0;
    for (let k = -2200; k <= 2200; k += 2) { let s = 0, x = 0, y = 0; for (let i = 0; i < n; i += 3) { const u = a[i + 44100], v = b[t0 + i + 44100 + k]; s += u * v; x += u * u; y += v * v; } const c = s / Math.sqrt(x * y); if (c > best) { best = c; dec = k; } }
    return { ms: (dec / 22050) * 1000, correlation: best };
  }, [debut, source] as const);
  test.skip(d === null, 'musique personnelle absente (hors de Git)');
  console.log(d); expect(d!.correlation).toBeGreaterThan(0.8); expect(Math.abs(d!.ms)).toBeLessThan(15);
});
