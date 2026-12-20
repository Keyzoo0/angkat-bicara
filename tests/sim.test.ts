// Memainkan semua level secara otomatis: pemain rapi harus bisa menang, pemain asal harus gagal.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acakDari, cocok, jawaban } from '../src/kasus';
import { LEVEL, harian } from '../src/level';
import type { Level } from '../src/level';
import { SUHU, Sim } from '../src/sim';
import type { Aksi, Siapa } from '../src/ucapan';
import { MULUT } from '../src/ucapan';

const TEPAT: Record<string, Aksi> = { benar: 'catat', data: 'catat', salah: 'luruskan', lantur: 'parkir', opini: 'tanya', serang: 'tanya' }, DT = 1 / 30;
interface Gaya { reaksi: number; khilaf: number; undang: boolean; gilir: boolean; bel: 'cepat' | 'merata' }
/** Pemain buatan: menunggu selesai bicara, membaca selama `reaksi` detik, lalu menjawab; sesekali khilaf. */
function main(L: Level, benih: number, g: Gaya) {
  const s = new Sim(L, benih), r = acakDari(benih + 99); let sibuk = 0, t = 0, puncak = s.suhu, papan = 0, serentak = 0; const jenis = new Set<string>();
  while (s.fase === 'diskusi' && t < 400) {
    s.maju(DT); t += DT; sibuk -= DT; puncak = Math.max(puncak, s.suhu);
    for (const p of s.ambil()) { jenis.add(p.t); if (p.t === 'bicara') papan++; }
    serentak = Math.max(serentak, s.orang.filter((o) => o.tanda).length);
    if (sibuk > 0) continue;
    const basi = s.catatan.find((c) => c.basi && !c.coret); if (basi) { s.sentuhCatatan(basi.id); sibuk = 0.8; continue; }
    if (s.jamTerbuka > 0 && s.jamTerbuka < 7) { s.sentuhJam(); continue; }
    const napas = s.orang.find((o) => o.mode === 'napas'); if (napas && g.gilir && napas.lama < 1.2) { s.sentuhOrang(napas.siapa); sibuk = 0.5; continue; }
    if (s.belSiap && (g.bel === 'cepat' || s.orang.every((o) => o.catatan > 0))) { s.sentuhBel(); break; }
    const a = s.orang.map((o) => o.tanda).filter((x) => x && x.fase === 'siap' && x.panas <= 0 && x.umur > g.reaksi * 0.4).sort((x, y) => y!.umur - x!.umur)[0];
    if (a) { const mau = TEPAT[a.jenis], lain = (['catat', 'parkir', 'luruskan'] as Aksi[]).filter((x) => x !== mau); s.aksi(a.id, r() < g.khilaf ? lain[Math.floor(r() * lain.length)] : mau); sibuk = g.reaksi; continue; }
    const diam = s.orang.find((o) => o.mode === 'sembunyi'); if (diam && g.undang && s.orang.every((o) => !o.tanda) && (diam.catatan === 0 || s.tertutup.size)) { s.sentuhOrang(diam.siapa); sibuk = 0.6; continue; }
  }
  const akhir = t;
  if (s.fase === 'simpulan') { s.putuskan(jawaban(s.kasus)[0]); for (let u = 0; u < 4; u++) assert.ok(s.ketuk(s.kartu.findIndex((c) => c.urut === u))); assert.equal(s.fase, 'selesai'); }
  return { s, h: s.hasil(), t: akhir, puncak, papan, serentak, jenis };
}
const RAPI: Gaya = { reaksi: 2.2, khilaf: 0, undang: true, gilir: true, bel: 'merata' }, BIASA: Gaya = { reaksi: 3, khilaf: 0.14, undang: true, gilir: true, bel: 'merata' };

