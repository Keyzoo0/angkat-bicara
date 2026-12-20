// Menghubungkan aturan (sim.ts) dengan panggung, papan, meja, takarir, dan suara.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import type { Benda, Kata } from './kata';
import type { Aktor } from './laku';
import type { Level } from './level';
import type { Meja } from './meja';
import type { Panggung, Wajah } from './panggung';
import type { ParaPapan } from './papan';
import { Sim } from './sim';
import type { Peristiwa, Tanda } from './sim';
import type { Suara } from './suara';
import type { Aksi, Kalimat, Siapa } from './ucapan';
import { NAMA } from './ucapan';

export interface Alat { pg: Panggung; papan: ParaPapan; meja: Meja; kata: Kata; benda: Benda; suara: Suara }
export const wajah = (s: Siapa): Wajah => (s === 'nomor7' ? 'zainul' : s);
/** Pelajaran pertama kali: muncul sekali saja, lalu tidak mengganggu lagi. */
const AJAR: Record<string, string> = {
  serang: 'Dia lagi emosi. Jangan disentuh dulu. Tunggu tenang, baru ketuk papannya.', napas: 'Dia tarik napas. Cepat ketuk orangnya, beri giliran yang lain!', ribut: 'Dua kubu! Cek lembar kasus, lalu jawab keduanya.',
  bel: 'Catatan cukup. Pencet bel kalau siap menyimpulkan.', separuh: 'Waktu tinggal separuh. Ketuk jam di pojok kiri.', basi: 'Dua angka tertukar! Ketuk catatan merah untuk mencoretnya.', sembunyi: 'Ada yang bersembunyi di bawah meja. Ketuk dia untuk mengajaknya bicara.', kosong: 'Sel bertanda ? belum terisi. Ada peserta yang tahu isinya.',
};

export class Diskusi {
  readonly sim: Sim; readonly level: Level; private a: Alat; private suci: Aktor; private jeda = 0; jalan = false; private sudah = new Set<string>(); private kumis = 0; private hening = 0; private suhu0 = 0;
  /** Kalimat Suci yang terpakai, untuk Buku Kalimat dan ulasan penilai. */
  readonly ucapan: { jenis: Kalimat; teks: string }[] = [];
  onSelesai = (_: 'simpulan' | 'bubar', __: boolean): void => {}; onAjar = (_: string): boolean | 'lewat' => false; onPeristiwa = (_: Peristiwa): void => {};

  constructor(a: Alat, level: Level, benih: number) {
    this.a = a; this.level = level; this.sim = new Sim(level, benih); this.suci = a.pg.dari('suci')!;
    const s = this.sim; this.suhu0 = s.suhu; a.papan.bebas = false; a.papan.kosongkan(); a.kata.bersih(); a.meja.mulai(s.kasus, s.tertutup, level.target); a.benda.tata([['suci', 'Suci'], ...s.orang.map((o): [Wajah, string] => [wajah(o.siapa), NAMA[o.siapa]])]);
    for (const x of a.pg.aktor) { x.arah = null; x.kumis = false; x.kumisLepas = 0; x.main('diam'); } for (const o of s.orang) { const x = this.aktor(o.siapa); if (o.mode === 'sembunyi') x.main('sembunyi'); if (o.siapa === 'nomor7') x.kumis = true; x.mapan(); } this.suci.mapan(); this.jam();
  }
  aktor(s: Siapa): Aktor { return this.a.pg.dari(wajah(s))!; }
  mulai(): void { this.jalan = true; this.a.papan.aktif = true; if (this.level.pemalu) this.ajar('sembunyi', 2.2); }
  henti(): void { this.jalan = false; this.a.papan.aktif = false; this.antre.length = 0; }
  /** Petunjuk diantre satu-satu, dan hanya muncul saat diskusi berjalan (tidak menimpa pelajaran gerakan). */
  private antre: { k: string; t: number }[] = []; private sela = 0;
  private ajar(k: string, nanti = 0): void { if (this.sudah.has(k) || !AJAR[k]) return; this.sudah.add(k); this.antre.push({ k, t: nanti }); }
  private petunjuk(dt: number): void {
    this.sela = Math.max(0, this.sela - dt); for (const a of this.antre) a.t -= dt; const a = this.antre.find((x) => x.t <= 0 && (this.sela <= 0 || x.k === 'serang' || x.k === 'napas')); if (!a) return;
    this.antre.splice(this.antre.indexOf(a), 1); const h = this.onAjar(a.k); if (h === 'lewat') this.sudah.delete(a.k); if (h !== true) return; this.a.kata.ucap('', AJAR[a.k], 'info', true); this.sela = 3;
  }
  private jam(): void { const s = this.sim; this.a.meja.setJam(s.sisa, s.suhu, s.jamTerbuka > 0); this.a.pg.gerah = Math.max(0, Math.min(1, (s.suhu - 25) / 15)); }

