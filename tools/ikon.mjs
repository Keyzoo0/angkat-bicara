// Memotret ikon aplikasi, gambar pratinjau tautan, dan gambar README langsung dari game.
// Pakai: node tools/ikon.mjs [ikon|docs]   (server dev harus jalan)
// Author : Zainul - Engineer PT. Elmecon Multikencana
import fs from 'node:fs';
import { buka, tutup } from './browser.mjs';
const apa = process.argv[2] ?? 'semua', D = 'http://localhost:8092/', tidur = (ms) => new Promise((r) => setTimeout(r, ms)), b = await buka(['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']), p = await b.newPage();
p.on('pageerror', (e) => console.log('galat', String(e).slice(0, 400))); fs.mkdirSync('public/ikon', { recursive: true }); fs.mkdirSync('docs', { recursive: true });
if (apa !== 'docs') for (const [tinggi, tengah, ...jadi] of [[1.62, 0.44, ['ikon-192', 192], ['ikon-512', 512]], [2.1, 0.42, ['ikon-maskable-512', 512]]]) { // difoto tiga kali lebih besar lalu dikecilkan supaya bulunya halus
  await p.setViewport({ width: 512, height: 512, deviceScaleFactor: 3 }); await p.goto(`${D}tools/lihat.html?siapa=suci&diam&dpr=3&bulu=1&latar=77c5c0&putar=-16&mulut=.42&kelopak=-.9&tinggi=${tinggi}&tengah=${tengah}`, { waitUntil: 'load' }); await p.waitForFunction(() => document.title === 'siap', { timeout: 30000 }); await tidur(1200); const foto = await p.screenshot({ encoding: 'base64' });
  for (const [nama, sisi] of jadi) { await p.goto('about:blank'); await p.setViewport({ width: sisi, height: sisi, deviceScaleFactor: 1 }); await p.setContent(`<style>body{margin:0}img{width:100vw;display:block}</style><img src="data:image/png;base64,${foto}">`); await tidur(300); await p.screenshot({ path: `public/ikon/${nama}.png` }); }
}
const mulai = async (w, h, d) => { await p.setViewport({ width: w, height: h, deviceScaleFactor: d }); await p.goto(`${D}#uji`, { waitUntil: 'load' }); await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => document.documentElement.dataset.siap === '1', { timeout: 40000 }); await p.evaluate(() => { __uji.data.kenal.push('p-benar', 'p-salah', 'p-lantur', 'p-opini', 'p-data', 'p-serang', 'napas', 'sembunyi', 'kosong', 'serang', 'ribut', 'bel', 'separuh', 'basi'); }); };
if (apa !== 'docs') { await mulai(1200, 630, 1); await tidur(1500); await p.screenshot({ path: 'public/ikon/pratinjau.jpg', type: 'jpeg', quality: 84 }); }
/** Menunggu sampai beberapa papan selesai ditulis, lalu memotret. */
const main = async (no, papan, f) => {
  await p.evaluate((n) => __uji.kePembuka(n), no); await tidur(300); await p.evaluate(() => __uji.masuk()); if (no === 11 || no === 12) await p.evaluate(() => { __uji.pg.gerah = 0; });
  for (let i = 0; i < 90; i++) { await tidur(250); const n = await p.evaluate(() => { const s = __uji.diskusi?.sim; if (!s) return 0; const o = s.orang.find((x) => x.mode === 'sembunyi'); if (o && s.sisa < s.level.waktu - 3) __uji.diskusi.sentuhOrang(o.siapa); return s.orang.filter((x) => x.tanda?.fase === 'siap').length; }); if (n >= papan) break; }
  await tidur(350); await p.screenshot({ path: f, type: 'webp', quality: 82 });
};
if (apa !== 'ikon') {
  await mulai(800, 360, 2); await main(12, 2, 'docs/main.webp');
  const foto = []; for (const n of [3, 4, 8, 11]) { const f = `docs/_${n}.webp`; await main(n, 2, f); foto.push(fs.readFileSync(f).toString('base64')); fs.rmSync(f); }
  await p.goto('about:blank'); await p.setViewport({ width: 1600, height: 724, deviceScaleFactor: 1 }); await p.setContent(`<style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#2a211c}img{width:100%;display:block}</style>${foto.map((x) => `<img src="data:image/webp;base64,${x}">`).join('')}`); await tidur(400); await p.screenshot({ path: 'docs/rapat.webp', type: 'webp', quality: 80 });
}
await tutup(b); console.log('selesai'); process.exit(0);
