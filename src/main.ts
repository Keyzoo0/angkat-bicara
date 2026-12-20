// Alur permainan: judul, jadwal, pembuka, diskusi, usulan, penutup, penilaian.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import './gaya.css';
import './layar.css';
import { Diskusi } from './diskusi';
import type { Alat } from './diskusi';
import { acakDari } from './kasus';
import { Benda, Kata } from './kata';
import * as L from './layar';
import { LEVEL, harian } from './level';
import type { Level, Ruang } from './level';
import { Meja } from './meja';
import { Panggung } from './panggung';
import type { Wajah } from './panggung';
import { ParaPapan, buat } from './papan';
import type { Papan } from './papan';
import { Suara } from './suara';
import type { Aksi, Siapa } from './ucapan';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, gim = $('gim'), layar = $('layar'), KUNCI = 'angkat-bicara-1';
interface Simpanan { nilai: Record<number, number>; suara: boolean; kenal: string[]; harian: { hari: string; bintang: number } | null; mutu?: { hari: string; n: number } }
function baca(): Simpanan { try { const s = JSON.parse(localStorage.getItem(KUNCI) ?? 'null') as Partial<Simpanan> | null; return { nilai: s?.nilai ?? {}, suara: s?.suara ?? true, kenal: s?.kenal ?? [], harian: s?.harian ?? null, mutu: s?.mutu }; } catch { return { nilai: {}, suara: true, kenal: [], harian: null }; } }
const data = baca(), simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch { /* mode privat */ } };

const pg = new Panggung($('panggung'), $<HTMLCanvasElement>('kanvas')), suara = new Suara(), meja = new Meja(gim, $('atas')), kata = new Kata($('kata')), benda = new Benda($('benda'), pg);
let diskusi: Diskusi | null = null, kini: Level = LEVEL[0], nama = 'muat', berhenti = false, u = 1, tunjuk: { el: HTMLElement; p: Papan | null; a: Aksi; orang: Siapa | null; teks: string } | null = null;
const papan = new ParaPapan(pg, $('papan'), (id, a) => coba(id, a), (a) => meja.arahkan(a)), alat: Alat = { pg, papan, meja, kata, benda, suara };
pg.ikut.push($('papan')); suara.setNyala(data.suara);
const buka = () => { let n = 1; while (n < LEVEL.length && (data.nilai[n] ?? 0) > 0) n++; return n; };
const hari = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }, angkaHari = () => [...hari()].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);

function ukur(): void {
  const w = innerWidth, h = innerHeight; u = Math.min(w / 800, h / 360); document.documentElement.style.fontSize = `${(u * 10).toFixed(3)}px`; papan.u = u; pg.ukur(); benda.taruh(); papan.ukur(); if (tunjuk) setTimeout(letakTunjuk, 80);
  if (h > w) jeda(); // HP diputar tegak: waktu diskusi ikut berhenti
}
addEventListener('resize', ukur); addEventListener('orientationchange', () => setTimeout(ukur, 250));

// ---------- pergantian layar ----------
function tampil(n: string, isi: string): void { nama = n; berhenti = false; layar.innerHTML = isi; gim.dataset.layar = n; }
/** Tirai dari karton bergelombang menutup panggung selagi ruangan berganti. */
async function tirai(kerja: () => Promise<void> | void): Promise<void> {
  const t = buat('tirai', gim); buat('ki', t); buat('ka', t); suara.bunyi('kertas'); t.classList.add('tutup'); await tidur(330);
  try { await kerja(); } catch (e) { console.error(e); kata.ucap('', 'Gagal memuat ruangan. Periksa internet, lalu coba lagi.', 'salah', true); }
  ukur(); await tidur(60); t.classList.add('buka'); await tidur(360); t.remove();
}
const tidur = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const SEMUA: Wajah[] = ['nanda', 'bagas', 'suci', 'rara', 'dito', 'vina'];
let susunan = '';
async function tata(ruang: Ruang, siapa: Wajah[]): Promise<void> { const k = ruang + siapa.join(); if (k !== susunan) { await pg.tata(ruang, siapa); susunan = k; } ukur(); }