  maju(dt: number): void {
    if (!this.jalan) return;
    if (this.jeda > 0) { this.jeda -= dt; return; } // berhenti sejenak saat tumbukan penting
    this.sim.maju(dt); this.kuras(); this.petunjuk(dt);
    this.jam(); this.hening = this.sim.orang.some((o) => o.tanda) ? 0 : this.hening + dt; if (this.hening > 2.6) { this.hening = -4; this.a.suara.bunyi('jangkrik'); }
    const t = this.sim.orang.find((o) => o.tanda?.fase === 'bicara'); if (!t) this.tatap(null);
  }
  aksi(id: number, a: Aksi): void { if (this.jalan) { this.sim.aksi(id, a); this.kuras(); } }
  sentuhOrang(s: Siapa): void { if (this.jalan) { this.sim.sentuhOrang(s); this.kuras(); } }
  sentuhJam(): void { if (this.jalan && this.sim.sentuhJam()) this.kuras(); }
  sentuhBel(): void { if (!this.jalan) return; if (this.sim.sentuhBel()) { this.a.suara.bunyi('bel'); this.kuras(); } else this.a.kata.ucap('', `Catatan baru ${this.sim.sah}. Minimal ${this.level.target} sebelum menyimpulkan.`, 'info'); }
  sentuhCatatan(id: number): void { if (this.jalan) { this.sim.sentuhCatatan(id); this.kuras(); } }
  private kuras(): void {
    const s0 = this.suhu0, s = this.sim.suhu; let besar = false; for (const p of this.sim.ambil()) { if (p.t !== 'bicara' && p.t !== 'siap' && p.t !== 'separuh') besar = true; this.tanggapi(p); this.onPeristiwa(p); }
    if (besar && Math.abs(s - s0) >= 0.25) this.a.meja.letupSuhu(s - s0, this.sim.kompak); this.suhu0 = s;
  }

