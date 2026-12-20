// Aturan permainan tanpa gambar dan tanpa suara, supaya bisa diuji ribuan kali di Node.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import type { Acak, Isi, Kasus } from './kasus';
import { KASUS, acakDari, buatIsi, catatan, cocok, dibenarkan, isiSel, jawaban, kocok, kriteria, kunciIsi, kunciSel, lolos, luruskan, pilih, ralat, selDipakai, tukar, ucapkan, ucapkanData } from './kasus';
import type { Level } from './level';
import type { Aksi, Jenis, Kalimat, Siapa } from './ucapan';
import { Kantong, NAMA } from './ucapan';

export interface Tanda {
  id: number; siapa: Siapa; jenis: Jenis; teks: string; isi: Isi | null;
  fase: 'bicara' | 'siap';
  /** Huruf yang sudah terucap. */
  huruf: number;
  umur: number; sabar: number;
  /** Serangan: sisa detik sebelum yang bicara tenang. */
  panas: number;
  /** Nomor pilihan yang dibela (untuk pendapat). */
  opsi: number;
  petunjuk: boolean;
}
export type Mode = 'duduk' | 'sembunyi' | 'kesal' | 'napas';
export interface Orang { siapa: Siapa; mode: Mode; lama: number; tanda: Tanda | null; catatan: number; tampil: number; rantai: number; bisu: number }
export interface Catatan { id: number; teks: string; siapa: Siapa; isi: Isi; basi: boolean; coret: boolean }
export interface Statistik { benar: Record<Aksi, number>; salah: Record<Aksi, number>; motong: number; terpancing: number; dicuekin: number; petunjuk: number; undang: number; potong: number; jam: boolean; kompak: number; salahUrut: number; basi: number }

export type Peristiwa =
  | { t: 'bicara'; tanda: Tanda }
  | { t: 'siap'; tanda: Tanda }
  | { t: 'tenang'; tanda: Tanda }
  | { t: 'benar'; aksi: Aksi; tanda: Tanda; kata: string; kalimat: Kalimat; catatan?: Catatan; sel: string[] }
  | { t: 'salah'; aksi: Aksi; tanda: Tanda; alasan: string; sel: string[] }
  | { t: 'motong'; tanda: Tanda }
  | { t: 'terpancing'; tanda: Tanda }
  | { t: 'petunjuk'; tanda: Tanda; sel: string[]; kata: string }
  | { t: 'kesal'; siapa: Siapa; tanda: Tanda }
  | { t: 'undang'; siapa: Siapa; kata: string }
  | { t: 'sembunyi'; siapa: Siapa }
  | { t: 'napas'; siapa: Siapa }
  | { t: 'digilir'; siapa: Siapa; kata: string }
  | { t: 'keterusan'; siapa: Siapa }
  | { t: 'ribut'; a: Tanda; b: Tanda }
  | { t: 'ralat'; c: string; a: number; b: number; basi: number; kata: string }
  | { t: 'coret'; id: number }
  | { t: 'catatan-aman'; id: number }
  | { t: 'separuh' }
  | { t: 'ingat-waktu'; kata: string }
  | { t: 'potong-waktu' }
  | { t: 'bel-siap' }
  | { t: 'colek'; siapa: Siapa }
  | { t: 'simpulan'; habis: boolean }
  | { t: 'bubar' };

export interface Kartu { urut: number; label: string; teks: string; sudah: boolean }
export interface Hasil { tepat: boolean; merata: boolean; adem: boolean; bintang: number; pilihan: number; terbaik: number; suhu: number; diam: Siapa[] }

export const SUHU = { awal: 22, min: 19, adem: 28, bubar: 40 };
const TEPAT: Record<Jenis, Aksi> = { benar: 'catat', data: 'catat', salah: 'luruskan', lantur: 'parkir', opini: 'tanya', serang: 'tanya' };
/** Kecepatan bicara, huruf per detik. */
const CEPAT: Record<Siapa, number> = { bagas: 30, rara: 19, dito: 24, vina: 30, nanda: 32, nomor7: 25 };
const PANAS = 3, NAPAS = 1.9, RANTAI = 4;

