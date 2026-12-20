// Menjalankan langkah-langkah di satu halaman lalu memotret tiap langkah.
// Pakai: node tools/rekam.mjs <folder> <lebar>x<tinggi>x<dpr> "<nama>|<tunggu ms>|<kode js>" ...
// Author : Zainul - Engineer PT. Elmecon Multikencana
import fs from 'node:fs';
import { alamat, buka, tutup } from './browser.mjs';
const [, , out, ukuran, ...langkah] = process.argv, [w, h, d] = ukuran.split('x').map(Number); fs.mkdirSync(out, { recursive: true });
const b = await buka(['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']), p = await b.newPage(), url = await alamat();
p.on('console', (m) => { if (['error', 'warn'].includes(m.type())) console.log(m.type(), m.text().slice(0, 700), m.location()?.url ?? ''); }); p.on('pageerror', (e) => console.log('galat', String(e.stack ?? e).slice(0, 900)));
await p.setViewport({ width: w, height: h, deviceScaleFactor: d || 1 }); await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => document.documentElement.dataset.siap === '1', { timeout: 25000 });
for (const l of langkah) { const [nama, t, ...kode] = l.split('|'); if (kode.length) { const r = await p.evaluate(`(async()=>{${kode.join('|')}})()`).catch((e) => `galat: ${e.message}`); if (r !== undefined) console.log(nama, JSON.stringify(r)); } await new Promise((r) => setTimeout(r, Number(t))); if (nama && !nama.startsWith('-')) await p.screenshot({ path: `${out}/${nama}.png` }); }
await tutup(b); process.exit(0);
