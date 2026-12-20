// Dua belas diskusi. Tiap level mengenalkan satu hal baru, lalu hal itu dicampur dengan yang lama.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import type { Acak } from './kasus';
import { KASUS, kocok, pilih } from './kasus';
import type { Jenis, Siapa } from './ucapan';

export type Ruang = 'rapat' | 'ballroom' | 'balai' | 'direksi';
export interface Level {
  no: number;
  judul: string;
  ruang: Ruang;
  kasus: string;
  /** Teman diskusi dari kiri ke kanan (Suci selalu duduk paling kiri). */
  peserta: Siapa[];
  waktu: number;
  /** Jumlah papan yang boleh terangkat bersamaan. */
  serentak: number;
  jeda: [number, number];
  sabar: number;
  sulit: number;
  kartu: Partial<Record<Jenis, number>>;
  /** Urutan pertama, untuk mengajarkan hal baru. */
  awal?: Jenis[];
  /** Jumlah catatan sebelum bel boleh dipencet. */
  target: number;
  kosong?: number;
  pemalu?: Siapa;
  dominan?: Siapa;
  /** Tiga kejadian ini dipicu oleh jumlah catatan, bukan jam, supaya selalu sempat terjadi. */
  kubu?: number[];
  ralat?: number;
  potong?: number;
  suhu?: number;
  /** Satu kalimat pembuka di bawah judul. */
  cerita: string;
}

const L = (no: number, judul: string, ruang: Ruang, kasus: string, peserta: Siapa[], cerita: string, x: Omit<Level, 'no' | 'judul' | 'ruang' | 'kasus' | 'peserta' | 'cerita'>): Level => ({ no, judul, ruang, kasus, peserta, cerita, ...x });

