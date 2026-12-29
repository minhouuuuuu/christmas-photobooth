// Images shown when a link of the site is pasted in a messaging app, at 1200 × 630, in public/share. Server on :3217. Look at them afterwards.
// The site: the home screen, without buttons. A gift: the same booth, addressed to the reader and tied with a ribbon. A photo for two: a strip where one half is missing.
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

const URL = 'http://localhost:3217', SIGNS = { vi: 'Photobooth của bạn', fr: 'Photobooth pour toi', en: 'Your Photobooth' };
await mkdir('public/share', { recursive: true });
const n = await chromium.launch(), page = async () => { const p = await n.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, extraHTTPHeaders: { 'x-vercel-ip-country': 'VN' } }); p.setDefaultTimeout(20_000); return p; };
const save = async (p, name) => sharp(await p.screenshot()).resize({ width: 1200 }).jpeg({ quality: 86, mozjpeg: true }).toFile(`public/share/${name}.jpg`);

async function booth(name, sign) {
  const p = await page();
  // the sign is painted on a canvas: its text is swapped when it is measured and when it is drawn
  if (sign) await p.addInitScript((to) => { for (const f of ['measureText', 'fillText', 'strokeText']) { const own = CanvasRenderingContext2D.prototype[f]; CanvasRenderingContext2D.prototype[f] = function (t, ...r) { return own.call(this, /Photobooth$/.test(t) ? to : t, ...r); }; } }, sign);
  await p.goto(URL); await p.getByRole('button', { name: 'Vào chụp' }).waitFor(); await p.locator('.prelude').waitFor({ state: 'detached' });
  await p.addStyleTag({ content: 'button, footer, select, .tag { visibility: hidden !important; }' });
  if (sign) await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 1200 630" style="position:fixed;inset:0;z-index:99;filter:drop-shadow(0 5px 6px #1a0c0699)">
    <defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#F6DC8E"/><stop offset=".5" stop-color="#D9A93F"/><stop offset="1" stop-color="#B9822A"/></linearGradient><linearGradient id="h"><stop stop-color="#C08A2E"/><stop offset=".45" stop-color="#F3D582"/><stop offset="1" stop-color="#C08A2E"/></linearGradient></defs>
    <rect x="667" y="345" width="361" height="30" fill="url(#g)"/><rect x="832" y="187" width="30" height="389" fill="url(#h)"/>
    <g stroke="#A8762A" stroke-width="1.5" fill="url(#g)"><path d="M840 366 C822 400 800 430 776 462 L798 460 L808 480 C832 446 850 408 856 372Z"/><path d="M854 366 C872 400 894 430 918 462 L896 460 L886 480 C862 446 844 408 838 372Z"/>
    <path d="M847 360 C810 298 748 292 744 332 C740 384 806 392 847 360Z"/><path d="M847 360 C884 298 946 292 950 332 C954 384 888 392 847 360Z"/></g>
    <g fill="#9C6B20"><path d="M836 358 C808 324 772 316 770 337 C770 362 808 370 836 358Z"/><path d="M858 358 C886 324 922 316 924 337 C924 362 886 370 858 358Z"/></g><rect x="829" y="341" width="36" height="38" rx="9" fill="url(#h)" stroke="#A8762A" stroke-width="1.5"/></svg>`));
  await p.waitForTimeout(1500); await save(p, name); await p.close();
}
async function duo() {
  const p = await page(), uri = async (f) => `data:image/webp;base64,${(await readFile(f)).toString('base64')}`;
  const cell = async (who, tint) => `<div class="cell"><div class="half" style="background:${tint}"><img src="${await uri(`public/paintings/prelude/${who}.webp`)}"></div><div class="half empty"><svg viewBox="0 0 100 150"><ellipse cx="50" cy="63" rx="19" ry="23.5"/><ellipse cx="50" cy="153" rx="40" ry="54"/></svg></div></div>`;
  await p.setContent(`<style>body{margin:0;height:630px;overflow:hidden;background:url(${await uri('public/paintings/opt/bg-15-1600.webp')}) center 20%/cover}
    .strip{position:absolute;left:50%;top:50%;width:520px;padding:26px;box-sizing:border-box;background:#FBF6E9;display:grid;gap:22px;transform:translate(-50%,-50%) rotate(-5deg);box-shadow:0 24px 50px #1a120899,0 2px 5px #1a120866}
    .cell{display:grid;grid-template-columns:1fr 1fr;height:351px}.half{overflow:hidden;position:relative}.half img{position:absolute;bottom:0;left:50%;height:96%;transform:translateX(-50%)}
    .empty{background:#D9D2C1;outline:4px dashed #8E2C22;outline-offset:-12px}.empty svg{width:100%;height:100%;fill:#BDB49E}</style>
    <div class="strip">${(await Promise.all([['eleonore', '#2F4634'], ['toque', '#34506A'], ['veil', '#8E2C22']].map((c) => cell(...c)))).join('')}</div>`);
  await p.waitForTimeout(500); await save(p, 'duo'); await p.close();
}
await Promise.all([booth('site'), ...Object.entries(SIGNS).map(([lang, sign]) => booth(`gift-${lang}`, sign)), duo()]); await n.close();
