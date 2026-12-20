// Pemain otomatis: memainkan level lewat tampilan asli (jari sungguhan dari browser), sambil memotret kejadian penting.
// Pakai: node tools/pemain.mjs <folder> <lebar>x<tinggi>x<dpr> <level,level,...> [salah=0.1] [cepat=600] [potret=1]
// Level 0 = latihan harian; harus ditulis paling depan karena dibuka dari layar judul.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import fs from 'node:fs';
import { alamat, buka, tutup } from './browser.mjs';
const [, , out, ukuran, levels, ...sisa] = process.argv, opsi = Object.fromEntries(sisa.map((s) => s.split('='))), salah = Number(opsi.salah ?? 0), cepat = Number(opsi.cepat ?? 500), potret = opsi.potret !== '0';
const [w, h, d] = ukuran.split('x').map(Number); fs.mkdirSync(out, { recursive: true });
const b = await buka(['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']), p = await b.newPage(), galat = [];
p.on('console', (m) => { if (m.type() === 'error') galat.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => galat.push(String(e.stack ?? e).slice(0, 600)));
await p.setViewport({ width: w, height: h, deviceScaleFactor: d || 1, hasTouch: true, isMobile: true }); await p.goto(await alamat(), { waitUntil: 'load' }); await p.waitForFunction(() => document.documentElement.dataset.siap === '1', { timeout: 40000 });
const tidur = (ms) => new Promise((r) => setTimeout(r, ms)), jepret = (n) => potret ? p.screenshot({ path: `${out}/${n}.png` }) : null, tekan = async (s) => { const e = await p.waitForSelector(s, { timeout: 8000 }); await e.tap(); };
if (opsi.laju) await p.evaluate((n) => { window.__uji.uji.laju = n; }, Number(opsi.laju));
const sudah = new Set(), hasil = [], lihat = new Map(); // kapan tiap papan pertama kali terlihat siap
for (const no of levels.split(',').map(Number)) {
  const t0 = Date.now(); await p.evaluate(() => { window.__kejadian = []; }); if (no) await p.evaluate((n) => window.__uji.kePembuka(n), no); else { await tekan('[data-aksi=harian]'); await p.waitForSelector('.pembuka', { timeout: 15000 }); } await tidur(500); await jepret(`${no}-a-pembuka`); await tekan('[data-aksi=masuk]'); await p.waitForFunction(() => window.__uji.diskusi?.jalan, { timeout: 20000 });
  await p.evaluate(() => { const D = window.__uji.diskusi, lama = D.onPeristiwa; D.onPeristiwa = (e) => { window.__kejadian.push(e.t + (e.tanda ? ':' + e.tanda.jenis : '') + (e.aksi ? ':' + e.aksi : '')); lama(e); }; });
  let henti = 0;
  while (Date.now() - t0 < 170000) {
    const k = await p.evaluate(() => {
      const u = window.__uji, D = u.diskusi, s = D?.sim; if (!s) return { nama: u.layar }; const kej = window.__kejadian.splice(0);
      const kotak = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const P = u.papan.daftar.filter((q) => q.t.fase === 'siap' && q.t.panas <= 0 && !q.mati).map((q) => ({ id: q.id, jenis: q.t.jenis, umur: q.t.umur, isi: !!q.t.isi, di: kotak(q.el.firstElementChild) })).sort((a, b) => b.umur - a.umur);
      const orang = s.orang.map((o) => { const a = D.aktor(o.siapa), [x, y] = u.pg.proyeksi(a.x, 0.3, 0); return { siapa: o.siapa, mode: o.mode, x, y, catatan: o.catatan }; });
      const basi = s.catatan.find((c) => c.basi && !c.coret), B = basi && [...document.querySelectorAll('.baris')].find((e) => e.dataset.id === String(basi.id));
      return { nama: u.layar, tunjuk: u.tunjuk, fase: s.fase, jalan: D.jalan, P, orang, basi: B ? kotak(B) : null, jam: s.jamTerbuka > 0, bel: s.belSiap, sah: s.sah, suhu: s.suhu, sisa: s.sisa, kej, terbaik: s.hasil().terbaik, kartu: s.kartu.map((c) => c.urut) };
    });
    for (const e of k.kej ?? []) { const n = e.split(':')[0]; if (!sudah.has(e) && ['bicara', 'salah', 'motong', 'kesal', 'ribut', 'ralat', 'undang', 'napas', 'separuh', 'potong-waktu', 'bel-siap', 'terpancing', 'digilir', 'benar'].includes(n)) { sudah.add(e); await tidur(220); await jepret(`${no}-b-${e.replace(/:/g, '-')}`); } }
    if (k.nama !== 'diskusi' || !k.jalan) { if (++henti > 4) break; await tidur(200); continue; } henti = 0;
    const jauh = 95 * (h / 360), usap = async ([x, y], dx, dy) => { await p.touchscreen.touchStart(x, y); for (let i = 1; i <= 5; i++) await p.touchscreen.touchMove(x + (dx * i) / 5, y + (dy * i) / 5); await p.touchscreen.touchEnd(); };
    if (k.tunjuk) { // pelajaran pertama kali: turuti penunjuknya
      if (!sudah.has('ajar-' + (k.tunjuk.orang ? 'orang' : k.P.find((q) => q.id === k.tunjuk.id)?.jenis))) { sudah.add('ajar-' + (k.tunjuk.orang ? 'orang' : k.P.find((q) => q.id === k.tunjuk.id)?.jenis)); await tidur(700); await jepret(`${no}-b-ajar-${k.tunjuk.orang ?? k.P.find((q) => q.id === k.tunjuk.id)?.jenis}`); }
      if (k.tunjuk.orang) { const o = k.orang.find((x) => x.siapa === k.tunjuk.orang); await p.touchscreen.tap(o.x, o.y); await tidur(200); continue; }
      const q = k.P.find((x) => x.id === k.tunjuk.id); if (q) { const a = { benar: [-1, 0], data: [-1, 0], salah: [0, 1], lantur: [1, 0] }[q.jenis]; if (a) await usap(q.di, a[0] * jauh, a[1] * jauh); else await p.touchscreen.tap(...q.di); } await tidur(200); continue;
    }
    if (k.basi) { await p.touchscreen.tap(...k.basi); await tidur(150); continue; }
    if (k.jam) { await tekan('.jam'); continue; }
    const diam = k.orang.find((o) => o.mode === 'napas' || (o.mode === 'sembunyi' && !k.P.length)); if (diam) { await p.touchscreen.tap(diam.x, diam.y); await tidur(250); if (k.orang.find((o) => o.mode === 'napas')) continue; }
    if (k.bel && k.orang.every((o) => o.catatan > 0) && k.sah > 0) { await tekan('.bel'); await tidur(300); continue; }
    for (const x of k.P) if (!lihat.has(no + '/' + x.id)) lihat.set(no + '/' + x.id, Date.now()); const q = k.P[0]; if (!q || Date.now() - lihat.get(no + '/' + q.id) < cepat) { await tidur(90); continue; }
    let a = { benar: 'kiri', data: 'kiri', salah: 'bawah', lantur: 'kanan', opini: 'ketuk', serang: 'ketuk' }[q.jenis]; if (Math.random() < salah) a = ['kiri', 'bawah', 'kanan'][Math.floor(Math.random() * 3)];
    if (a === 'ketuk') await p.touchscreen.tap(...q.di); else await usap(q.di, a === 'kiri' ? -jauh : a === 'kanan' ? jauh : 0, a === 'bawah' ? jauh : 0); await tidur(140);
  }
  const akhir = await p.evaluate(() => ({ fase: window.__uji.diskusi.sim.fase, stat: window.__uji.diskusi.sim.stat, suhu: window.__uji.diskusi.sim.suhu }));
  if (akhir.fase !== 'bubar') {
    await p.waitForFunction(() => window.__uji.papan.daftar.length === 3 && window.__uji.layar === 'usulan', { timeout: 20000 }); await tidur(700); await jepret(`${no}-c-usulan`); const di = await p.evaluate(() => { const u = window.__uji, q = u.papan.cari(900 + u.diskusi.sim.hasil().terbaik), r = q.el.firstElementChild.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.touchscreen.tap(...di); await p.waitForSelector('[data-aksi=kartu]', { timeout: 15000 }); await tidur(900); await jepret(`${no}-d-penutup`);
    const urut = await p.evaluate(() => window.__uji.diskusi.sim.kartu.map((c) => c.urut)); for (let n = 0; n < 4; n++) { await tekan(`[data-aksi=kartu][data-nilai="${urut.indexOf(n)}"]`); await tidur(450); if (n === 1) await jepret(`${no}-e-penutup2`); }
  }
  await p.waitForSelector('.hasil', { timeout: 20000 }); await tidur(1900); await jepret(`${no}-f-hasil`);
  hasil.push({ no, ...akhir, detik: Math.round((Date.now() - t0) / 1000), nilai: await p.evaluate((n) => (n ? window.__uji.data.nilai[n] : window.__uji.data.harian?.bintang), no), puji: await p.$eval('.nilai', (e) => e.innerText) }); console.log(JSON.stringify(hasil[hasil.length - 1]));
}
console.log('galat:', galat.length, galat.slice(0, 5)); await tutup(b); process.exit(galat.length ? 1 : 0);