  /** Tiga peserta mengangkat pilihan; mengembalikan nomor papan untuk tiap pilihan. */
  usul(): void {
    const { papan, suara } = this.a, p = this.level.peserta, n = p.length, siapa = [p[0], p[n === 3 ? 1 : n >> 1], p[n - 1]]; papan.kosongkan(); papan.bebas = true; papan.aktif = true;
    this.sim.kasus.opsi.forEach((teks, i) => setTimeout(() => { if (this.sim.fase !== 'simpulan' || !papan.bebas) return; const x = this.aktor(siapa[i]); x.main('siap'); x.loncat(0.5); x.arah = 'suci'; const q = papan.pasang({ id: 900 + i, siapa: siapa[i], jenis: 'benar', teks, isi: null, fase: 'siap', huruf: teks.length, umur: 0, sabar: 999, panas: 0, opsi: i, petunjuk: 0 } as unknown as Tanda, x); q.el.classList.add('usul'); suara.bunyi('angkat'); }, i * 170));
    this.tatap('suci');
  }
  /** Papan terpilih terbang ke Suci, dua lainnya diturunkan. */
  terpilih(i: number): void {
    const { papan, meja, suara } = this.a; papan.bebas = false; papan.aktif = false;
    for (const q of [...papan.daftar]) { const x = q.a; if (q.id === 900 + i) { papan.terbang(q.id, meja.tujuan('catat'), true, () => suara.bunyi('tulis')); x.main('sorak', 1.5); } else { papan.jatuh(q.id); x.main('oh', 1.2); } x.tetap = 'diam'; }
  }
  private tatap(s: Wajah | null): void { for (const x of this.a.pg.aktor) x.arah = x.siapa === s ? null : s; }
  private suciBicara(jenis: Kalimat, teks: string, laku: 'catat' | 'tunjuk' | 'sambut' | 'senang'): void {
    this.ucapan.push({ jenis, teks }); this.a.kata.ucap('Suci', teks); this.suci.main(laku, 1.5); this.suci.bicara = Math.min(1.5, teks.length * 0.035); this.a.suara.bicara('suci', Math.min(1.5, teks.length * 0.035));
  }
  private tanggapi(p: Peristiwa): void {
    const { pg, papan, meja, kata, suara } = this.a, s = this.sim;
    switch (p.t) {
      case 'bicara': {
        const x = this.aktor(p.tanda.siapa), lama = p.tanda.teks.length / 27, serang = p.tanda.jenis === 'serang';
        x.main(serang ? 'panas' : 'angkat'); x.bicara = lama; papan.pasang(p.tanda, x); suara.bunyi('angkat'); suara.bicara(x.siapa, lama, serang); this.tatap(x.siapa); x.arah = serang ? 'suci' : null;
        if (serang) { this.gebrak(1); x.loncat(0.6); this.suci.main('ngeri', 1.6); this.ajar('serang'); } else if (x.siapa === 'bagas' && this.level.dominan) x.loncat(0.5);
        if (p.tanda.jenis === 'data') this.ajar('kosong');
        break;
      }
      case 'siap': if (p.tanda.panas <= 0) this.aktor(p.tanda.siapa).main('siap'); break;
      case 'tenang': this.aktor(p.tanda.siapa).main('siap'); suara.bunyi('hela'); break;
      case 'benar': this.benar(p); break;
      case 'salah': {
        const x = this.aktor(p.tanda.siapa); papan.terbang(p.tanda.id, meja.tujuan(p.aksi), false, () => { suara.bunyi('salah'); pg.guncang(0.7); }); x.main('kaget', 1.1); this.suci.main('ngeri', 1.1); kata.ucap('Ups.', p.alasan, 'salah'); meja.sorot(p.sel, 'merah'); this.tatap(null); break;
      }
      case 'motong': { const x = this.aktor(p.tanda.siapa); x.main('tarik', 0.55); x.tetap = 'angkat'; papan.cari(p.tanda.id)!.getar = 0.45; suara.bunyi('eits'); kata.ucap('Memotong!', `${NAMA[p.tanda.siapa]} belum selesai bicara.`, 'salah'); pg.guncang(0.35); break; }
      case 'terpancing': { const x = this.aktor(p.tanda.siapa); x.main('panas'); x.loncat(0.8); this.gebrak(0.8); papan.cari(p.tanda.id)!.getar = 0.6; suara.bunyi('salah'); kata.ucap('Terpancing!', 'Diam dulu. Tunggu dia tenang, baru bertanya.', 'salah', true); break; }
      case 'petunjuk': suara.bunyi('klik'); kata.ucap('', p.kata, 'info'); meja.sorot(p.sel, 'kuning', 2600); this.aktor(p.tanda.siapa).main('mikir', 0.7); this.aktor(p.tanda.siapa).tetap = 'siap'; break;
      case 'kesal': papan.jatuh(p.tanda.id); this.aktor(p.siapa).main('kesal', 4.3); this.aktor(p.siapa).tetap = 'diam'; suara.bunyi('kesal'); kata.ucap(`${NAMA[p.siapa]} merajuk.`, 'Terlalu lama dicuekin.', 'salah'); pg.guncang(0.4); break;
      case 'undang': this.suciBicara('undang', p.kata, 'sambut'); this.aktor(p.siapa).loncat(0.7); suara.bunyi('pop'); break;
      case 'sembunyi': this.aktor(p.siapa).main('sembunyi'); this.ajar('sembunyi', 1.5); break;
      case 'napas': this.aktor(p.siapa).main('napas'); suara.bunyi('napas'); this.ajar('napas'); break;
      case 'digilir': this.suciBicara('potong', p.kata, 'sambut'); this.aktor(p.siapa).main('oh', 1.2); this.aktor(p.siapa).tetap = 'diam'; suara.bunyi('benar'); break;
      case 'keterusan': this.aktor(p.siapa).main('sorak', 1.4); this.aktor(p.siapa).tetap = 'diam'; kata.ucap(`${NAMA[p.siapa]} keterusan.`, 'Waktu dia tarik napas, ketuk orangnya.', 'salah'); suara.bunyi('salah'); break;
      case 'ribut': { for (const [t, l] of [[p.a, p.b], [p.b, p.a]] as const) { const x = this.aktor(t.siapa); x.main('panas'); x.tetap = 'siap'; x.arah = wajah(l.siapa); } this.gebrak(0.9); suara.bunyi('gebrak'); kata.ucap(`${NAMA[p.a.siapa]} lawan ${NAMA[p.b.siapa]}!`, 'Cek lembar kasus, siapa yang cocok?', 'info', true); this.ajar('ribut'); break; }
      case 'ralat': meja.tukarSel(s.kasus, p.c, p.a, p.b); meja.basi(s.catatan); for (const x of pg.aktor) if (x.laku === 'diam') x.main('kaget', 1.2); suara.bunyi('toa'); pg.guncang(0.6); this.ucapan.push({ jenis: 'ralat', teks: p.kata }); kata.ucap('Ralat panitia:', `angka ${s.kasus.opsi[p.a]} dan ${s.kasus.opsi[p.b]} tertukar!${p.basi ? ' Ketuk catatan merah untuk mencoretnya.' : ''}`, 'info', true); meja.setTarget(s.sah, this.level.target); break;
      case 'coret': meja.coret(p.id); suara.bunyi('coret'); meja.setTarget(s.sah, this.level.target); break;
      case 'catatan-aman': meja.goyangBaris(p.id); break;
      case 'separuh': suara.bunyi('tik'); this.ajar('separuh'); break;
      case 'ingat-waktu': this.suciBicara('waktu', p.kata, 'sambut'); suara.bunyi('benar'); break;
      case 'potong-waktu': suara.bunyi('toa'); pg.guncang(0.5); kata.ucap('Panitia:', 'Maaf, ruangan mau dipakai senam. Sisa 32 detik!', 'info', true); break;
      case 'bel-siap': meja.bel.classList.add('siap'); suara.bunyi('tring'); this.ajar('bel'); break;
      case 'colek': { const x = this.aktor(p.siapa); if (x.laku === 'diam') { x.main('kaget', 0.5); x.loncat(0.4); suara.bunyi('colek'); } break; }
      case 'simpulan': this.henti(); papan.kosongkan(); for (const o of s.orang) { const x = this.aktor(o.siapa); x.main('diam'); x.loncat(0.3); } this.tatap('suci'); if (p.habis) suara.bunyi('toa'); this.onSelesai('simpulan', p.habis); break;
      case 'bubar': this.henti(); papan.kosongkan(); for (const o of s.orang) this.aktor(o.siapa).main('kesal'); this.suci.main('lesu'); this.gebrak(1.4); suara.bunyi('bubar'); this.onSelesai('bubar', false); break;
    }
  }
  private gebrak(n: number): void { this.a.pg.guncang(n); this.a.benda.gebrak(n); this.a.suara.bunyi('gebrak'); for (const x of this.a.pg.aktor) x.loncat(0.35 * n); }
  private benar(p: Extract<Peristiwa, { t: 'benar' }>): void {
    const { papan, meja, suara, benda } = this.a, s = this.sim, x = this.aktor(p.tanda.siapa); suara.kompak(s.kompak);
    if (x.kumis && ++this.kumis >= 2) { x.kumisLepas = Math.min(1, x.kumisLepas + 0.2); if (x.kumisLepas >= 1) { this.a.kata.ucap('Lho?', 'Kumisnya jatuh! Itu Pak Zainul!', 'info', true); x.main('kaget', 2); suara.bunyi('kumis'); } }
    if (p.aksi === 'catat' || p.aksi === 'luruskan') {
      x.main(p.aksi === 'catat' ? 'senang' : 'oh', 1.2); x.tetap = 'diam'; meja.sorot(p.sel, 'hijau');
      papan.terbang(p.tanda.id, meja.tujuan(p.aksi), true, () => { suara.bunyi('tulis'); if (p.catatan) meja.tulis(p.catatan); if (p.tanda.jenis === 'data') for (const c of p.sel) meja.bukaSel(c); meja.setTarget(s.sah, this.level.target); benda.stiker(x.siapa); });
      this.suciBicara(p.kalimat, p.kata, p.aksi === 'catat' ? 'catat' : 'tunjuk');
    } else if (p.aksi === 'parkir') { x.main('oh', 1.2); x.tetap = 'diam'; papan.terbang(p.tanda.id, meja.tujuan('parkir'), true, () => { suara.bunyi('mobil'); meja.mobil(s.parkir); }); this.suciBicara('parkir', p.kata, 'sambut'); }
    else { papan.balik(p.tanda.id); x.main('mikir', 1.4); x.tetap = 'diam'; suara.bunyi('balik'); this.suciBicara(p.kalimat, p.kata, 'sambut'); }
    if (s.ribut === null && papan.daftar.length === 0) this.tatap('suci');
  }
}