export class Sim {
  readonly level: Level; kasus: Kasus; readonly orang: Orang[]; readonly catatan: Catatan[] = []; readonly r: Acak;
  fase: 'diskusi' | 'simpulan' | 'urut' | 'selesai' | 'bubar' = 'diskusi';
  sisa: number; suhu: number; kompak = 0; parkir = 0; belSiap = false;
  /** Sel lembar kasus yang belum terisi. */
  readonly tertutup = new Set<string>();
  ribut: { a: number; b: number } | null = null;
  jamTerbuka = 0; kartu: Kartu[] = []; pilihan = -1;
  readonly stat: Statistik = { benar: nol(), salah: nol(), motong: 0, terpancing: 0, dicuekin: 0, petunjuk: 0, undang: 0, potong: 0, jam: false, kompak: 0, salahUrut: 0, basi: 0 };
  private lewat = 0; private jeda = 1.1; private nomor = 0; private tumpukan: Jenis[]; private antre: Jenis[]; private sudah = new Set<string>(); private k: Kantong; private q: Peristiwa[] = [];
  private terakhir: Siapa | null = null; private kubu: number[]; private separuh = false; private diralat = false; private dipotong = false; private mulaiDominan = 3; private lanjutan: { siapa: Siapa; tunda: number; opsi: number; tenang: boolean }[] = [];

  constructor(level: Level, benih: number, acakPilihan = true) {
    this.level = level; this.r = acakDari(benih); this.k = new Kantong(this.r);
    const k = KASUS.find((x) => x.id === level.kasus)!; this.kasus = acakPilihan ? tukar(k, this.r) : k;
    this.sisa = level.waktu; this.suhu = level.suhu ?? SUHU.awal; this.kubu = [...(level.kubu ?? [])]; this.tumpukan = []; this.antre = [...(level.awal ?? [])];
    this.orang = level.peserta.map((siapa) => ({ siapa, mode: siapa === level.pemalu ? 'sembunyi' : 'duduk', lama: 0, tanda: null, catatan: 0, tampil: 0, rantai: 0, bisu: 0 }));
    // sel kosong selalu yang menentukan jawaban, supaya mengajak yang diam memang perlu
    const j = jawaban(this.kasus)[0], calon = kocok(this.r, [kunciSel(this.kasus.batas.id, j), kunciSel(this.kasus.utama, j), kunciSel(this.kasus.utama, [0, 1, 2].find((i) => i !== j && lolos(this.kasus, i))!)]);
    for (let i = 0; i < (level.kosong ?? 0); i++) this.tertutup.add(calon[i]);
  }
  ambil(): Peristiwa[] { const q = this.q; this.q = []; return q; }
  cari(siapa: Siapa): Orang { return this.orang.find((o) => o.siapa === siapa)!; }
  tandaKe(id: number): Tanda | null { return this.orang.find((o) => o.tanda?.id === id)?.tanda ?? null; }
  /** Catatan yang masih berlaku. */
  get sah(): number { return this.catatan.filter((c) => !c.basi).length; }
  private kirim(p: Peristiwa): void { this.q.push(p); }
  private panaskan(n: number): void {
    this.suhu = Math.max(SUHU.min, this.suhu + n);
    if (this.suhu >= SUHU.bubar && this.fase === 'diskusi') { this.suhu = SUHU.bubar; this.fase = 'bubar'; this.kirim({ t: 'bubar' }); }
  }