async function keJudul(langsung = false): Promise<void> {
  const isi = async () => {
    akhiri(); await tata('rapat', SEMUA); meja.el.classList.add('sembunyi'); meja.jam.classList.add('sembunyi'); benda.tata([]);
    for (const a of pg.aktor) { a.arah = null; a.kumis = false; a.main('intip'); a.mapan(); } const n = data.harian?.hari === hari() ? ` <i class="kecil">${data.harian.bintang}/3</i>` : ''; tampil('judul', L.judul(data.suara, n)); suara.suasana(0.4, 0);
  };
  if (langsung) await isi(); else await tirai(isi);
}
function akhiri(): void { diskusi?.henti(); diskusi = null; papan.kosongkan(); kata.bersih(); hapusTunjuk(); berhenti = false; pg.gerah = 0; pg.dorong(0, 0, 1); gim.classList.remove('simpul', 'tutup'); }
function keJadwal(): void { akhiri(); if (nama === 'judul') for (const a of pg.aktor) { a.main('kaget', 0.5); a.tetap = 'diam'; } meja.el.classList.add('sembunyi'); meja.jam.classList.add('sembunyi'); tampil('jadwal', L.jadwal(data.nilai, buka())); suara.bunyi('kertas'); suara.suasana(0.4, 0); }
async function kePembuka(l: Level): Promise<void> {
  kini = l; const siapkan = async () => {
    akhiri(); await tata(l.ruang, ['suci', ...l.peserta.map((s): Wajah => (s === 'nomor7' ? 'zainul' : s))]);
    const benih = l.no ? (Math.random() * 1e9) | 0 : angkaHari(); diskusi = new Diskusi(alat, l, benih); diskusi.onSelesai = selesai; diskusi.onAjar = kenali; diskusi.onPeristiwa = (p) => { if (p.t === 'siap' || p.t === 'tenang') ajarPapan(p.tanda.id); };
    meja.el.classList.add('sembunyi'); meja.jam.classList.add('sembunyi'); tampil('pembuka', L.pembuka(l, diskusi.sim.kasus)); suara.suasana(0.3, 0);
  };
  await tirai(siapkan);
}
function masuk(): void {
  const d = diskusi; if (!d || d.jalan) return; tampil('diskusi', '<button class="jeda" data-aksi="jeda" aria-label="Jeda"></button>'); meja.el.classList.remove('sembunyi'); meja.jam.classList.remove('sembunyi'); ukur(); suara.suasana(0.2, 0); suara.bunyi('jangkrik');
  setTimeout(() => { if (diskusi === d && nama === 'diskusi') d.mulai(); }, 900);
}
function layarPenuh(): void {
  const e = document.documentElement; if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement || !e.requestFullscreen) return;
  e.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => { /* tidak didukung, tidak apa-apa */ });
}

