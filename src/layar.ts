// Isi semua layar di luar diskusi: judul, jadwal rapat, pembuka, penutup, lembar penilaian, dan buku kalimat.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import { kriteria } from './kasus';
import type { Kasus } from './kasus';
import type { Level } from './level';
import { LEVEL } from './level';
import type { Hasil, Sim } from './sim';
import { BUKU, NAMA, SUCI } from './ucapan';

/** Panah spidol, digambar tangan: sedikit bengkok dan tidak simetris. */
const PANAH: Record<string, string> = {
  kiri: 'M56 15C42 11 27 19 9 15M20 5C16 9 13 12 8 15.5 13 18 17 22 21 27', kanan: 'M6 16C20 20 36 11 53 15M41 4C46 8 50 11 55 14.5 50 18 46 21 42 27', bawah: 'M31 3C28 11 35 18 31 27M20 18C24 22 27 25 31 28.5 35 25 38 22 43 18', ketuk: 'M31 6a10 9.5 0 1 0 .5 0M31 1a15.5 14.5 0 1 0 1 0',
};
export const panah = (arah: keyof typeof PANAH | string): string => `<svg class="panah" viewBox="0 0 62 32" aria-hidden="true"><path d="${PANAH[arah]}" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const bintang = (n: number, dari = 3): string => Array.from({ length: dari }, (_, i) => `<i class="bintang${i < n ? ' ada' : ''}"></i>`).join('');

interface Baru { gerak: string; nama: string; contoh: string; arti: string }
/** Hal baru tiap level, dijelaskan dengan satu papan contoh. */
export const BARU: Record<number, Baru[]> = {
  1: [{ gerak: 'kiri', nama: 'CATAT', contoh: 'Sewa Bekasi Rp15 juta.', arti: 'Data kasus yang cocok' }, { gerak: 'kanan', nama: 'PARKIR', contoh: 'Kucing saya melahirkan!', arti: 'Obrolan yang melantur' }],
  2: [{ gerak: 'bawah', nama: 'LURUSKAN', contoh: 'Bu Tini paling mahal.', arti: 'Tidak cocok dengan lembar kasus' }],
  3: [{ gerak: 'ketuk', nama: 'AJAK', contoh: '...', arti: 'Ketuk yang bersembunyi. Dia pegang data yang hilang' }],
  4: [{ gerak: 'ketuk', nama: 'TANYA', contoh: 'Pokoknya setuju!', arti: 'Pendapat tanpa alasan: ketuk papannya' }],
  5: [{ gerak: 'ketuk', nama: 'GILIRAN', contoh: 'Hiiii... hhh...', arti: 'Saat dia tarik napas, ketuk orangnya' }],
  6: [{ gerak: 'ketuk', nama: 'DUA KUBU', contoh: 'Iya! Tidak! Iya!', arti: 'Satu benar, satu keliru. Cek lembar, jawab keduanya' }],
  7: [{ gerak: 'ketuk', nama: 'CORET', contoh: 'Ralat dari panitia', arti: 'Angka tertukar: ketuk catatan merah di buku' }],
  8: [{ gerak: 'ketuk', nama: 'TAHAN', contoh: 'Kamu bisa kerja tidak?', arti: 'Papan merah: tunggu dia tenang, baru ketuk' }],
  9: [{ gerak: 'kiri', nama: 'DAHULUKAN', contoh: 'Sisa 32 detik!', arti: 'Waktu bisa dipotong. Dengar semua orang dulu' }],
  10: [{ gerak: 'ketuk', nama: 'CAMPUR', contoh: 'Semua kambuh.', arti: 'Ada yang dominan dan ada yang bersembunyi' }],
  11: [{ gerak: 'kiri', nama: 'DINGINKAN', contoh: 'Gerah!', arti: 'Jawaban benar berturut-turut menurunkan suhu' }],
  12: [{ gerak: 'ketuk', nama: 'PENYAMAR', contoh: 'Kumis ini asli.', arti: 'Layani dengan sopan. Perhatikan kumisnya' }],
};
const tombol = (aksi: string, teks: string, kelas = '', nilai = ''): string => `<button class="tombol ${kelas}" data-aksi="${aksi}"${nilai ? ` data-nilai="${nilai}"` : ''}>${teks}</button>`;

export const judul = (suara: boolean, harian: string): string => `<section class="judul"><h1><img src="benda/judul.webp" alt="Angkat Bicara" draggable="false"></h1>
<nav>${tombol('buku', 'Buku kalimat', 'k2')}${tombol('jadwal', 'Mulai', 'besar')}${tombol('harian', `Latihan harian${harian}`, 'k3')}</nav>${tombolSuara(suara)}<p class="jejak">Boneka flanel, karton, dan rapat yang tidak perlu.</p></section>`;
export const tombolSuara = (nyala: boolean): string => `<button class="suara${nyala ? '' : ' bisu'}" data-aksi="suara" aria-label="${nyala ? 'Matikan' : 'Nyalakan'} suara"></button>`;

const RUANG: Record<Level['ruang'], string> = { rapat: 'Ruang Rapat 2', ballroom: 'Ballroom', balai: 'Balai Warga', direksi: 'Lantai Direksi' };
export function jadwal(nilai: Record<number, number>, buka: number): string {
  const petak = LEVEL.map((l) => { const n = nilai[l.no] ?? 0, kunci = l.no > buka; return `<button class="petak r-${l.ruang}${kunci ? ' kunci' : ''}${l.no === buka && !n ? ' kini' : ''}" data-aksi="level" data-nilai="${l.no}"${kunci ? ' disabled' : ''}><b>${l.no}</b><span>${l.judul}</span><em>${kunci ? 'belum' : bintang(n)}</em></button>`; }).join('');
  return `<section class="klip jadwal"><header><h2>Jadwal Rapat</h2><small>${LEVEL.reduce((s, l) => s + (nilai[l.no] ?? 0), 0)} dari ${LEVEL.length * 3} bintang</small></header><div class="kolom">${petak}</div></section>${tombol('depan', 'Kembali', 'sudut-ki k2')}`;
}
export function pembuka(l: Level, k: Kasus): string {
  const b = BARU[l.no] ?? [];
  return `<section class="klip pembuka"><header><h2${l.judul.length > 18 ? ' class="panjang"' : ''}>${l.no ? `${l.no}. ` : ''}${l.judul}</h2><small>${RUANG[l.ruang]}</small></header><p class="cerita">${l.cerita}</p><p class="soal"><b>Kasus: ${k.judul}.</b> ${k.situasi}</p>
