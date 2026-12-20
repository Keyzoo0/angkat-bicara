// Semua kalimat para peserta dan kalimat sopan Suci. {o} = nama pilihan, {n} = nama lawan bicara, {k} = kalimat pelurusan.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import type { Acak } from './kasus';
import { pilih } from './kasus';

export type Siapa = 'bagas' | 'rara' | 'dito' | 'vina' | 'nanda' | 'nomor7';
export type Jenis = 'benar' | 'salah' | 'lantur' | 'opini' | 'data' | 'serang';
export type Aksi = 'catat' | 'parkir' | 'luruskan' | 'tanya';

export const NAMA: Record<Siapa | 'suci', string> = { suci: 'Suci', bagas: 'Bagas', rara: 'Rara', dito: 'Dito', vina: 'Vina', nanda: 'Nanda', nomor7: 'Nomor 7' };

interface Mulut { lantur: string[]; opini: string[]; ngawur: string[]; serang: string[] }
export const MULUT: Record<Siapa, Mulut> = {
  bagas: {
    lantur: ['Waktu SMA saya ketua OSIS, lho.', 'Saya pernah salaman sama menteri.', 'Jam tangan saya tahan air, lho.', 'Tadi pagi saya lari lima kilo. Santai.', 'Suara saya cocok jadi penyiar, kan?', 'Dasi ini cuma ada dua di dunia.', 'Dulu saya hampir jadi artis.', 'Om saya kenal orang dalam.'],
    opini: ['Pokoknya {o}. Titik.', 'Percaya saya. {o}.', 'Sudah jelas {o}. Lanjut!', 'Dari dulu juga {o}.'],
    ngawur: ['Soalnya saya yang bilang.', 'Firasat saya tidak pernah salah.', 'Soalnya saya ketua OSIS.'],
    serang: ['Minggir, biar saya yang pimpin.', 'Kamu baru pertama ikut diskusi, ya?', 'Kelamaan! Saya saja yang putuskan.'],
  },
  rara: {
    lantur: ['Maaf... ada semut di meja.', 'Itu... sedotan saya jatuh.', 'Boleh... AC-nya dikecilkan?', 'Maaf... saya bersin. Dua kali.'],
    opini: ['Mungkin... {o}?', 'Saya... condong ke {o}.'],
    ngawur: ['Soalnya... tadi Bagas bilang begitu.', 'Soalnya... saya takut salah.'],
    serang: ['Maaf... kok saya tidak ditanya?'],
  },
  dito: {
    lantur: ['Isi dus snack-nya lemper bukan?', 'Ada yang bawa kabel charger?', 'Password wifi-nya apa, ya?', 'Makan siangnya ayam atau ikan?', 'Baterai saya tinggal dua persen.', 'Lho, ini bukan antrean bakso?', 'Boleh lesehan saja tidak, sih?', 'Sambalnya boleh dibawa pulang?'],
    opini: ['Saya ikut yang lain saja.', 'Setuju! ...Eh, setuju apa?', 'Terserah. {o} juga boleh.', 'Ngikut Bagas, deh.'],
    ngawur: ['Soalnya dekat warung bakso.', 'Biar cepat selesai. Lapar.', 'Soalnya malas mikir.'],
    serang: ['Kapan selesainya, sih?', 'Dari tadi muter-muter terus!'],
  },
  vina: {
    lantur: ['Spanduknya miring. Saya tidak fokus.', 'Huruf di lembar ini kekecilan.', 'Siapa yang parfumnya menyengat begini?', 'Jam di dinding itu telat dua menit.', 'Kursi saya lebih pendek dari kursi dia.', 'Kenapa air minumnya cuma setengah?', 'Tolong, sedotannya jangan digigit.', 'AC-nya meniup ke saya terus.'],
    opini: ['Jelas {o}. Masa tidak kelihatan?', '{o}. Saya malas menjelaskan.', 'Kalau bukan {o}, saya protes.'],
    ngawur: ['Soalnya yang lain saya tidak suka.', 'Soalnya saya sudah telanjur bilang.'],
    serang: ['Suci dari tadi cuma mencatat, ya?', 'Kamu yakin bisa baca tabel?', 'Itu usul atau curhat?'],
  },
  nanda: {
    lantur: ['Kucing saya melahirkan. Tujuh!', 'Sepatu saya dua-duanya kiri.', 'Zebra itu putih atau hitam duluan?', 'Kursi ini bisa muter! Lihat! Wiii!', 'Semalam saya mimpi naik angsa.', 'Kemarin saya juara makan kerupuk.', 'Awan itu mirip Bagas, deh.', 'Mantan saya namanya juga Suci!'],
    opini: ['{o}! Namanya enak disebut!', 'Hati saya bilang {o}!', '{o}, dong! Keren!'],
    ngawur: ['Soalnya mirip nama kucing saya!', 'Soalnya hurufnya lucu!', 'Soalnya saya lagi senang!'],
    serang: ['Suci kok tidak ketawa dari tadi?', 'Kamu bosan sama cerita saya, ya?'],
  },
  nomor7: {
    lantur: ['Saya peserta biasa. Sungguh.', 'Kumis ini asli. Jangan ditarik.', 'Siapa itu Pak Zainul? Ganteng, ya?', 'Saya tidak sedang menilai, kok.', 'Suci calon manajer, ya? Eh.', 'Saya hafal tombol lift lantai direksi.'],
    opini: ['Kata orang pintar sih {o}.', 'Kumis saya memilih {o}.', 'Firasat bapak... eh, saya: {o}.'],
    ngawur: ['Soalnya bos, eh, teman saya bilang.', 'Soalnya kumis saya bergetar.'],
    serang: ['Suci terlalu baik jadi pemimpin.', 'Kalau saya bosnya, kamu saya tes.'],
  },
};