// ---------- pelajaran pertama: permainan menunggu sampai gerakannya dicoba ----------
const PELAJARAN: Record<string, { a: Aksi; teks: string }> = {
  benar: { a: 'catat', teks: 'Cocok dengan lembar kasus. Geser papannya ke kiri, catat.' }, lantur: { a: 'parkir', teks: 'Tidak ada hubungannya dengan kasus. Geser ke kanan, parkir.' },
  salah: { a: 'luruskan', teks: 'Cek lembar kasus: ini keliru. Geser ke bawah, luruskan.' }, opini: { a: 'tanya', teks: 'Pendapat tanpa alasan. Ketuk papannya, tanya.' },
  data: { a: 'catat', teks: 'Ini angka yang hilang dari lembar! Geser ke kiri, catat.' }, serang: { a: 'tanya', teks: 'Dia sudah tenang. Sekarang ketuk papannya, tanya.' },
};
function kenali(k: string): boolean | 'lewat' {
  if (data.kenal.includes(k)) return false; const orang = k === 'napas' || k === 'sembunyi', o = orang ? diskusi?.sim.orang.find((x) => x.mode === k) : null; if (orang && !o) return 'lewat'; // kesempatannya sudah lewat, tunggu yang berikutnya
  data.kenal.push(k); simpan(); if (o) ajarOrang(o.siapa, k === 'napas' ? 'Dia tarik napas! Ketuk orangnya, beri giliran yang lain.' : 'Ada yang bersembunyi di bawah meja. Ketuk dia, ajak bicara.'); return !o;
}
/** Permainan berhenti dan lingkaran spidol menunjuk orang yang harus diketuk. */
function ajarOrang(s: Siapa, teks: string): void {
  if (tunjuk) return; const e = buat('tunjuk-orang', $('papan')); e.innerHTML = L.panah('ketuk');
  tunjuk = { el: e, p: null, a: 'tanya', orang: s, teks }; letakTunjuk(); kata.ucap('', teks, 'info', true);
}
/** Dipanggil lagi saat ukuran layar berubah di tengah pelajaran. */
function letakTunjuk(): void {
  if (!tunjuk || !diskusi) return; if (tunjuk.p) { tunjuk.el.style.transform = tunjuk.p.el.style.transform; return; } const a = diskusi.aktor(tunjuk.orang!), [x, y] = pg.proyeksi(a.x, a.laku === 'sembunyi' ? -0.1 : 0.75, 0); tunjuk.el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
}
function ajarPapan(id: number): void {
  const p = papan.cari(id); if (!p || tunjuk || p.t.panas > 0) return; const j = p.t.jenis, a = PELAJARAN[j]; if (!a || data.kenal.includes('p-' + j)) return;
  const e = p.el.cloneNode(true) as HTMLElement; e.className += ` bayangan b-${a.a}`; e.style.transform = p.el.style.transform; const l = buat('tanda-arah', e); l.innerHTML = `${L.panah(a.a === 'catat' ? 'kiri' : a.a === 'parkir' ? 'kanan' : a.a === 'luruskan' ? 'bawah' : 'ketuk')}`; $('papan').append(e);
  tunjuk = { el: e, p, a: a.a, orang: null, teks: a.teks }; kata.ucap('', a.teks, 'info', true); meja.arahkan(a.a === 'tanya' ? null : a.a); if (p.t.isi) meja.sorot(selnya(p), j === 'salah' ? 'merah' : 'hijau', 6000);
}
const selnya = (p: Papan): string[] => { const i = p.t.isi!; return i.j === 'angka' ? [`${i.c}${i.i}`] : i.j === 'paling' ? [0, 1, 2].map((x) => `${i.c}${x}`) : i.j === 'lebih' ? [`${i.c}${i.a}`, `${i.c}${i.b}`] : [`${diskusi!.sim.kasus.batas.id}${i.i}`]; };
function hapusTunjuk(): void { tunjuk?.el.remove(); tunjuk = null; meja.arahkan(null); }
function coba(id: number, a: Aksi): void {
  if (nama === 'usulan') { pilih(id - 900); return; }
  if (tunjuk) { if (!tunjuk.p || id !== tunjuk.p.id || a !== tunjuk.a) { if (tunjuk.p) tunjuk.p.getar = 0.3; kata.ucap('', tunjuk.teks, 'info', true); suara.bunyi('eits'); return; } data.kenal.push('p-' + tunjuk.p.t.jenis); simpan(); hapusTunjuk(); kata.bersih(); }
  diskusi?.aksi(id, a);
}