  // ---------- waktu berjalan ----------
  maju(dt: number): void {
    if (this.fase !== 'diskusi') return;
    this.lewat += dt; this.sisa -= dt; this.jamTerbuka = Math.max(0, this.jamTerbuka - dt);
    const L = this.level;
    if (!this.separuh && this.sisa <= L.waktu / 2 && L.no !== 1) { this.separuh = true; this.jamTerbuka = 9; this.kirim({ t: 'separuh' }); }
    if (L.potong && !this.dipotong && this.catatan.length >= L.potong) { this.dipotong = true; if (this.sisa > 32) { this.sisa = 32; this.separuh = true; this.kirim({ t: 'potong-waktu' }); } }
    if (L.ralat && !this.diralat && this.catatan.length >= L.ralat) this.lakukanRalat();
    if (this.sisa <= 0) { this.sisa = 0; this.tutup(true); return; }
    this.panaskan((gerah(L.no) + (this.ribut ? 0.5 : 0)) * dt); if (this.fase !== 'diskusi') return; // makin lama rapat, makin gerah
    for (const o of this.orang) this.urus(o, dt);
    if (this.fase === 'diskusi') this.atur(dt);
  }
  private urus(o: Orang, dt: number): void {
    o.lama = Math.max(0, o.lama - dt); o.bisu = Math.max(0, o.bisu - dt);
    const t = o.tanda;
    if (t) {
      if (t.fase === 'bicara') {
        t.huruf = Math.min(t.teks.length, t.huruf + CEPAT[o.siapa] * dt);
        if (t.huruf >= t.teks.length) { t.fase = 'siap'; this.kirim({ t: 'siap', tanda: t }); }
      } else if (t.panas > 0) { t.panas -= dt; if (t.panas <= 0) { t.panas = 0; this.kirim({ t: 'tenang', tanda: t }); } }
      else {
        t.umur += dt;
        if (t.umur > t.sabar) { // dicuekin terlalu lama
          o.tanda = null; o.mode = 'kesal'; o.lama = 4.5; o.rantai = 0; this.kompak = 0; this.stat.dicuekin++; this.lepasRibut(t.id);
          this.kirim({ t: 'kesal', siapa: o.siapa, tanda: t }); this.panaskan(3);
        }
      }
      return;
    }
    if (o.mode === 'kesal' && o.lama <= 0) { o.mode = 'duduk'; }
    if (o.mode === 'napas' && o.lama <= 0) { // kesempatan memberi giliran lewat
      o.mode = 'duduk';
      if (--o.rantai > 0) this.munculkan(o, this.ambilJenis(true)); else { o.bisu = 9; this.kirim({ t: 'keterusan', siapa: o.siapa }); this.panaskan(2.2); this.kompak = 0; }
    }
    if (o.siapa === this.level.pemalu && o.mode === 'duduk' && o.tampil > 0 && o.lama <= 0) { o.mode = 'sembunyi'; this.kirim({ t: 'sembunyi', siapa: o.siapa }); }
  }
  // ---------- sutradara: siapa bicara berikutnya ----------
  private atur(dt: number): void {
    for (const l of this.lanjutan) l.tunda -= dt;
    const l = this.lanjutan.find((x) => x.tunda <= 0);
    if (l) { this.lanjutan.splice(this.lanjutan.indexOf(l), 1); this.jelaskan(l); }
    this.jeda -= dt;
    const sibuk = this.orang.filter((o) => o.tanda || o.mode === 'napas'), bicara = this.orang.some((o) => o.tanda?.fase === 'bicara' || o.mode === 'napas') || this.lanjutan.length > 0;
    if (bicara || this.jeda > 0) return;
    if (this.kubu.length && this.catatan.length >= this.kubu[0]) { if (sibuk.length) return; this.kubu.shift(); if (this.adu()) return; } // panggung dikosongkan dulu sebelum ribut
    if (sibuk.length >= this.serentak()) return;
    const D = this.level.dominan ? this.cari(this.level.dominan) : null;
    if (D) this.mulaiDominan--;
    if (D && D.bisu <= 0 && D.mode === 'duduk' && !D.tanda && this.mulaiDominan <= 0) { D.rantai = RANTAI; this.mulaiDominan = 6; this.munculkan(D, this.ambilJenis(true)); return; }
    const jenis = this.ambilJenis(false), o = this.pilihOrang(jenis); if (!o) { this.jeda = 0.4; this.antre.unshift(jenis); return; }
    this.munculkan(o, jenis);
  }
  /** Papan bertambah pelan-pelan: awal level selalu satu dulu. */
  private serentak(): number { const n = this.level.serentak; return this.lewat < 8 ? 1 : this.lewat < 24 ? Math.min(2, n) : n; }
  private ambilJenis(dominan: boolean): Jenis {
    if (!dominan && this.antre.length) return this.antre.shift()!;
    if (!this.tumpukan.length) this.tumpukan = kocok(this.r, Object.entries(this.level.kartu).flatMap(([j, n]) => Array<Jenis>(n!).fill(j as Jenis)));
    let i = this.tumpukan.length - 1; if (dominan) { const k = this.tumpukan.findLastIndex((j) => j !== 'serang'); if (k >= 0) i = k; else return 'lantur'; }
    return this.tumpukan.splice(i, 1)[0];
  }
  private pilihOrang(jenis: Jenis): Orang | null {
    let a = this.orang.filter((o) => !o.tanda && o.mode === 'duduk' && o.bisu <= 0 && o.siapa !== this.level.pemalu); if (!a.length) return null;
    const lain = a.filter((o) => o.siapa !== this.terakhir); if (lain.length) a = lain;
    const bobot = (o: Orang) => (jenis === 'lantur' ? { nanda: 3, dito: 3, bagas: 2, vina: 2, rara: 0.3, nomor7: 2 }[o.siapa] : jenis === 'serang' ? { vina: 5, bagas: 2, nomor7: 2, dito: 0.6, nanda: 0.4, rara: 0 }[o.siapa] : o.catatan === 0 ? 6 : 1) / (1 + o.tampil * 0.45);
    let x = this.r() * a.reduce((s, o) => s + bobot(o), 0); for (const o of a) { x -= bobot(o); if (x <= 0) return o; } return a[a.length - 1];
  }
  private tandai(o: Orang, jenis: Jenis, teks: string, isi: Isi | null, opsi = -1): Tanda {
    const t: Tanda = { id: ++this.nomor, siapa: o.siapa, jenis, teks, isi, fase: 'bicara', huruf: 0, umur: 0, sabar: this.level.sabar, panas: jenis === 'serang' ? PANAS : 0, opsi, petunjuk: false };
    o.tanda = t; o.mode = 'duduk'; o.tampil++; this.terakhir = o.siapa; if (isi) this.sudah.add(kunciIsi(isi)); this.jeda = this.level.jeda[0] + this.r() * (this.level.jeda[1] - this.level.jeda[0]);
    this.kirim({ t: 'bicara', tanda: t }); return t;
  }
  private buat(benar: boolean, tentang?: number): Isi { return buatIsi(this.kasus, benar, this.r, { sulit: this.level.sulit, tertutup: this.tertutup, sudah: this.sudah, tentang }); }
  private munculkan(o: Orang, jenis: Jenis): void {
    if (jenis === 'benar' || jenis === 'salah') { const p = this.buat(jenis === 'benar'); this.tandai(o, jenis, ucapkan(this.kasus, p), p); return; }
    if (jenis === 'opini') { const i = Math.floor(this.r() * 3); this.tandai(o, 'opini', this.k.orang(o.siapa, 'opini', this.kasus.opsi[i]), null, i); return; }
    if (jenis === 'data') { this.beriData(o); return; }
    this.tandai(o, jenis, this.k.orang(o.siapa, jenis === 'serang' ? 'serang' : 'lantur'), null);
  }
  private beriData(o: Orang): void {
    const sel = [...this.tertutup][0]; if (!sel) { this.munculkan(o, 'benar'); return; }
    const c = this.kasus.kriteria.find((x) => sel.startsWith(x.id))!, p = isiSel(this.kasus, c.id, Number(sel.slice(c.id.length)));
    this.tandai(o, 'data', ucapkanData(this.kasus, p), p);
  }
  /** Dua orang mengangkat papan yang saling bertentangan. */
  private adu(): boolean {
    const a = kocok(this.r, this.orang.filter((o) => !o.tanda && o.mode === 'duduk' && o.siapa !== this.level.pemalu)); if (a.length < 2) return false;
    const p = this.buat(true), n = p.j === 'batas' ? null : kriteria(this.kasus, p.c).nilai;
    const q: Isi = p.j === 'batas' ? { ...p, ok: !p.ok } : p.j === 'angka' ? { ...p, n: pilih(this.r, n!.filter((x) => x !== p.n)) } : p.j === 'paling' ? { ...p, i: pilih(this.r, [0, 1, 2].filter((i) => i !== p.i)) } : { ...p, rendah: !p.rendah };
    const x = this.tandai(a[0], 'benar', ucapkan(this.kasus, p), p), y = this.tandai(a[1], 'salah', ucapkan(this.kasus, q), q);
    this.ribut = { a: x.id, b: y.id }; this.kirim({ t: 'ribut', a: x, b: y }); return true;
  }
  private lepasRibut(id: number): void { if (this.ribut && (this.ribut.a === id || this.ribut.b === id)) this.ribut = null; }
  /** Jawaban setelah ditanya alasannya. */
  private jelaskan(l: { siapa: Siapa; opsi: number; tenang: boolean }): void {
    const o = this.cari(l.siapa); if (o.tanda) return;
    const x = this.r();
    if (l.tenang || x < 0.55) { const p = this.buat(true, l.opsi < 0 ? undefined : l.opsi); this.tandai(o, 'benar', ucapkan(this.kasus, p), p); }
    else if (x < 0.74) { const p = this.buat(false, l.opsi < 0 ? undefined : l.opsi); this.tandai(o, 'salah', ucapkan(this.kasus, p), p); }
    else this.tandai(o, 'lantur', this.k.orang(o.siapa, 'ngawur'), null);
  }
  private lakukanRalat(): void {
    let q: ReturnType<typeof ralat> | undefined;
    for (let i = 0; i < 30; i++) { const x = ralat(this.kasus, this.r); if (x && !this.tertutup.has(kunciSel(x.c, x.a)) && !this.tertutup.has(kunciSel(x.c, x.b))) { q = x; break; } }
    this.diralat = true; if (!q) return;
    this.kasus = q.kasus; let basi = 0;
    for (const c of this.catatan) if (!cocok(this.kasus, c.isi)) { c.basi = true; basi++; }
    for (const o of this.orang) { const t = o.tanda; if (t?.isi && (t.jenis === 'benar' || t.jenis === 'salah')) t.jenis = cocok(this.kasus, t.isi) ? 'benar' : 'salah'; }
    this.sudah.clear(); this.kirim({ t: 'ralat', c: q.c, a: q.a, b: q.b, basi, kata: this.k.suci('ralat', {}) });
  }

