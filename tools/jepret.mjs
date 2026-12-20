// Memotret halaman dev: node tools/jepret.mjs <url> <keluaran.png> [lebar] [tinggi] [dpr] [tunggu ms]
// Author : Zainul - Engineer PT. Elmecon Multikencana
import { buka } from './browser.mjs';
const [url, keluar, w = 1200, h = 500, d = 1.5, t = 1200] = process.argv.slice(2);
const b = await buka(['--use-angle=d3d11', '--ignore-gpu-blocklist']), p = await b.newPage();
p.on('console', (m) => { if (['error', 'warn'].includes(m.type())) console.log(m.type(), m.text().slice(0, 900)); }); p.on('pageerror', (e) => console.log('galat', e.message.slice(0, 600)));
await p.setViewport({ width: +w, height: +h, deviceScaleFactor: +d });
await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => document.title === 'siap' || document.documentElement.dataset.siap === '1', { timeout: 20000 }).catch(() => console.log('belum siap'));
await new Promise((r) => setTimeout(r, +t)); await p.screenshot({ path: keluar }); await b.close();