// ---------- penutup ----------
function selesai(cara: 'simpulan' | 'bubar', habis: boolean): void {
  const d = diskusi!; hapusTunjuk(); meja.bel.classList.remove('siap');
  if (cara === 'bubar') { kata.ucap('40 derajat!', 'Semua keluar cari angin.', 'salah', true); setTimeout(() => { if (diskusi === d) keHasil(); }, 2300); return; }
  kata.ucap(habis ? 'Waktu habis.' : 'Suci', habis ? 'Saatnya memutuskan.' : 'Baik, saya coba simpulkan, ya.', habis ? 'info' : 'biasa', true); suara.suasana(0.15, 0);
  setTimeout(() => { if (diskusi !== d) return; gim.classList.add('simpul'); tampil('usulan', ''); d.usul(); kata.ucap('Apa usulan kelompok kita?', 'Cek lembar kasus, lalu ketuk satu papan.', 'info', true, 60); }, 1300);
}
function pilih(i: number): void { const d = diskusi; if (!d || d.sim.fase !== 'simpulan') return; suara.bunyi('klik'); kata.bersih(); d.sim.putuskan(i); d.terpilih(i); tampil('tunggu', ''); setTimeout(() => { if (diskusi !== d) return; gim.classList.remove('simpul'); gim.classList.add('tutup'); meja.el.classList.add('sembunyi'); meja.jam.classList.add('sembunyi'); pg.dorong(-0.62, 0.12, 1.2); suara.bunyi('kertas'); tampil('penutup', L.penutup(d.sim, kini.no > 0 && kini.no <= 3)); muatkan('.secarik'); kata.ucap('', 'Susun kalimat penutupmu: ketuk kartu sesuai urutan.', 'info'); }, 900); }
/** Mengecilkan huruf sampai isi kartu muat. */
function muatkan(pilih: string): void { for (const b of layar.querySelectorAll<HTMLElement>(pilih)) { const s = b.firstElementChild as HTMLElement, g = getComputedStyle(b), ruang = b.clientHeight - parseFloat(g.paddingTop) - parseFloat(g.paddingBottom); for (let f = 1; s.offsetHeight > ruang && f > 0.72; f -= 0.04) s.style.fontSize = `${f.toFixed(2)}em`; } }
function kartu(i: number, el: HTMLElement): void {
  const d = diskusi; if (!d || d.sim.fase !== 'urut') return; const c = d.sim.kartu[i]; if (c.sudah) return; const suci = pg.dari('suci')!;
  if (!d.sim.ketuk(i)) { suara.bunyi('denging'); el.classList.remove('keliru'); void el.offsetWidth; el.classList.add('keliru'); pg.guncang(0.4); suci.main('ngeri', 0.7); return; }
  el.classList.add('dipakai'); const li = layar.querySelector<HTMLElement>(`[data-urut="${c.urut}"]`)!; li.classList.add('isi'); li.innerHTML = `<b>${c.urut + 1}</b>${c.label}`;
  const l = Math.min(2, c.teks.length * 0.036); kata.ucap('Suci', c.teks, 'biasa', true); suci.main(c.urut === 3 ? 'sambut' : 'tunjuk', l + 0.4); suci.bicara = l; suara.bicara('suci', l); for (const a of pg.aktor) if (a !== suci) { a.arah = 'suci'; if (c.urut > 1) a.main('senang', 1); }
  if ((d.sim.fase as string) === 'selesai') { setTimeout(() => { if (diskusi !== d) return; const h = d.sim.hasil(); for (const a of pg.aktor) if (a !== suci) a.main(h.tepat ? 'sorak' : 'mikir', 2.6); suara.bunyi(h.tepat ? 'menang' : 'eits'); if (h.tepat) suci.main('hormat', 1.6); }, l * 1000 + 500); setTimeout(() => { if (diskusi === d) keHasil(); }, l * 1000 + 2500); }
}
function keHasil(): void {
  const d = diskusi!, h = d.sim.hasil(), l = d.level; let naik = false;
  if (l.no) { naik = h.tepat && l.no < LEVEL.length; if (h.bintang > (data.nilai[l.no] ?? 0) && h.tepat) data.nilai[l.no] = h.bintang; } else if (!data.harian || data.harian.hari !== hari() || data.harian.bintang < h.bintang) data.harian = { hari: hari(), bintang: h.bintang }; simpan();
  const sopan = d.ucapan.filter((x) => x.jenis !== 'catat'), pilihan = (sopan.length ? sopan : d.ucapan), k = pilihan[Math.floor(Math.random() * pilihan.length)]?.teks ?? 'Teman-teman, saya coba buka, ya. Tujuan kita hari ini satu: memutuskan bersama.';
  kata.bersih(); gim.classList.remove('tutup'); pg.dorong(0, 0, 1); meja.el.classList.add('sembunyi'); meja.jam.classList.add('sembunyi'); tampil('hasil', L.hasil(d.sim, h, k, naik ? 'lanjut' : h.tepat && l.no ? 'harian' : 'ulang')); suara.suasana(0.4, 0);
  for (let i = 0; i < h.bintang; i++) setTimeout(() => suara.bunyi('bintang'), 420 + i * 260); setTimeout(() => { suara.bunyi('stempel'); pg.guncang(0.5); }, 1350);
}
function jeda(): void { if (nama !== 'diskusi' || diskusi?.sim.fase !== 'diskusi') return; berhenti = true; papan.aktif = false; layar.querySelector('.jeda')?.remove(); const e = document.createElement('div'); e.className = 'tumpuk'; e.innerHTML = L.jeda(data.suara); layar.append(e); nama = 'jeda'; }
function teruskan(): void { if (nama !== 'jeda') return; tampil('diskusi', '<button class="jeda" data-aksi="jeda" aria-label="Jeda"></button>'); if (diskusi && !diskusi.jalan) diskusi.mulai(); else papan.aktif = true; } // dijeda sebelum sempat mulai: mulai sekarang