test('pemain rapi selalu mendapat tiga bintang di semua level', () => {
  for (const L of LEVEL) { let tiga = 0; const N = 40; for (let b = 0; b < N; b++) { const { h } = main(L, b * 17 + L.no, RAPI); if (h.bintang === 3) tiga++; assert.ok(h.tepat, `level ${L.no} benih ${b}`); } assert.ok(tiga >= N * 0.9, `level ${L.no}: tiga bintang hanya ${tiga}/${N}`); }
});
test('pemain biasa yang kadang khilaf tetap bisa menyelesaikan diskusi', () => {
  const baris: string[] = [];
  for (const L of LEVEL) {
    const N = 40, x = Array.from({ length: N }, (_, b) => main(L, b * 31 + 5, BIASA)), bubar = x.filter((q) => q.s.fase === 'bubar').length, rata = (f: (q: (typeof x)[0]) => number) => (x.reduce((s, q) => s + f(q), 0) / N).toFixed(1);
    baris.push(`L${L.no} bubar ${bubar}/${N}, lama ${rata((q) => q.t)} dtk, papan ${rata((q) => q.papan)}, suhu akhir ${rata((q) => q.h.suhu)}, puncak ${rata((q) => q.puncak)}, bintang ${rata((q) => q.h.bintang)}, serentak maks ${Math.max(...x.map((q) => q.serentak))}`);
    assert.ok(bubar <= N * 0.25, baris.at(-1));
  }
  console.log(baris.join('\n'));
});
test('menjawab asal membuat rapat bubar, dan diam saja tidak pernah menang', () => {
  for (const L of LEVEL) {
    let bubar = 0; for (let b = 0; b < 20; b++) bubar += +(main(L, b, { ...RAPI, khilaf: 0.85, reaksi: 1.2 }).s.fase === 'bubar'); assert.ok(bubar >= 14, `level ${L.no}: main asal hanya bubar ${bubar}/20`);
    const s = new Sim(L, 5); for (let t = 0; t < 200 && s.fase === 'diskusi'; t += DT) s.maju(DT); assert.notEqual(s.fase, 'diskusi'); assert.ok(!s.hasil().merata);
  }
});
test('aturan kecil: memotong, terpancing, bertanya, dan ralat', () => {
  for (const L of LEVEL) for (let b = 0; b < 15; b++) {
    const s = new Sim(L, b); let potong = false;
    for (let t = 0; t < 130 && s.fase === 'diskusi'; t += DT) {
      s.maju(DT);
      for (const p of s.ambil()) if (p.t === 'ralat') { for (const c of s.catatan) assert.equal(c.basi, !cocok(s.kasus, c.isi)); assert.equal(jawaban(s.kasus).length, 1); }
      for (const o of s.orang) if (o.tanda) {
        const x = o.tanda, suhu = s.suhu;
        if (x.fase === 'bicara' && !potong) { s.aksi(x.id, 'catat'); potong = true; assert.ok(s.suhu > suhu && o.tanda === x, 'memotong tidak boleh menghilangkan papan'); }
        else if (x.fase === 'siap' && x.panas > 0 && x.panas < 1) { s.aksi(x.id, 'tanya'); assert.ok(x.panas > 1 && s.suhu > suhu); if (s.stat.terpancing > 2) return; }
        else if (x.fase === 'siap' && x.panas <= 0 && x.umur > 1) { if (TEPAT[x.jenis] !== 'tanya' && !x.petunjuk) { s.aksi(x.id, 'tanya'); assert.ok(o.tanda === x, 'bertanya tidak boleh menghabiskan papan'); } s.aksi(x.id, TEPAT[x.jenis]); }
      }
    }
    for (const c of s.catatan) if (!c.basi) assert.ok(cocok(s.kasus, c.isi), c.teks);
  }
});
test('hal baru di tiap level benar-benar muncul sebelum diskusi selesai', () => {
  const harus: Record<number, string[]> = { 3: ['undang'], 5: ['napas'], 6: ['ribut', 'undang'], 7: ['ralat'], 8: ['tenang'], 9: ['potong-waktu'], 10: ['napas', 'undang'], 11: ['ribut', 'undang'], 12: ['ralat', 'ribut', 'undang'] };
  for (const [no, p] of Object.entries(harus)) for (let b = 0; b < 30; b++) { const { jenis } = main(LEVEL[Number(no) - 1], b * 7 + 3, RAPI); for (const x of p) assert.ok(jenis.has(x), `level ${no} benih ${b}: ${x} tidak muncul`); }
});
test('latihan harian selalu bisa dimenangkan', () => { for (let b = 0; b < 60; b++) { const L = harian(acakDari(b)); assert.ok(main(L, b, RAPI).h.tepat, `hari ${b}`); } });
test('semua kalimat lucu muat di papan', () => { for (const [s, m] of Object.entries(MULUT)) for (const d of Object.values(m)) for (const t of d as string[]) assert.ok(t.replace('{o}', 'Tani Makmur').length <= 46, `${s}: ${t.length} ${t}`); });
test('tidak ada huruf aneh atau nama yang salah di peserta', () => { for (const L of LEVEL) { assert.equal(new Set(L.peserta).size, L.peserta.length); assert.ok(L.peserta.every((p: Siapa) => p in MULUT)); } assert.ok(SUHU.adem < SUHU.bubar); });