export const LEVEL: readonly Level[] = [
  L(1, 'Siapa Mulai?', 'rapat', 'gudang', ['nanda', 'bagas', 'dito'], 'Semua menunggu orang lain bicara duluan.',
    { waktu: 80, serentak: 1, jeda: [0.7, 1.3], sabar: 20, sulit: 0, kartu: { benar: 5, lantur: 3 }, awal: ['benar', 'lantur', 'benar', 'lantur'], target: 4 }),
  L(2, 'Cek Lembar Kasus', 'rapat', 'katering', ['vina', 'dito', 'bagas'], 'Ada yang yakin sekali, padahal angkanya keliru.',
    { waktu: 85, serentak: 2, jeda: [0.8, 1.6], sabar: 18, sulit: 0, kartu: { benar: 4, salah: 4, lantur: 2 }, awal: ['salah', 'benar', 'salah'], target: 5 }),
  L(3, 'Ada Orang di Bawah Meja', 'rapat', 'mesin', ['nanda', 'rara', 'vina', 'dito'], 'Satu angka belum terisi. Yang tahu malah bersembunyi.',
    { waktu: 90, serentak: 2, jeda: [0.8, 1.6], sabar: 17, sulit: 0, kartu: { benar: 4, salah: 3, lantur: 3 }, awal: ['lantur', 'benar'], target: 6, kosong: 1, pemalu: 'rara' }),
  L(4, 'Pokoknya!', 'ballroom', 'iklan', ['bagas', 'nanda', 'dito', 'vina'], 'Pendapat banyak, alasannya ketinggalan di rumah.',
    { waktu: 95, serentak: 2, jeda: [0.8, 1.6], sabar: 16, sulit: 1, kartu: { benar: 3, salah: 2, lantur: 2, opini: 5 }, awal: ['opini', 'benar', 'opini'], target: 6 }),
  L(5, 'Bang Bagas Belum Selesai', 'ballroom', 'kurir', ['dito', 'bagas', 'nanda', 'vina'], 'Dia akan berhenti bicara. Mungkin. Tahun depan.',
    { waktu: 100, serentak: 2, jeda: [0.7, 1.5], sabar: 16, sulit: 1, kartu: { benar: 4, salah: 3, lantur: 3, opini: 2 }, awal: ['benar', 'lantur'], target: 6, dominan: 'bagas' }),
  L(6, 'Dua Kubu', 'ballroom', 'cabai', ['vina', 'rara', 'dito', 'bagas'], 'Vina bilang iya, Bagas bilang tidak. Keduanya berdiri.',
    { waktu: 100, serentak: 2, jeda: [0.7, 1.4], sabar: 15, sulit: 1, kartu: { benar: 4, salah: 3, lantur: 2, opini: 3 }, awal: ['benar'], target: 7, kosong: 1, pemalu: 'rara', kubu: [1, 3, 6] }),
  L(7, 'Ralat', 'balai', 'mobil', ['dito', 'vina', 'nanda', 'bagas'], 'Lembar kasusnya salah ketik. Kalian sudah setengah jalan.',
    { waktu: 105, serentak: 2, jeda: [0.7, 1.4], sabar: 15, sulit: 1, kartu: { benar: 5, salah: 3, lantur: 2, opini: 2 }, target: 7, ralat: 4 }),
  L(8, 'Diserang', 'balai', 'pelatihan', ['vina', 'nanda', 'rara', 'bagas'], 'Yang dikritik kamu, bukan kasusnya. Tarik napas.',
    { waktu: 105, serentak: 2, jeda: [0.7, 1.4], sabar: 15, sulit: 1, kartu: { benar: 4, salah: 3, lantur: 2, opini: 2, serang: 4 }, awal: ['benar', 'serang', 'salah', 'serang'], target: 7, kosong: 1, pemalu: 'rara' }),
  L(9, 'Waktu Dipotong', 'balai', 'bazar', ['nanda', 'dito', 'vina', 'bagas'], 'Ruangan mau dipakai senam lansia. Cepat!',
    { waktu: 110, serentak: 3, jeda: [0.6, 1.2], sabar: 15, sulit: 1, kartu: { benar: 5, salah: 3, lantur: 3, opini: 3 }, target: 7, potong: 3 }),
  L(10, 'Paket Lengkap', 'direksi', 'absen', ['dito', 'rara', 'bagas', 'vina', 'nanda'], 'Semua hadir, dan semua kambuh bersamaan.',
    { waktu: 115, serentak: 3, jeda: [0.6, 1.2], sabar: 15, sulit: 1, kartu: { benar: 5, salah: 3, lantur: 3, opini: 3, serang: 1 }, target: 8, kosong: 1, pemalu: 'rara', dominan: 'bagas' }),
  L(11, 'AC Mati', 'direksi', 'rasa', ['vina', 'nanda', 'rara', 'dito', 'bagas'], 'Ruangan sudah panas sebelum ada yang bicara.',
    { waktu: 115, serentak: 3, jeda: [0.5, 1.1], sabar: 14, sulit: 1, kartu: { benar: 5, salah: 4, lantur: 3, opini: 3, serang: 2 }, target: 8, kosong: 2, pemalu: 'rara', kubu: [2, 5], suhu: 29 }),
  L(12, 'Peserta Nomor 7', 'direksi', 'cabang', ['bagas', 'nomor7', 'vina', 'rara', 'nanda'], 'Ada peserta baru. Kumisnya agak miring.',
    { waktu: 125, serentak: 3, jeda: [0.5, 1.1], sabar: 14, sulit: 1, kartu: { benar: 5, salah: 4, lantur: 3, opini: 4, serang: 2 }, target: 9, kosong: 1, pemalu: 'rara', kubu: [2], ralat: 5 }),
];

/** Latihan harian: susunan acak dari tanggal, jadi semua orang mendapat soal yang sama di hari yang sama. */
export function harian(r: Acak): Level {
  const teman = kocok(r, ['bagas', 'dito', 'vina', 'nanda'] as Siapa[]), bumbu = kocok(r, ['dominan', 'kubu', 'ralat', 'serang', 'potong']).slice(0, 2), ada = (x: string) => bumbu.includes(x);
  teman.splice(1 + Math.floor(r() * 3), 0, 'rara');
  return {
    no: 0, judul: 'Latihan Harian', ruang: pilih(r, ['rapat', 'ballroom', 'balai', 'direksi'] as Ruang[]), kasus: pilih(r, KASUS).id, peserta: teman, cerita: 'Kasus baru setiap hari. Susunannya diacak.',
    waktu: 110, serentak: 3, jeda: [0.6, 1.2], sabar: 15, sulit: 1, kartu: { benar: 5, salah: 4, lantur: 3, opini: 3, serang: ada('serang') ? 3 : 0 }, target: 8, kosong: 1, pemalu: 'rara',
    ...(ada('dominan') ? { dominan: 'bagas' as const } : {}), ...(ada('kubu') ? { kubu: [2, 5] } : {}), ...(ada('ralat') ? { ralat: 4 } : {}), ...(ada('potong') ? { potong: 4 } : {}),
  };
}