  // ---------- tindakan pemain ----------
  aksi(id: number, a: Aksi): void {
    if (this.fase !== 'diskusi') return;
    const o = this.orang.find((x) => x.tanda?.id === id); if (!o) return;
    const t = o.tanda!, n = NAMA[o.siapa], sel = t.isi ? selDipakai(this.kasus, t.isi) : [];
    if (t.fase === 'bicara') { t.huruf = Math.max(0, t.huruf - 6); this.kompak = 0; this.stat.motong++; this.kirim({ t: 'motong', tanda: t }); this.panaskan(1.8); return; }
    if (t.panas > 0) { t.panas = PANAS; this.kompak = 0; this.stat.terpancing++; this.kirim({ t: 'terpancing', tanda: t }); this.panaskan(3); return; }
    const mau = TEPAT[t.jenis];
    if (a !== mau && a === 'tanya') { // bertanya tidak pernah salah, tetapi makan waktu
      t.umur = Math.max(0, t.umur - 5); this.stat.petunjuk++;
      const kata = t.jenis === 'lantur' ? `${n}: "Eh, tidak nyambung, ya?"` : t.jenis === 'data' ? `${n}: "Angka ini belum ada di lembarmu."` : `${n}: "Coba lihat lembar kasus."`;
      if (!t.petunjuk) this.panaskan(0.3); t.petunjuk = true; this.kirim({ t: 'petunjuk', tanda: t, sel, kata }); return;
    }
    o.tanda = null; this.lepasRibut(t.id);
    if (a !== mau) { this.keliru(o, t, a, sel); return; }
    this.stat.benar[a]++; this.kompak++; this.stat.kompak = Math.max(this.stat.kompak, this.kompak); this.panaskan(-0.3 - Math.min(this.kompak, 8) * 0.04 - Math.max(0, this.suhu - 26) * 0.07); // makin panas makin terasa redanya
    let c: Catatan | undefined, kalimat: Kalimat = a, k = '';
    if (a === 'catat' || a === 'luruskan') {
      const isi = dibenarkan(this.kasus, t.isi!); if (a === 'luruskan') k = luruskan(this.kasus, t.isi!);
      if (t.jenis === 'data') for (const s of sel) this.tertutup.delete(s);
      c = { id: t.id, teks: catatan(this.kasus, t.isi!), siapa: o.siapa, isi, basi: false, coret: false }; this.catatan.push(c); o.catatan++;
    } else if (a === 'parkir') this.parkir++;
    else { if (t.jenis === 'serang') kalimat = 'tenang'; this.lanjutan.push({ siapa: o.siapa, tunda: 0.9, opsi: t.jenis === 'serang' ? -1 : t.opsi, tenang: t.jenis === 'serang' }); }
    this.kirim({ t: 'benar', aksi: a, tanda: t, kata: this.k.suci(kalimat, { n, k }), kalimat, catatan: c, sel });
    this.setelah(o, a === 'tanya'); this.cekBel();
  }
  private keliru(o: Orang, t: Tanda, a: Aksi, sel: string[]): void {
    this.stat.salah[a]++; this.kompak = 0;
    const alasan = t.jenis === 'salah' ? `Angkanya keliru. ${luruskan(this.kasus, t.isi!)}`
      : t.jenis === 'benar' ? (a === 'luruskan' ? 'Datanya sudah benar. Cocok dengan lembar kasus.' : 'Itu data penting. Seharusnya dicatat.')
      : t.jenis === 'data' ? 'Itu data yang belum ada di lembar. Seharusnya dicatat.'
      : t.jenis === 'lantur' ? (a === 'catat' ? 'Itu di luar topik. Catatanmu jadi penuh cerita.' : 'Tidak ada angka yang perlu diluruskan. Parkir saja.')
      : t.jenis === 'opini' ? 'Alasannya belum ada. Tanya dulu.' : 'Kritiknya belum jelas. Tanya dulu maksudnya.';
    this.kirim({ t: 'salah', aksi: a, tanda: t, alasan, sel }); this.panaskan(3.2); this.setelah(o, false);
  }
  /** Yang dominan langsung menarik napas untuk lanjut bicara; yang pemalu tinggal sebentar lalu sembunyi lagi. */
  private setelah(o: Orang, ditanya: boolean): void {
    if (o.rantai > 0 && !ditanya) { o.mode = 'napas'; o.lama = NAPAS; this.kirim({ t: 'napas', siapa: o.siapa }); }
    else if (o.siapa === this.level.pemalu) o.lama = 7;
  }
  private cekBel(): void { if (!this.belSiap && this.sah >= this.level.target) { this.belSiap = true; this.kirim({ t: 'bel-siap' }); } }
  sentuhOrang(siapa: Siapa): void {
    if (this.fase !== 'diskusi') return;
    const o = this.cari(siapa), n = NAMA[siapa];
    if (o.tanda) { this.aksi(o.tanda.id, 'tanya'); return; }
    if (o.mode === 'sembunyi') { o.mode = 'duduk'; o.lama = 99; this.stat.undang++; this.kirim({ t: 'undang', siapa, kata: this.k.suci('undang', { n }) }); this.panaskan(-0.4); this.munculkan(o, this.tertutup.size ? 'data' : this.r() < 0.7 ? 'benar' : 'salah'); o.lama = 7; return; }
    if (o.mode === 'napas') { o.mode = 'duduk'; o.lama = 0; o.rantai = 0; o.bisu = 17; this.stat.potong++; this.kompak++; this.jeda = 0.5; this.kirim({ t: 'digilir', siapa, kata: this.k.suci('potong', { n }) }); this.panaskan(-1.6); return; }
    this.kirim({ t: 'colek', siapa });
  }
  sentuhJam(): boolean {
    if (this.fase !== 'diskusi' || this.jamTerbuka <= 0) return false;
    this.jamTerbuka = 0; this.stat.jam = true; this.panaskan(-1.5); this.kirim({ t: 'ingat-waktu', kata: this.k.suci('waktu', {}) }); return true;
  }
  sentuhCatatan(id: number): void {
    const c = this.catatan.find((x) => x.id === id); if (!c || c.coret || this.fase !== 'diskusi') return;
    if (c.basi) { for (const x of this.catatan) if (x.teks === c.teks) x.coret = true; this.kirim({ t: 'coret', id }); this.panaskan(-0.5); } else this.kirim({ t: 'catatan-aman', id });
  }
  sentuhBel(): boolean { if (this.fase !== 'diskusi' || !this.belSiap) return false; this.tutup(false); return true; }

