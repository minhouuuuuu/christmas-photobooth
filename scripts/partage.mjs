// Image montrée quand on colle l'adresse du site dans une messagerie : l'accueil, sans boutons, en 1200 × 630. Serveur sur :3217
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const n = await chromium.launch(), p = await n.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await p.goto('http://localhost:3217'); await p.getByRole('button', { name: 'Vào chụp' }).waitFor(); await p.locator('.prelude').waitFor({ state: 'detached' }); await p.addStyleTag({ content: 'button, footer, select, .etiquette { visibility: hidden !important; }' }); await p.waitForTimeout(1500);
await sharp(await p.screenshot()).resize({ width: 1200 }).jpeg({ quality: 86, mozjpeg: true }).toFile('src/app/opengraph-image.jpg'); await n.close();