<div class="baru">${b.map((x) => `<figure class="g-${x.gerak}${b.length === 1 ? ' satu' : ''}"><div class="contoh">${x.contoh}</div>${panah(x.gerak)}<figcaption><b>${x.nama}</b>${x.arti}</figcaption></figure>`).join('') || '<p class="soal">Semua aturan berlaku. Pilihan dan angkanya baru setiap hari.</p>'}</div>
<div class="tujuan"><p>Kumpulkan <b>${l.target} catatan</b> dalam <b>${l.waktu} detik</b>, lalu simpulkan.</p>${['Keputusan tepat', 'Semua didengar', 'Suhu maks. 28°'].map((t) => `<span>${bintang(1, 1)}${t}</span>`).join('')}</div></section>${tombol(l.no ? 'jadwal' : 'depan', 'Kembali', 'sudut-ki k2')}${tombol('masuk', 'Masuk ruangan', 'sudut-ka besar')}`;
}
const URUT = ['Poin', 'Alasan', 'Data', 'Ajakan'];
export function penutup(s: Sim, bantu: boolean): string {
  return `<section class="penutup"><ol>${URUT.map((u, i) => `<li data-urut="${i}"><b>${i + 1}</b>${bantu ? u : '...'}</li>`).join('')}</ol><div class="kartu">${s.kartu.map((c, i) => `<button class="secarik s${i}" data-aksi="kartu" data-nilai="${i}"><span>${bantu ? `<small>${c.label}</small>` : ''}${c.teks}</span></button>`).join('')}</div></section>`;
}

const daftar = (a: string[]): string => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} dan ${a[a.length - 1]}`);
export function ulasan(s: Sim, h: Hasil): { puji: string; saran: string } {
  const t = s.stat, salah = t.salah.catat + t.salah.parkir + t.salah.luruskan, benar = t.benar.catat + t.benar.parkir + t.benar.luruskan + t.benar.tanya, puji: string[] = [], saran: string[] = [];
  if (t.undang && s.tertutup.size === 0 && s.level.kosong) puji.push('Kamu mengajak yang diam, dan ternyata dia pegang data kuncinya.');
  if (t.potong) puji.push('Kamu memberi giliran tanpa mempermalukan siapa pun.');
  if (s.level.kartu.serang && !t.terpancing && t.benar.tanya) puji.push('Diserang, tetap tenang, lalu balik bertanya. Berkelas.');
  if (!salah && benar > 5) puji.push('Tidak ada satu papan pun yang salah tempat.');
  if (t.jam) puji.push('Kamu mengingatkan waktu. Penilai suka itu.');
  if (t.kompak >= 6) puji.push(`${t.kompak} jawaban benar berturut-turut. Kelompok jadi kompak.`);
  if (t.benar.luruskan >= 2) puji.push('Angka keliru kamu luruskan dengan menunjuk lembar, bukan orangnya.');
  puji.push(h.tepat ? 'Keputusannya didukung data. Itu yang dicari.' : 'Kamu berani memimpin sampai selesai.');
  if (h.diam.length) saran.push(`Ajak ${daftar(h.diam.map((d) => NAMA[d]))} bicara. Poinnya belum ada di catatanmu.`);
  if (t.basi) saran.push('Ada catatan lama yang belum dicoret setelah ralat.');
  if (t.motong) saran.push(`Kamu memotong ${t.motong} kali. Tunggu tulisannya selesai dulu.`);
  if (t.terpancing) saran.push('Kalau papannya merah, diam tiga detik sebelum menjawab.');
  if (t.dicuekin) saran.push(`${t.dicuekin} kali ada yang merajuk karena terlalu lama menunggu.`);
  if (t.salah.catat) saran.push('Cocokkan dengan lembar kasus sebelum mencatat.');
  if (t.salah.luruskan || t.salah.parkir) saran.push('Tidak yakin? Ketuk papannya. Bertanya selalu boleh.');
  if (t.salahUrut) saran.push('Ingat urutan penutup: poin, alasan, data, ajakan.');
  if (!h.adem) saran.push('Jawaban benar berturut-turut paling cepat mendinginkan ruangan.');
  saran.push('Ucapkan kalimat ini keras-keras, tiga kali.');
  return { puji: puji[0], saran: saran[0] };
}
export function hasil(s: Sim, h: Hasil, kalimat: string, berikut: 'lanjut' | 'harian' | 'ulang'): string {
  const k = s.kasus, b = kriteria(k, k.batas.id), u = kriteria(k, k.utama), i = h.terbaik, baik = u.bagus === 'rendah' ? u.paling.rendah : u.paling.tinggi, bubar = s.fase === 'bubar', { puji, saran } = ulasan(s, h);
  const alasan = `${k.opsi[i]}: ${b.ringkas.replace('#', b.sel(b.nilai[i]))}, dan ${baik} di antara yang lolos syarat.`, baris = (ok: boolean, nama: string, teks: string) => `<li class="${ok ? 'ok' : ''}">${bintang(+ok, 1)}<span><b>${nama}</b>${teks}</span></li>`;
  return `<section class="klip hasil"><header><h2>${bubar ? 'Rapat bubar' : 'Lembar penilaian'}</h2><small>${s.level.judul}</small></header>
<ul>${baris(h.tepat, 'Keputusan tepat', bubar ? 'Belum sempat memutuskan. Ruangan keburu 40°.' : h.tepat ? alasan : `Seharusnya ${alasan}`)}${baris(h.merata, 'Semua didengar', bubar ? 'Semua pulang sebelum selesai.' : h.merata ? 'Tiap teman ada di catatanmu.' : `${daftar(h.diam.map((d) => NAMA[d]))} belum tercatat.`)}${baris(h.adem, 'Kepala dingin', `Suhu akhir ${Math.round(h.suhu)}°. Batasnya 28°.`)}</ul>
<div class="nilai"><p><b>Bagus:</b> ${bubar ? 'Kamu sudah berani maju. Itu langkah tersulit.' : puji}</p><p><b>Coba lagi:</b> ${saran}</p></div><blockquote>${kalimat}</blockquote><div class="cap-besar ${h.tepat ? 'lulus' : 'ulang'}">${h.tepat ? 'LULUS' : 'ULANG'}</div></section>
${tombol('jadwal', 'Jadwal', 'sudut-ki k2')}${tombol('ulang', 'Ulangi', `sudut-ki naik k3`)}${tombol(berikut, { lanjut: 'Rapat berikutnya', harian: 'Latihan harian', ulang: 'Coba lagi' }[berikut], 'sudut-ka besar')}`;
}
export function buku(i: number): string {
  const b = BUKU[i], isi = (t: string) => t.replace('{n}', 'Bagas').replace('{k}', 'Sewa Bekasi Rp15 juta.');
  return `<section class="kalimat"><aside>${BUKU.map((x, j) => `<button class="${j === i ? 'kini' : ''}" data-aksi="bab" data-nilai="${j}">${x.judul}</button>`).join('')}</aside><article><h2>${b.judul}</h2><p>${b.kapan}</p><ul>${SUCI[b.id].map((t) => `<li>${isi(t)}</li>`).join('')}</ul><small>Baca keras-keras tiga kali, sampai terasa seperti kalimatmu sendiri.</small></article></section>${tombol('depan', 'Kembali', 'sudut-ki k2')}`;
}
export const jeda = (suara: boolean): string => `<div class="gelap"></div><section class="klip kecil"><header><h2>Istirahat sebentar</h2></header><p class="soal">Snack box ada di belakang. Lempernya tinggal satu.</p><nav>${tombol('teruskan', 'Lanjut', 'besar')}${tombol('ulang', 'Ulangi', 'k2')}${tombol('jadwal', 'Keluar', 'k3')}</nav></section>${tombolSuara(suara)}`;