  // ---------- penutup ----------
  private tutup(habis: boolean): void {
    this.stat.basi = this.catatan.filter((c) => c.basi && !c.coret).length; if (this.stat.basi) this.suhu = Math.min(SUHU.bubar - 1, this.suhu + this.stat.basi * 1.2);
    for (const o of this.orang) { o.tanda = null; o.mode = 'duduk'; } this.ribut = null; this.lanjutan = [];
    this.fase = 'simpulan'; this.kirim({ t: 'simpulan', habis });
  }
  /** Memilih usulan, lalu menyusun penutup: poin, alasan, data, ajakan. */
  putuskan(i: number): void {
    if (this.fase !== 'simpulan') return;
    const k = this.kasus, b = kriteria(k, k.batas.id), u = kriteria(k, k.utama), o = k.opsi[i], sah = lolos(k, i), lawan = [0, 1, 2].filter((x) => x !== i && lolos(k, x));
    const unggul = lawan.every((x) => (u.bagus === 'rendah' ? u.nilai[i] < u.nilai[x] : u.nilai[i] > u.nilai[x])), baik = u.bagus === 'rendah' ? u.paling.rendah : u.paling.tinggi;
    const alasan = sah ? (unggul ? `Alasannya, ${o} ${k.batas.lolos} dan ${baik} di antara yang lolos.` : `Alasannya, ${o} ${k.batas.lolos}.`) : `Alasannya, saya suka ${o}, walaupun ${k.batas.gugur}.`;
    const teks = [`Saya mengusulkan ${o}.`, alasan, `Datanya: ${b.nama.toLowerCase()} ${b.sebut(b.nilai[i])}, ${u.nama.toLowerCase()} ${u.sebut(u.nilai[i])}.`, 'Kalau semua setuju, kita putuskan sekarang. Ada tambahan?'];
    this.pilihan = i; this.kartu = kocok(this.r, teks.map((t, urut) => ({ urut, label: ['Poin', 'Alasan', 'Data', 'Ajakan'][urut], teks: t, sudah: false })));
    if (this.kartu.every((c, x) => c.urut === x)) this.kartu.reverse();
    this.fase = 'urut';
  }
  /** Mengetuk kartu penutup. Benar kalau itu urutan berikutnya. */
  ketuk(i: number): boolean {
    if (this.fase !== 'urut') return false;
    const c = this.kartu[i]; if (!c || c.sudah) return false;
    if (c.urut !== this.kartu.filter((x) => x.sudah).length) { this.stat.salahUrut++; this.suhu = Math.min(SUHU.bubar - 1, this.suhu + 0.8); return false; }
    c.sudah = true; if (this.kartu.every((x) => x.sudah)) this.fase = 'selesai'; return true;
  }
  hasil(): Hasil {
    const terbaik = jawaban(this.kasus)[0], tepat = this.fase !== 'bubar' && this.pilihan === terbaik, diam = this.orang.filter((o) => o.catatan === 0).map((o) => o.siapa), merata = this.fase !== 'bubar' && diam.length === 0, adem = this.fase !== 'bubar' && this.suhu <= SUHU.adem;
    return { tepat, merata, adem, bintang: +tepat + +merata + +adem, pilihan: this.pilihan, terbaik, suhu: this.suhu, diam };
  }
}
const gerah = (no: number): number => (no === 0 ? 0.07 : 0.02 + no * 0.006);
function nol(): Record<Aksi, number> { return { catat: 0, parkir: 0, luruskan: 0, tanya: 0 }; }
