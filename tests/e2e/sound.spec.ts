import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('the excerpt is aligned with the original song', async ({ page }) => {
  const { start, source } = JSON.parse(readFileSync('src/lib/audio/tempo-map.json', 'utf8')) as { start: number; source: string };
  await page.goto('/dev/film');
  const d = await page.evaluate(async ([start, source]) => {
    const read = async (u: string) => { const r = await fetch(u); return r.ok ? new OfflineAudioContext(1, 1, 22050).decodeAudioData(await r.arrayBuffer()) : null; };
    const [e, m] = await Promise.all([read('/audio/excerpt.m4a'), read(`/audio/${source}`)]); if (!e || !m) return null;
    const a = e.getChannelData(0), b = m.getChannelData(0), t0 = Math.round(start * 22050), n = 22050; let best = -1, offset = 0;
    for (let k = -2200; k <= 2200; k += 2) { let s = 0, x = 0, y = 0; for (let i = 0; i < n; i += 3) { const u = a[i + 44100], v = b[t0 + i + 44100 + k]; s += u * v; x += u * u; y += v * v; } const c = s / Math.sqrt(x * y); if (c > best) { best = c; offset = k; } }
    return { ms: (offset / 22050) * 1000, correlation: best };
  }, [start, source] as const);
  test.skip(d === null, 'personal music missing (kept out of Git)');
  console.log(d); expect(d!.correlation).toBeGreaterThan(0.8); expect(Math.abs(d!.ms)).toBeLessThan(15);
});
