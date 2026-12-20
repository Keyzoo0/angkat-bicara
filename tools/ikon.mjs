// Memotret ikon aplikasi, gambar pratinjau tautan, dan gambar README langsung dari game.
// Pakai: node tools/ikon.mjs [ikon|docs]   (server dev harus jalan)
// Author : Zainul - Engineer PT. Elmecon Multikencana
import fs from 'node:fs';
import { buka, tutup } from './browser.mjs';
const apa = process.argv[2] ?? 'semua', D = 'http://localhost:8092/', tidur = (ms) => new Promise((r) => setTimeout(r, ms)), b = await buka(['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']), p = await b.newPage();
p.on('pageerror', (e) => console.log('galat', String(e).slice(0, 400))); fs.mkdirSync('public/ikon', { recursive: true }); fs.mkdirSync('docs', { recursive: true });
if (apa !== 'docs') for (const [tinggi, tengah, ...jadi] of [[1.62, 0.44, ['ikon-192', 192], ['ikon-512', 512]], [2.1, 0.42, ['ikon-maskable-512', 512]]]) { // difoto tiga kali lebih besar lalu dikecilkan supaya bulunya halus
  await p.setViewport({ width: 512, height: 512, deviceScaleFactor: 3 }); await p.goto(`${D}tools/lihat.html?siapa=suci&diam&dpr=3&latar=77c5c0&putar=-16&mulut=.42&kelopak=-.9&tinggi=${tinggi}&tengah=${tengah}`, { waitUntil: 'load' }); await p.waitForFunction(() => document.title === 'siap', { timeout: 30000 }); await tidur(1200); const foto = await p.screenshot({ encoding: 'base64' });
  for (const [nama, sisi] of jadi) { await p.goto('about:blank'); await p.setViewport({ width: sisi, height: sisi, deviceScaleFactor: 1 }); await p.setContent(`<style>body{margin:0}img{width:100vw;display:block}</style><img src="data:image/png;base64,${foto}">`); await tidur(300); await p.screenshot({ path: `public/ikon/${nama}.png` }); }
}
const mulai = async (w, h, d) => { await p.setViewport({ width: w, height: h, deviceScaleFactor: d }); await p.goto(`${D}#uji`, { waitUntil: 'load' }); await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => document.documentElement.dataset.siap === '1', { timeout: 40000 }); await p.evaluate(() => { __uji.pg.setMutu(0); __uji.pg.setMutu = () => {}; __uji.data.kenal.push('p-benar', 'p-salah', 'p-lantur', 'p-opini', 'p-data', 'p-serang', 'napas', 'sembunyi', 'kosong', 'serang', 'ribut', 'bel', 'separuh', 'basi'); }); };
if (apa !== 'docs') { await mulai(1200, 630, 1); await tidur(1500); await p.screenshot({ path: 'public/ikon/pratinjau.jpg', type: 'jpeg', quality: 84 }); }
/** Memainkan beberapa papan dengan benar, menunggu papan berikutnya selesai ditulis, lalu memotret. */
const main = async (no, papan, f, isi = 0) => {
  await p.evaluate((n) => __uji.kePembuka(n), no); await tidur(300); await p.evaluate(() => __uji.masuk()); if (no === 11 || no === 12) await p.evaluate(() => { __uji.pg.gerah = 0; });
  for (let i = 0; i < 220; i++) {
    await tidur(250); const siap = await p.evaluate((papan, isi) => {
      const d = __uji.diskusi, m = d?.sim; if (!m) return false; const o = m.orang.find((x) => x.mode === 'sembunyi'); if (o && m.sisa < m.level.waktu - 3) d.sentuhOrang(o.siapa);
      const ada = m.orang.filter((x) => x.tanda?.fase === 'siap'); if (m.catatan.length >= isi) return ada.length >= papan;
      const KE = { benar: 'catat', data: 'catat', salah: 'luruskan', lantur: 'parkir', opini: 'tanya' }, t = ada.map((x) => x.tanda).find((x) => KE[x.jenis]); if (t) d.aksi(t.id, KE[t.jenis]); return false;
    }, papan, isi); if (siap) break;
  }
  await tidur(350); await p.screenshot({ path: f, type: 'webp', quality: 82 });
};
if (apa !== 'ikon') {
  await mulai(800, 360, 2); await main(12, 3, 'docs/main.webp', 4);
  const foto = []; for (const [n, isi] of [[3, 1], [4, 3], [8, 2], [11, 3]]) { const f = `docs/_${n}.webp`; await main(n, 2, f, isi); foto.push(fs.readFileSync(f).toString('base64')); fs.rmSync(f); }
  await p.goto('about:blank'); await p.setViewport({ width: 1600, height: 724, deviceScaleFactor: 1 }); await p.setContent(`<style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#2a211c}img{width:100%;display:block}</style>${foto.map((x) => `<img src="data:image/webp;base64,${x}">`).join('')}`); await tidur(400); await p.screenshot({ path: 'docs/rapat.webp', type: 'webp', quality: 80 });
}
await tutup(b); console.log('selesai'); process.exit(0);