// ---------- sentuhan ----------
let sibuk = false; const tunggal = async (f: () => Promise<void>) => { if (sibuk) return; sibuk = true; try { await f(); } finally { sibuk = false; } };
layar.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-aksi]'); if (!b || (b as HTMLButtonElement).disabled) return; suara.bangun(); const a = b.dataset.aksi!, n = Number(b.dataset.nilai ?? 0); if (a !== 'kartu' && a !== 'masuk') suara.bunyi('klik');
  switch (a) {
    case 'jadwal': if (nama === 'judul') { layarPenuh(); keJadwal(); } else if (nama === 'jadwal') break; else void tunggal(() => tirai(async () => { akhiri(); await tata('rapat', SEMUA); benda.tata([]); for (const x of pg.aktor) { x.arah = null; x.kumis = false; x.main('diam'); x.mapan(); } keJadwal(); })); break;
    case 'depan': void tunggal(() => keJudul()); break;
    case 'level': void tunggal(() => kePembuka(LEVEL[n - 1])); break;
    case 'harian': layarPenuh(); void tunggal(() => kePembuka(harian(acakDari(angkaHari())))); break;
    case 'buku': layarPenuh(); tampil('buku', L.buku(0)); break;
    case 'bab': tampil('buku', L.buku(n)); suara.bunyi('kertas'); break;
    case 'masuk': masuk(); break;
    case 'jeda': jeda(); break;
    case 'teruskan': teruskan(); break;
    case 'ulang': void tunggal(() => kePembuka(kini)); break;
    case 'lanjut': void tunggal(() => kePembuka(LEVEL[kini.no])); break;
    case 'pilih': pilih(n); break;
    case 'kartu': kartu(n, b); break;
    case 'suara': data.suara = !data.suara; simpan(); suara.setNyala(data.suara); b.classList.toggle('bisu', !data.suara); break;
  }
});
meja.onBel = () => { if (!tunjuk) diskusi?.sentuhBel(); }; meja.onJam = () => diskusi?.sentuhJam(); meja.onCatatan = (id) => diskusi?.sentuhCatatan(id); meja.onPilih = pilih;
// mengetuk boneka
$('panggung').addEventListener('pointerdown', (e) => {
  suara.bangun(); const d = diskusi; if (!d?.jalan || tunjuk?.p) return; const r = $('panggung').getBoundingClientRect(), x = (e.clientX - r.left) * (pg.lebar / r.width), y = (e.clientY - r.top) * (pg.tinggi / r.height);
  let o: Siapa | null = null, dekat = 1e9; for (const s of d.level.peserta) { const a = d.aktor(s), [ax] = pg.proyeksi(a.x, 0.4, 0), k = Math.abs(ax - x); if (k < dekat) { dekat = k; o = s; } }
  if (!o || dekat > pg.skala * 0.82 || y < pg.tinggi * 0.14) return;
  if (tunjuk) { if (o !== tunjuk.orang) { suara.bunyi('eits'); return; } hapusTunjuk(); kata.bersih(); } d.sentuhOrang(o);
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (nama === 'diskusi') jeda(); else if (nama === 'jeda') teruskan(); return; } if (nama === 'usulan' && '123'.includes(e.key)) { pilih(Number(e.key) - 1); return; } if (nama !== 'diskusi' || !diskusi?.jalan) return;
  const a = ({ ArrowLeft: 'catat', ArrowRight: 'parkir', ArrowDown: 'luruskan', ArrowUp: 'tanya', ' ': 'tanya', Enter: 'tanya' } as Record<string, Aksi>)[e.key]; if (e.key === 'Tab') { e.preventDefault(); papan.berikut(); return; } if (!a || (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter'))) return; e.preventDefault(); const p = papan.tertua(); if (p) coba(p.id, a);
});
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { suara.tidur(document.hidden); if (document.hidden) jeda(); });