/** Kalimat Suci: inilah yang dilatih. Urutan pertama dipakai lebih dulu di tiap level. */
export const SUCI = {
  catat: ['Poin bagus, {n}. Saya catat, ya.', 'Terima kasih, {n}. Datanya cocok.', 'Setuju, {n}. Ini masuk catatan.', 'Nah, itu penting. Saya tulis, {n}.'],
  parkir: ['Menarik, {n}. Kita parkir dulu, ya.', 'Nanti kita bahas, {n}. Balik ke kasus dulu.', 'Saya simpan dulu, {n}. Sekarang fokus, yuk.'],
  luruskan: ['Izin meluruskan. {k}', 'Boleh kita cek bareng? {k}', 'Di lembar kasus tertulis begini: {k}'],
  tanya: ['Boleh tahu alasannya, {n}?', 'Apa yang bikin kamu yakin, {n}?', 'Datanya dari mana, {n}?'],
  undang: ['{n}, menurut kamu bagaimana?', 'Kita belum dengar dari {n}. Silakan.', 'Saya ingin dengar pendapat {n}.'],
  potong: ['Terima kasih, {n}. Giliran yang lain dulu, ya.', 'Poinmu jelas, {n}. Saya rangkum, lalu kita dengar yang lain.'],
  tenang: ['Masukannya saya terima, {n}. Bagian mana yang kurang?', 'Terima kasih sudah jujur, {n}. Apa usulmu?'],
  waktu: ['Teman-teman, waktu kita tinggal separuh. Fokus ke keputusan, ya.'],
  ralat: ['Datanya berubah. Catatan lama kita coret dulu, ya.'],
} as const;
export type Kalimat = keyof typeof SUCI;

/** Judul dan alasan tiap kelompok kalimat di Buku Kalimat. */
export const BUKU: { id: Kalimat; judul: string; kapan: string }[] = [
  { id: 'catat', judul: 'Menghargai poin', kapan: 'Saat teman menyebut data yang benar. Sebut namanya, supaya dia merasa didengar.' },
  { id: 'parkir', judul: 'Memarkir topik', kapan: 'Saat obrolan melebar. Jangan bilang "tidak penting", cukup tunda.' },
  { id: 'luruskan', judul: 'Meluruskan data', kapan: 'Saat angkanya salah. Tunjuk lembarnya, bukan orangnya.' },
  { id: 'tanya', judul: 'Menggali alasan', kapan: 'Saat pendapat datang tanpa alasan. Bertanya lebih kuat daripada membantah.' },
  { id: 'undang', judul: 'Mengajak yang diam', kapan: 'Saat ada yang belum bicara. Sering kali dia yang pegang datanya.' },
  { id: 'potong', judul: 'Memberi giliran', kapan: 'Saat satu orang mendominasi. Tunggu dia tarik napas, berterima kasih, lalu alihkan.' },
  { id: 'tenang', judul: 'Menerima kritik', kapan: 'Saat diserang. Diam tiga detik, baru bertanya.' },
  { id: 'waktu', judul: 'Menjaga waktu', kapan: 'Saat waktu tinggal separuh. Penilai suka peserta yang sadar waktu.' },
  { id: 'ralat', judul: 'Menyesuaikan diri', kapan: 'Saat datanya berubah. Akui, coret, lanjut.' },
];

const isi = (t: string, v: Record<string, string>): string => t.replace(/\{(\w)\}/g, (_, k: string) => v[k] ?? '');
/** Mengambil kalimat dari daftar tanpa mengulang sebelum semuanya terpakai. */
export class Kantong {
  private sisa = new Map<string, string[]>();
  private r: Acak;
  constructor(r: Acak) { this.r = r; }
  ambil(kunci: string, daftar: readonly string[], urut = false): string {
    let s = this.sisa.get(kunci);
    if (!s?.length) { s = [...daftar]; this.sisa.set(kunci, s); }
    const t = urut ? s[0] : pilih(this.r, s);
    s.splice(s.indexOf(t), 1);
    return t;
  }
  suci(jenis: Kalimat, v: { n?: string; k?: string }): string { return isi(this.ambil('suci-' + jenis, SUCI[jenis], true), v as Record<string, string>); }
  orang(siapa: Siapa, jenis: keyof Mulut, o = ''): string { return isi(this.ambil(`${siapa}-${jenis}`, MULUT[siapa][jenis]), { o }); }
}
