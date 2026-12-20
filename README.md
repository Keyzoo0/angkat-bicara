# Angkat Bicara

Author : Zainul - Engineer PT. Elmecon Multikencana

**Main di sini: https://angkat-bicara.expo.app** (HP atau laptop, layar melebar, gratis, tanpa pasang aplikasi)

![Suasana diskusi](docs/main.webp)

Suci duduk di ruang rapat bersama empat boneka flanel. Bagas tidak bisa berhenti bicara, Rara bersembunyi di bawah meja, Nanda bercerita soal kucingnya, dan Vina siap mengkritik apa saja. Tugas Suci: memimpin diskusi kelompok (FGD) sampai ada keputusan yang didukung data, sebelum waktunya habis atau ruangannya mencapai 40 derajat.

## Cara main

Setiap peserta mengangkat papan karton. Baca, cocokkan dengan lembar kasus, lalu jentikkan papannya.

| Gerakan | Papan ketik | Dipakai saat |
| --- | --- | --- |
| Geser ke kiri: **CATAT** | ← | Datanya cocok dengan lembar kasus |
| Geser ke bawah: **LURUSKAN** | ↓ | Angkanya keliru |
| Geser ke kanan: **PARKIR** | → | Obrolannya melantur |
| Ketuk: **TANYA** | ↑ atau spasi | Pendapat tanpa alasan, atau papannya merah dan dia sudah tenang |

- Ketuk orang yang bersembunyi untuk mengajaknya bicara. Biasanya dia memegang angka yang hilang.
- Saat yang dominan tarik napas, ketuk orangnya untuk memberi giliran yang lain.
- Jawaban benar berturut-turut mendinginkan ruangan. Salah, memotong, atau membiarkan orang menunggu membuatnya panas.
- Di akhir, pilih satu usulan lalu susun penutup dengan urutan poin, alasan, data, ajakan.
- Tiga bintang tiap rapat: keputusan tepat, semua didengar, dan suhu paling tinggi 28 derajat.

Ada 12 rapat di 4 ruangan, ditambah latihan harian yang kasusnya baru setiap hari. Semua kalimat sopan yang dipakai Suci bisa dibaca lagi di Buku Kalimat.

![Dua belas rapat](docs/rapat.webp)

## Yang dilatih

| Kebiasaan di ruang FGD | Di dalam game |
| --- | --- |
| Membaca data sebelum setuju | Tiap ucapan bisa dicek di tabel lembar kasus |
| Mengajak yang diam | Data kunci dipegang peserta yang bersembunyi |
| Menghadapi yang dominan tanpa mempermalukan | Tunggu jeda napas, baru alihkan |
| Tenang saat diserang | Papan merah tidak boleh disentuh tiga detik |
| Menyesuaikan diri saat data berubah | Ralat panitia, catatan lama dicoret |
| Menjaga waktu | Jam minta diketuk saat waktu tinggal separuh |
| Menyimpulkan dengan terstruktur | Kartu poin, alasan, data, ajakan |

Dasar pemilihannya:

- Ulasan setelah latihan menaikkan kinerja sekitar 20 sampai 25 persen ([Tannenbaum dan Cerasoli](https://doi.org/10.1177/0018720812448394)). Karena itu setiap rapat ditutup lembar penilaian: satu pujian, satu saran, satu kalimat untuk diucapkan keras-keras.
- Kelompok yang giliran bicaranya merata bekerja lebih baik ([Woolley dkk.](https://doi.org/10.1126/science.1193147)). Karena itu "semua didengar" mendapat bintang sendiri.
- Kelompok cenderung membahas hal yang sudah diketahui semua orang dan melewatkan data milik satu orang ([Stasser dan Titus](https://doi.org/10.1037/0022-3514.48.6.1467)). Karena itu Rara yang pendiam memegang angkanya.

## Cara gambarnya dibuat

Semua tokoh adalah boneka tangan 3D, bukan gambar datar. Bentuknya sengaja tidak simetris: mata berbeda ukuran, jahitan miring, dan rambut dari benang yang dililit satu-satu.

1. Boneka dibentuk dengan numpy di `Program/`, lalu bayangan lekuknya dihitung dengan Blender. Setelah itu `tools/ringan.mjs` membuang separuh segitiga yang tidak terlihat bedanya supaya ringan di HP.
2. Di browser, boneka digambar langsung dengan Three.js. Bulu flanelnya berupa beberapa lapis kulit tipis, gerakannya 15 gambar per detik seperti stop-motion, dan rambutnya bergoyang tertinggal di belakang kepala.
3. Ruangan, meja, dan papan karton difoto dengan Blender Cycles dari sudut kamera yang sama persis.
4. Properti rapat seperti gelas, dus snack, bel, megafon, mobil-mobilan, dan AC dipahat dengan [Sculta](https://github.com/wrong-nebula/sculta), alat 3D open source. Sumbernya di `Program/properti.sculta`.

Musik, ocehan boneka, dan efek suara dibuat langsung di browser di `src/suara.ts`. Tidak ada aset dari paket jadi.

## Menjalankan sendiri

Perlu Node.js 24 ke atas. Pemeriksaan otomatis juga perlu Google Chrome atau Edge.

```bash
npm install
npm run dev        # http://localhost:8092
npm run build      # hasil di folder dist
```

| Perintah | Guna |
| --- | --- |
| `npm test` | Menguji aturan main: 12 kasus, semua kalimat, dan sekitar 1.700 diskusi simulasi |
| `npm run cek:layar` | Membuka semua layar dan mencari teks terpotong atau isi yang keluar kertas |
| `npm run cek:main` | Pemain otomatis memainkan level lewat sentuhan sungguhan |
| `npm run cek:suara` | Mengukur keras semua suara tanpa speaker |
| `npm run ikon` | Mencetak ikon dan gambar pratinjau |
| `npm run deploy` | Build lalu kirim ke EAS Hosting (perlu `eas login`) |

Untuk mencetak ulang gambar ruangan atau boneka, pasang Python 3.13 dengan `bpy`, `numpy`, dan `Pillow`, lalu jalankan skrip di `Program/`. Hasil `ekspor.py` dilewatkan dulu ke `node tools/ringan.mjs <folder hasil> public/boneka`. Tulisan di papan dan buku memakai huruf yang ditunjuk variabel `HURUF_TEBAL`.

## Isi folder

| Folder | Isi |
| --- | --- |
| `src/sim.ts`, `src/kasus.ts`, `src/level.ts`, `src/ucapan.ts` | Aturan main, 12 kasus, 12 level, semua kalimat |
| `src/panggung.ts`, `src/boneka.ts`, `src/laku.ts` | Panggung 3D, boneka, dan gerak-geriknya |
| `src/papan.ts`, `src/meja.ts`, `src/kata.ts`, `src/layar.ts` | Papan karton, meja Suci, takarir, dan layar lain |
| `src/suara.ts` | Musik, ocehan, dan efek |
| `Program/` | Skrip Python dan Sculta pembuat boneka, ruangan, dan properti |
| `tests/`, `tools/` | Pengujian dan alat bantu |

Data permainan (bintang dan pilihan suara) hanya disimpan di browser pemain.

## Kredit

Dibuat dengan Three.js, Vite, TypeScript, Blender, Sculta, dan meshoptimizer. Huruf Shantell Sans dan Tinos memakai lisensi OFL, salinannya ada di `public/huruf/`.
