// Kasus diskusi. Setiap ucapan soal angka dibuat dari tabel, jadi benar atau salahnya selalu bisa dihitung.
// Author : Zainul - Engineer PT. Elmecon Multikencana

export type Acak = () => number;
/** Pengacak berbenih (mulberry32): benih sama menghasilkan diskusi yang sama, supaya bisa diuji. */
export function acakDari(benih: number): Acak {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pilih = <T>(r: Acak, a: readonly T[]): T => a[Math.floor(r() * a.length)];
export function kocok<T>(r: Acak, a: readonly T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

type Tiga<T> = readonly [T, T, T];
export interface Kriteria {
  id: string;
  /** Judul baris di lembar kasus. */
  nama: string;
  /** Isi sel tabel, singkat. */
  sel: (n: number) => string;
  /** Bentuk terpendek untuk buku catatan; # diganti isi sel. */
  ringkas: string;
  /** Cara menyebut angkanya dalam kalimat. */
  sebut: (n: number) => string;
  nilai: Tiga<number>;
  /** Nilai mana yang lebih bagus. */
  bagus: 'rendah' | 'tinggi';
  /** "{o} sewanya {v}" */
  kalimat: (opsi: string, nilai: string) => string;
  paling: { rendah: string; tinggi: string };
  lebih: { rendah: string; tinggi: string };
}
export interface Kasus {
  id: string;
  judul: string;
  situasi: string;
  opsi: Tiga<string>;
  kriteria: readonly Kriteria[];
  /** Syarat mutlak: pilihan yang melanggar langsung gugur. */
  batas: { id: string; op: 'maks' | 'min'; n: number; teks: string; lolos: string; gugur: string };
  /** Setelah syarat lolos, menangkan kriteria ini. */
  utama: string;
  tujuan: string;
}

export const kriteria = (k: Kasus, id: string): Kriteria => {
  const c = k.kriteria.find((x) => x.id === id);
  if (!c) throw new Error(`kriteria ${id} tidak ada di ${k.id}`);
  return c;
};
export const lolos = (k: Kasus, i: number): boolean => {
  const n = kriteria(k, k.batas.id).nilai[i];
  return k.batas.op === 'maks' ? n <= k.batas.n : n >= k.batas.n;
};
/** Semua pilihan terbaik (harus tepat satu, dijaga oleh pengujian). */
export function jawaban(k: Kasus): number[] {
  const u = kriteria(k, k.utama), sah = [0, 1, 2].filter((i) => lolos(k, i));
  const t = u.bagus === 'rendah' ? Math.min(...sah.map((i) => u.nilai[i])) : Math.max(...sah.map((i) => u.nilai[i]));
  return sah.filter((i) => u.nilai[i] === t);
}
/** Menukar baris pilihan: susunan angkanya sama, jawabannya berpindah. Dipakai latihan harian dan saat mengulang. */
export function tukar(k: Kasus, r: Acak): Kasus {
  const p = kocok(r, [0, 1, 2]);
  return { ...k, kriteria: k.kriteria.map((c) => ({ ...c, nilai: [c.nilai[p[0]], c.nilai[p[1]], c.nilai[p[2]]] as Tiga<number> })) };
}

// ---------- ucapan tentang angka ----------
/** Isi sebuah ucapan faktual. Disimpan sebagai data, bukan teks, supaya bisa diperiksa ulang ketika angkanya diralat. */
export type Isi =
  | { j: 'angka'; c: string; i: number; n: number }
  | { j: 'paling'; c: string; i: number; rendah: boolean }
  | { j: 'lebih'; c: string; a: number; b: number; rendah: boolean }
  | { j: 'batas'; i: number; ok: boolean };
/** Sel tabel, misalnya "sewa1". */
export const kunciSel = (c: string, i: number): string => `${c}${i}`;
const ujung = (n: readonly number[], rendah: boolean): number => n.indexOf(rendah ? Math.min(...n) : Math.max(...n));
const kecil = (s: string): string => s[0].toLowerCase() + s.slice(1);

/** Benar atau salah menurut tabel yang berlaku sekarang. */
export function cocok(k: Kasus, p: Isi): boolean {
  if (p.j === 'batas') return lolos(k, p.i) === p.ok;
  const n = kriteria(k, p.c).nilai;
  if (p.j === 'angka') return n[p.i] === p.n;
  if (p.j === 'paling') return ujung(n, p.rendah) === p.i && n.filter((x) => x === n[p.i]).length === 1;
  return p.rendah ? n[p.a] < n[p.b] : n[p.a] > n[p.b];
}
/** Sel yang harus terbaca di lembar kasus supaya ucapan ini bisa diperiksa. */
export function selDipakai(k: Kasus, p: Isi): string[] {
  if (p.j === 'batas') return [kunciSel(k.batas.id, p.i)];
  if (p.j === 'angka') return [kunciSel(p.c, p.i)];
  if (p.j === 'paling') return [0, 1, 2].map((i) => kunciSel(p.c, i));
  return [kunciSel(p.c, p.a), kunciSel(p.c, p.b)];
}
export function ucapkan(k: Kasus, p: Isi): string {
  if (p.j === 'batas') return `${k.opsi[p.i]} ${p.ok ? k.batas.lolos : k.batas.gugur}.`;
  const c = kriteria(k, p.c);
  if (p.j === 'angka') return c.kalimat(k.opsi[p.i], c.sebut(p.n));
  if (p.j === 'paling') return `Yang ${p.rendah ? c.paling.rendah : c.paling.tinggi} itu ${k.opsi[p.i]}.`;
  const kata = p.rendah ? c.lebih.rendah : c.lebih.tinggi;
  return `${k.opsi[p.a]} ${kata} ${kata.startsWith('lebih') ? 'daripada' : 'dari'} ${k.opsi[p.b]}.`;
}
/** Kalimat pelurusan dengan angka yang benar dari lembar kasus. */
export function luruskan(k: Kasus, p: Isi): string {
  if (p.j === 'batas') { const b = kriteria(k, k.batas.id); return `${k.opsi[p.i]} ${b.sebut(b.nilai[p.i])}, batasnya ${b.sebut(k.batas.n)}.`; }
  const c = kriteria(k, p.c), n = c.nilai;
  if (p.j === 'angka') return c.kalimat(k.opsi[p.i], c.sebut(n[p.i]));
  if (p.j === 'paling') { const i = ujung(n, p.rendah); return `Yang ${p.rendah ? c.paling.rendah : c.paling.tinggi} itu ${k.opsi[i]}, ${c.sebut(n[i])}.`; }
  return `${k.opsi[p.a]} ${c.sebut(n[p.a])}, ${k.opsi[p.b]} ${c.sebut(n[p.b])}.`;
}
/** Catatan pendek di buku, selalu ditulis dengan data yang benar. */
export function catatan(k: Kasus, p: Isi): string {
  if (p.j === 'batas') return `${k.opsi[p.i]} ${lolos(k, p.i) ? k.batas.lolos : k.batas.gugur}`;
  const c = kriteria(k, p.c), n = c.nilai;
  if (p.j === 'angka') return `${k.opsi[p.i]}: ${c.ringkas.replace('#', c.sel(n[p.i]))}`;
  if (p.j === 'paling') return `${k.opsi[ujung(n, p.rendah)]} ${p.rendah ? c.paling.rendah : c.paling.tinggi}`;
  return `${k.opsi[p.a]} ${n[p.a] < n[p.b] ? c.lebih.rendah : c.lebih.tinggi} dari ${k.opsi[p.b]}`;
}
/** Isi yang benar dan tertulis di buku, dipakai untuk memeriksa catatan basi setelah ralat. */
export function dibenarkan(k: Kasus, p: Isi): Isi {
  if (cocok(k, p)) return p;
  if (p.j === 'batas') return { ...p, ok: lolos(k, p.i) };
  const n = kriteria(k, p.c).nilai;
  if (p.j === 'angka') return { ...p, n: n[p.i] };
  if (p.j === 'paling') return { ...p, i: ujung(n, p.rendah) };
  return { ...p, rendah: n[p.a] < n[p.b] };
}
/** Kunci supaya hal yang sama tidak dibahas dua kali dalam satu diskusi. */
export const kunciIsi = (p: Isi): string => (p.j === 'batas' ? `batas${p.i}` : p.j === 'angka' ? `${p.c}${p.i}` : p.j === 'paling' ? `${p.c}p${+p.rendah}` : `${p.c}b${Math.min(p.a, p.b)}${Math.max(p.a, p.b)}`);

export interface Syarat { sulit: number; tertutup?: ReadonlySet<string>; sudah?: ReadonlySet<string>; tentang?: number }
/** Membuat satu ucapan faktual yang bisa diperiksa di lembar kasus. `benar=false` pasti bertentangan dengan tabel. */
export function buatIsi(k: Kasus, benar: boolean, r: Acak, { sulit, tertutup, sudah, tentang }: Syarat): Isi {
  const semua: Isi[] = [];
  for (const c of k.kriteria) {
    const unik = new Set(c.nilai).size === 3;
    for (let i = 0; i < 3; i++) {
      for (const n of new Set(c.nilai)) semua.push({ j: 'angka', c: c.id, i, n });
      if (unik) for (const rendah of [true, false]) semua.push({ j: 'paling', c: c.id, i, rendah });
      if (unik && sulit > 0) for (let b = 0; b < 3; b++) if (b !== i) for (const rendah of [true, false]) semua.push({ j: 'lebih', c: c.id, a: i, b, rendah });
    }
  }
  if (sulit > 0) for (let i = 0; i < 3; i++) for (const ok of [true, false]) semua.push({ j: 'batas', i, ok });
  const utama = (p: Isi) => (p.j === 'lebih' ? p.a : p.i);
  let boleh = semua.filter((p) => cocok(k, p) === benar && !selDipakai(k, p).some((x) => tertutup?.has(x)) && (tentang === undefined || utama(p) === tentang));
  const segar = boleh.filter((p) => !sudah?.has(kunciIsi(p)));
  if (segar.length) boleh = segar;
  // jenis kalimat dipilih dulu supaya tidak didominasi perbandingan
  const jenis = [...new Set(boleh.map((p) => p.j))], bobot = { angka: 4, paling: 3, lebih: 1.6, batas: 1.6 };
  let x = r() * jenis.reduce((s, j) => s + bobot[j], 0), j = jenis[0];
  for (const q of jenis) { x -= bobot[q]; if (x <= 0) { j = q; break; } }
  return pilih(r, boleh.filter((p) => p.j === j));
}
/** Data baru untuk sel yang masih kosong di lembar kasus. */
export const isiSel = (k: Kasus, c: string, i: number): Isi => ({ j: 'angka', c, i, n: kriteria(k, c).nilai[i] });
export function ucapkanData(k: Kasus, p: Isi): string {
  const t = ucapkan(k, p), nama = k.opsi.some((o) => t.startsWith(o));
  return `Sudah saya cek: ${nama ? t : kecil(t)}`;
}

/** Ralat: angka dua pilihan ternyata tertukar, dan jawaban terbaiknya ikut berubah. */
export interface Ralat { kasus: Kasus; c: string; a: number; b: number }
export function ralat(k: Kasus, r: Acak): Ralat {
  const lama = jawaban(k)[0], calon: Ralat[] = [];
  for (const c of k.kriteria) for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
    if (c.nilai[a] === c.nilai[b]) continue;
    const n = [...c.nilai]; [n[a], n[b]] = [n[b], n[a]];
    const kasus: Kasus = { ...k, kriteria: k.kriteria.map((x) => (x === c ? { ...x, nilai: n as unknown as Tiga<number> } : x)) }, j = jawaban(kasus);
    if (j.length === 1 && j[0] !== lama) calon.push({ kasus, c: c.id, a, b });
  }
  return pilih(r, calon);
}

// ---------- bank kasus ----------
const rp = (n: number) => `Rp${n} juta`, rb = (n: number) => `Rp${n} ribu`;
const K = (id: string, nama: string, nilai: Tiga<number>, bagus: 'rendah' | 'tinggi', sel: Kriteria['sel'], sebut: Kriteria['sebut'], kalimat: Kriteria['kalimat'], paling: [string, string], lebih: [string, string], ringkas: string): Kriteria =>
  ({ id, nama, nilai, bagus, sel, ringkas, sebut, kalimat, paling: { rendah: paling[0], tinggi: paling[1] }, lebih: { rendah: lebih[0], tinggi: lebih[1] } });
const murah: [string, string] = ['paling murah', 'paling mahal'], lebihMurah: [string, string] = ['lebih murah', 'lebih mahal'];

export const KASUS: readonly Kasus[] = [
  {
    id: 'gudang', judul: 'Gudang Baru', situasi: 'Stok sambal menumpuk di teras kantor. Perusahaan butuh gudang.',
    opsi: ['Bekasi', 'Cikarang', 'Karawang'],
    kriteria: [
      K('sewa', 'Sewa per bulan', [15, 11, 8], 'rendah', (n) => `${n} jt`, rp, (o, v) => `Sewa ${o} ${v}.`, murah, lebihMurah, 'sewa #'),
      K('jarak', 'Jarak ke pelabuhan', [20, 35, 60], 'rendah', (n) => `${n} km`, (n) => `${n} km`, (o, v) => `${o} ke pelabuhan ${v}.`, ['paling dekat', 'paling jauh'], ['lebih dekat', 'lebih jauh'], 'jarak #'),
      K('luas', 'Luas', [300, 450, 600], 'tinggi', (n) => `${n} m²`, (n) => `${n} meter persegi`, (o, v) => `Luas ${o} ${v}.`, ['paling sempit', 'paling luas'], ['lebih sempit', 'lebih luas'], 'luas #'),
    ],
    batas: { id: 'sewa', op: 'maks', n: 12, teks: 'Sewa maksimal Rp12 juta', lolos: 'masuk anggaran', gugur: 'lewat anggaran' },
    utama: 'jarak', tujuan: 'Lalu pilih yang paling dekat pelabuhan',
  },
  {
    id: 'katering', judul: 'Katering Karyawan', situasi: 'Karyawan bosan makan mi instan. Pilih katering untuk 300 orang.',
    opsi: ['Bu Tini', 'Dapur Sari', 'Boga Jaya'],
    kriteria: [
      K('harga', 'Harga per porsi', [14, 18, 22], 'rendah', (n) => `${n} rb`, rb, (o, v) => `${o} ${v} per porsi.`, murah, lebihMurah, 'harga #'),
      K('kapasitas', 'Porsi per hari', [200, 350, 500], 'tinggi', (n) => `${n}`, (n) => `${n} porsi`, (o, v) => `${o} sanggup ${v} sehari.`, ['paling kecil kapasitasnya', 'paling besar kapasitasnya'], ['kalah kapasitas', 'menang kapasitas'], '# porsi'),
      K('rasa', 'Nilai rasa', [9, 8, 7], 'tinggi', (n) => `${n}/10`, (n) => `${n} dari 10`, (o, v) => `Nilai rasa ${o} ${v}.`, ['paling hambar', 'paling enak'], ['lebih hambar', 'lebih enak'], 'rasa #'),
    ],
    batas: { id: 'kapasitas', op: 'min', n: 300, teks: 'Harus sanggup 300 porsi', lolos: 'sanggup 300 porsi', gugur: 'tidak sanggup 300 porsi' },
    utama: 'harga', tujuan: 'Lalu pilih yang paling murah',
  },
  {
    id: 'mesin', judul: 'Mesin Kemas', situasi: 'Bungkus sambal masih dilipat manual sambil menangis. Beli satu mesin.',
    opsi: ['Elang', 'Badak', 'Kancil'],
    kriteria: [
      K('harga', 'Harga mesin', [240, 190, 120], 'rendah', (n) => `${n} jt`, rp, (o, v) => `Mesin ${o} ${v}.`, murah, lebihMurah, 'harga #'),
      K('cepat', 'Bungkus per menit', [90, 70, 40], 'tinggi', (n) => `${n}`, (n) => `${n} bungkus per menit`, (o, v) => `${o} ${v}.`, ['paling lambat', 'paling cepat'], ['lebih lambat', 'lebih cepat'], '#/menit'),
      K('servis', 'Lama servis', [5, 3, 1], 'rendah', (n) => `${n} hari`, (n) => `${n} hari`, (o, v) => `Servis ${o} makan ${v}.`, ['paling singkat servisnya', 'paling lama servisnya'], ['lebih singkat servisnya', 'lebih lama servisnya'], 'servis #'),
    ],
    batas: { id: 'harga', op: 'maks', n: 200, teks: 'Harga maksimal Rp200 juta', lolos: 'masuk anggaran', gugur: 'lewat anggaran' },
    utama: 'cepat', tujuan: 'Lalu pilih yang paling cepat',
  },
  {
    id: 'iklan', judul: 'Iklan Sambal', situasi: 'Sambal level 10 harus terkenal sebelum Lebaran.',
    opsi: ['Video', 'Radio', 'Baliho'],
    kriteria: [
      K('biaya', 'Biaya', [25, 10, 40], 'rendah', (n) => `${n} jt`, rp, (o, v) => `Biaya ${o} ${v}.`, murah, lebihMurah, 'biaya #'),
      K('orang', 'Orang terjangkau', [80, 30, 120], 'tinggi', (n) => `${n} rb`, (n) => `${n} ribu orang`, (o, v) => `${o} menjangkau ${v}.`, ['paling sempit jangkauannya', 'paling luas jangkauannya'], ['lebih sempit jangkauannya', 'lebih luas jangkauannya'], '# orang'),
      K('siap', 'Lama persiapan', [6, 2, 14], 'rendah', (n) => `${n} hari`, (n) => `${n} hari`, (o, v) => `${o} siap dalam ${v}.`, ['paling cepat siap', 'paling lama siapnya'], ['lebih cepat siap', 'lebih lama siapnya'], 'siap #'),
    ],
    batas: { id: 'siap', op: 'maks', n: 7, teks: 'Siap paling lama 7 hari', lolos: 'siap sebelum 7 hari', gugur: 'terlambat dari 7 hari' },
    utama: 'orang', tujuan: 'Lalu pilih jangkauan paling luas',
  },
  {
    id: 'kurir', judul: 'Kurir Sambal', situasi: 'Pelanggan protes botolnya pecah. Pilih kurir baru.',
    opsi: ['Kilat', 'Gesit', 'Santai'],
    kriteria: [
      K('ongkir', 'Ongkos kirim', [18, 14, 9], 'rendah', (n) => `${n} rb`, rb, (o, v) => `Ongkir ${o} ${v}.`, murah, lebihMurah, 'ongkir #'),
      K('hari', 'Lama sampai', [1, 2, 4], 'rendah', (n) => `${n} hari`, (n) => `${n} hari`, (o, v) => `${o} sampai dalam ${v}.`, ['paling cepat sampai', 'paling lama sampai'], ['lebih cepat sampai', 'lebih lama sampai'], 'sampai #'),
      K('pecah', 'Botol pecah', [6, 3, 1], 'rendah', (n) => `${n}%`, (n) => `${n} persen`, (o, v) => `Botol pecah di ${o} ${v}.`, ['paling jarang pecah', 'paling sering pecah'], ['lebih jarang pecah', 'lebih sering pecah'], 'pecah #'),
    ],
    batas: { id: 'hari', op: 'maks', n: 3, teks: 'Sampai paling lama 3 hari', lolos: 'sampai dalam 3 hari', gugur: 'lebih lama dari 3 hari' },
    utama: 'pecah', tujuan: 'Lalu pilih yang paling jarang pecah',
  },
  {
    id: 'cabai', judul: 'Pemasok Cabai', situasi: 'Harga cabai naik turun seperti perasaan. Kunci satu pemasok.',
    opsi: ['Pak Darto', 'Koperasi', 'Tani Makmur'],
    kriteria: [
      K('harga', 'Harga per kg', [32, 38, 45], 'rendah', (n) => `${n} rb`, rb, (o, v) => `Cabai ${o} ${v} per kilo.`, murah, lebihMurah, 'harga #'),
      K('busuk', 'Cabai busuk', [12, 5, 2], 'rendah', (n) => `${n}%`, (n) => `${n} persen`, (o, v) => `Yang busuk di ${o} ${v}.`, ['paling sedikit busuknya', 'paling banyak busuknya'], ['lebih sedikit busuk', 'lebih banyak busuk'], 'busuk #'),
      K('kirim', 'Kiriman per minggu', [3, 2, 1], 'tinggi', (n) => `${n} kali`, (n) => `${n} kali seminggu`, (o, v) => `${o} kirim ${v}.`, ['paling jarang kirim', 'paling sering kirim'], ['lebih jarang kirim', 'lebih sering kirim'], 'kirim #'),
    ],
    batas: { id: 'busuk', op: 'maks', n: 6, teks: 'Cabai busuk maksimal 6%', lolos: 'lolos batas busuk', gugur: 'kebanyakan yang busuk' },
    utama: 'harga', tujuan: 'Lalu pilih yang paling murah',
  },
  {
    id: 'mobil', judul: 'Mobil Operasional', situasi: 'Mobil lama harus didorong tiap pagi. Sewa mobil pengganti.',
    opsi: ['Pikap', 'Van', 'Truk'],
    kriteria: [
      K('sewa', 'Sewa per bulan', [5, 7, 12], 'rendah', (n) => `${n} jt`, rp, (o, v) => `Sewa ${o} ${v}.`, murah, lebihMurah, 'sewa #'),
      K('muat', 'Muatan', [80, 120, 300], 'tinggi', (n) => `${n} dus`, (n) => `${n} dus`, (o, v) => `${o} muat ${v}.`, ['paling sedikit muatannya', 'paling banyak muatannya'], ['lebih sedikit muatannya', 'lebih banyak muatannya'], 'muat #'),
      K('bensin', 'Jarak per liter', [11, 10, 5], 'tinggi', (n) => `${n} km`, (n) => `${n} km per liter`, (o, v) => `${o} dapat ${v}.`, ['paling boros', 'paling irit'], ['lebih boros', 'lebih irit'], '#/liter'),
    ],
    batas: { id: 'muat', op: 'min', n: 100, teks: 'Muat minimal 100 dus', lolos: 'muat 100 dus', gugur: 'tidak muat 100 dus' },
    utama: 'sewa', tujuan: 'Lalu pilih sewa paling murah',
  },
  {
    id: 'pelatihan', judul: 'Pelatihan Staf', situasi: 'Dana pelatihan cukup untuk satu kelas saja.',
    opsi: ['Excel', 'Inggris', 'Negosiasi'],
    kriteria: [
      K('biaya', 'Biaya', [6, 9, 15], 'rendah', (n) => `${n} jt`, rp, (o, v) => `Kelas ${o} ${v}.`, murah, lebihMurah, 'biaya #'),
      K('lama', 'Lama kelas', [10, 4, 3], 'rendah', (n) => `${n} hari`, (n) => `${n} hari`, (o, v) => `Kelas ${o} ${v}.`, ['paling singkat', 'paling lama'], ['lebih singkat', 'lebih lama'], 'lama #'),
      K('hemat', 'Hemat waktu kerja', [30, 10, 20], 'tinggi', (n) => `${n}%`, (n) => `${n} persen`, (o, v) => `${o} menghemat kerja ${v}.`, ['paling kecil hematnya', 'paling besar hematnya'], ['lebih kecil hematnya', 'lebih besar hematnya'], 'hemat #'),
    ],
    batas: { id: 'lama', op: 'maks', n: 5, teks: 'Kelas paling lama 5 hari', lolos: 'selesai dalam 5 hari', gugur: 'lebih dari 5 hari' },
    utama: 'hemat', tujuan: 'Lalu pilih yang paling hemat waktu',
  },
  {
    id: 'bazar', judul: 'Stan Bazar', situasi: 'Bazar kampus minggu depan. Tinggal tiga stan yang kosong.',
    opsi: ['Gerbang', 'Panggung', 'Parkiran'],
    kriteria: [
      K('sewa', 'Sewa stan', [3, 4, 1], 'rendah', (n) => `${n} jt`, rp, (o, v) => `Stan ${o} ${v}.`, murah, lebihMurah, 'sewa #'),
      K('ramai', 'Orang lewat per jam', [200, 260, 90], 'tinggi', (n) => `${n}`, (n) => `${n} orang per jam`, (o, v) => `Di ${o} lewat ${v}.`, ['paling sepi', 'paling ramai'], ['lebih sepi', 'lebih ramai'], '# orang/jam'),
      K('listrik', 'Daya listrik', [900, 450, 1300], 'tinggi', (n) => `${n} W`, (n) => `${n} watt`, (o, v) => `Listrik ${o} ${v}.`, ['paling kecil listriknya', 'paling besar listriknya'], ['lebih kecil listriknya', 'lebih besar listriknya'], 'listrik #'),
    ],
    batas: { id: 'listrik', op: 'min', n: 800, teks: 'Kompor listrik butuh 800 watt', lolos: 'kuat untuk kompor listrik', gugur: 'tidak kuat untuk kompor listrik' },
    utama: 'ramai', tujuan: 'Lalu pilih yang paling ramai',
  },
  {
    id: 'absen', judul: 'Aplikasi Absen', situasi: 'Mesin absen lama mengira semua orang bernama Budi.',
    opsi: ['Hadirin', 'Cekin', 'Tepati'],
    kriteria: [
      K('biaya', 'Biaya per orang', [5, 8, 12], 'rendah', (n) => `${n} rb`, rb, (o, v) => `${o} ${v} per orang.`, murah, lebihMurah, 'biaya #'),
      K('galat', 'Salah baca', [9, 3, 1], 'rendah', (n) => `${n}%`, (n) => `${n} persen`, (o, v) => `Salah baca ${o} ${v}.`, ['paling jarang salah', 'paling sering salah'], ['lebih jarang salah', 'lebih sering salah'], 'salah #'),
      K('pasang', 'Lama pemasangan', [1, 4, 10], 'rendah', (n) => `${n} hari`, (n) => `${n} hari`, (o, v) => `Pasang ${o} butuh ${v}.`, ['paling cepat dipasang', 'paling lama dipasang'], ['lebih cepat dipasang', 'lebih lama dipasang'], 'pasang #'),
    ],
    batas: { id: 'galat', op: 'maks', n: 4, teks: 'Salah baca maksimal 4%', lolos: 'cukup teliti', gugur: 'kurang teliti' },
    utama: 'biaya', tujuan: 'Lalu pilih yang paling murah',
  },
  {
    id: 'rasa', judul: 'Rasa Baru', situasi: 'Dapur sudah mencoba tiga rasa. Dua penguji masih minum susu.',
    opsi: ['Petai', 'Terasi', 'Matah'],
    kriteria: [
      K('suka', 'Penguji yang suka', [55, 72, 81], 'tinggi', (n) => `${n}%`, (n) => `${n} persen`, (o, v) => `Yang suka rasa ${o} ${v}.`, ['paling sedikit disukai', 'paling banyak disukai'], ['lebih sedikit disukai', 'lebih banyak disukai'], 'suka #'),
      K('modal', 'Modal per botol', [7, 8, 13], 'rendah', (n) => `${n} rb`, rb, (o, v) => `Modal ${o} ${v} per botol.`, murah, lebihMurah, 'modal #'),
      K('tahan', 'Tahan simpan', [10, 9, 2], 'tinggi', (n) => `${n} bulan`, (n) => `${n} bulan`, (o, v) => `Rasa ${o} tahan ${v}.`, ['paling cepat basi', 'paling awet'], ['lebih cepat basi', 'lebih awet'], 'tahan #'),
    ],
    batas: { id: 'tahan', op: 'min', n: 6, teks: 'Tahan simpan minimal 6 bulan', lolos: 'cukup awet', gugur: 'kurang awet' },
    utama: 'suka', tujuan: 'Lalu pilih yang paling disukai',
  },
  {
    id: 'cabang', judul: 'Cabang Pertama', situasi: 'Direksi siap membuka cabang. Keputusannya ada di meja ini.',
    opsi: ['Malang', 'Solo', 'Kediri'],
    kriteria: [
      K('modal', 'Modal awal', [280, 350, 210], 'rendah', (n) => `${n} jt`, rp, (o, v) => `Modal ${o} ${v}.`, murah, lebihMurah, 'modal #'),
      K('pembeli', 'Calon pembeli', [42, 50, 25], 'tinggi', (n) => `${n} rb`, (n) => `${n} ribu orang`, (o, v) => `Calon pembeli ${o} ${v}.`, ['paling sedikit pembelinya', 'paling banyak pembelinya'], ['lebih sedikit pembelinya', 'lebih banyak pembelinya'], 'pembeli #'),
      K('saingan', 'Toko saingan', [6, 9, 3], 'rendah', (n) => `${n} toko`, (n) => `${n} toko`, (o, v) => `Saingan di ${o} ada ${v}.`, ['paling sedikit saingannya', 'paling banyak saingannya'], ['lebih sedikit saingannya', 'lebih banyak saingannya'], 'saingan #'),
    ],
    batas: { id: 'modal', op: 'maks', n: 300, teks: 'Modal maksimal Rp300 juta', lolos: 'masuk anggaran', gugur: 'lewat anggaran' },
    utama: 'pembeli', tujuan: 'Lalu pilih pembeli paling banyak',
  },
];