// ---------- putaran utama ----------
let lalu = 0, lambat = 0; const uji = { laju: 1 }; // laju > 1 hanya dipakai pemain otomatis
function putar(t: number): void {
  requestAnimationFrame(putar); const dt = Math.min(0.05, (t - lalu) / 1000 || 0.016), asli = t - lalu; lalu = t; if (document.hidden) return;
  for (let i = 0; i < uji.laju; i++) if (!berhenti && !tunjuk) diskusi?.maju(dt); if (diskusi?.jalan) suara.suasana(Math.min(1, 0.25 + diskusi.sim.catatan.length * 0.12), pg.gerah);
  $('panas').style.opacity = (pg.gerah * 0.75).toFixed(2); if (!berhenti) { pg.maju(dt); benda.maju(dt); papan.maju(dt); if (!tunjuk) kata.maju(dt); }
  if (asli > 34 && asli < 700) lambat++; else if (lambat > 0) lambat = Math.max(0, lambat - 0.25); else if (lambat < 0) lambat++;
  if (lambat > 36) { lambat = -60; pg.setMutu(pg.mutu + 1); data.mutu = { hari: hari(), n: pg.mutu }; simpan(); } // perangkat kewalahan: gambar lebih ringan, dan hari ini langsung mulai dari situ
}
async function mulai(): Promise<void> {
  if (data.mutu?.hari === hari()) pg.setMutu(data.mutu.n); ukur(); await Promise.all([...['700 20px Spidol', '400 20px Cetak', '700 20px Cetak'].map((f) => document.fonts.load(f)), tata('rapat', SEMUA)]); await keJudul(true); document.body.classList.add('siap'); document.documentElement.dataset.siap = '1'; requestAnimationFrame(putar);
}
mulai().catch((e) => { console.error(e); document.body.classList.add('siap'); tampil('gagal', '<section class="klip kecil"><header><h2>Pintunya macet</h2></header><p class="soal">Ruang rapat gagal dimuat. Muat ulang halamannya, ya.</p></section>'); });
if (import.meta.env.DEV || location.hash === '#uji') Object.assign(window, { __uji: { uji, pg, papan, meja, kata, benda, suara, data, get diskusi() { return diskusi; }, get layar() { return nama; }, get tunjuk() { return tunjuk && { orang: tunjuk.orang, id: tunjuk.p?.id ?? null }; }, kePembuka: (n: number) => kePembuka(LEVEL[n - 1]), masuk, tampil, muatkan, L, LEVEL, keHasil } });
