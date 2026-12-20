// Merender semua suara tanpa speaker lalu mengukur kerasnya: harus terdengar, tidak pecah, dan musik lebih pelan dari efek.
// Pakai: node tools/suara.mjs   (server dev harus jalan)
// Author : Zainul - Engineer PT. Elmecon Multikencana
import { buka, tutup } from './browser.mjs';
const b = await buka(['--mute-audio']), p = await b.newPage(); p.on('pageerror', (e) => console.log('GALAT', String(e)));
await p.goto('http://localhost:8092/manifest.webmanifest');
const r = await p.evaluate(async () => {
  let detik = 2.4; class Palsu extends OfflineAudioContext { constructor() { super(1, 44100 * detik, 44100); } get state() { return 'running'; } }
  window.AudioContext = Palsu; const { Suara } = await import('/src/suara.ts');
  const ukur = (d) => { let puncak = 0, akhir = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > puncak) puncak = a; if (a > 0.004) akhir = i; } const n = Math.max(1, akhir); let s = 0; for (let i = 0; i < n; i++) s += d[i] * d[i]; return { puncak: +puncak.toFixed(3), rms: +Math.sqrt(s / n).toFixed(3), lama: +(akhir / 44100).toFixed(2), rusak: d.some((x) => !Number.isFinite(x)) }; };
  const baru = () => { const s = new Suara(); s.bangun(); s.berhenti(); return s; }, hasil = {}, render = async (s) => ukur((await s.c.startRendering()).getChannelData(0));
  for (const n of ['angkat', 'tulis', 'coret', 'mobil', 'balik', 'salah', 'eits', 'gebrak', 'hela', 'napas', 'kesal', 'pop', 'colek', 'benar', 'klik', 'kertas', 'tik', 'tring', 'bel', 'toa', 'jangkrik', 'stempel', 'bintang', 'denging', 'kumis', 'menang', 'bubar']) { const s = baru(); s.musik.gain.value = 0; s.bunyi(n); hasil[n] = await render(s); }
  for (const n of ['suci', 'bagas', 'rara', 'dito', 'vina', 'nanda', 'zainul']) { const s = baru(); s.musik.gain.value = 0; s.bicara(n, 1.2); hasil['ocehan ' + n] = await render(s); }
  { const s = baru(); s.musik.gain.value = 0; s.kompak(6); hasil['kompak 6'] = await render(s); }
  detik = 12; for (const [nama, isi, tegang] of [['musik pelan', 0.25, 0], ['musik penuh', 1, 0], ['musik tegang', 1, 1]]) { const s = baru(); s.suasana(isi, tegang); const l = 60 / (104 + tegang * 30) / 4; for (let n = 120, t = 0.05; t < detik - 0.8; n = (n + 1) % 256, t += l) s.ketuk(n, t, l); hasil[nama] = await render(s); }
  return hasil;
});
let buruk = 0; const musik = Math.max(...Object.entries(r).filter(([k]) => k.startsWith('musik')).map(([, v]) => v.rms));
for (const [k, v] of Object.entries(r)) { const m = []; if (v.rusak) m.push('NaN'); if (v.puncak > 0.99) m.push('pecah'); if (v.puncak < 0.05) m.push('terlalu pelan'); if (k.startsWith('ocehan') && v.rms < musik * 0.9) m.push('kalah dari musik'); if (m.length) buruk++; console.log(k.padEnd(15), `puncak ${v.puncak}`.padEnd(15), `rms ${v.rms}`.padEnd(11), `${v.lama} dtk`, m.join(', ')); }
console.log(`rms musik paling keras ${musik}; bermasalah: ${buruk}`); await tutup(b); process.exit(buruk ? 1 : 0);
