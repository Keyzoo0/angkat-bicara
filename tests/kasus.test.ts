// Isi kasus harus selalu adil: satu jawaban terbaik, ucapan salah pasti terbukti salah di tabel, dan muat di papan.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KASUS, acakDari, buatIsi, catatan, cocok, dibenarkan, isiSel, jawaban, kunciSel, lolos, luruskan, ralat, selDipakai, tukar, ucapkan, ucapkanData } from '../src/kasus';

const MAKS = 51;
test('tiap kasus punya tepat satu jawaban, dan syaratnya benar-benar menggugurkan sesuatu', () => {
  for (const k of KASUS) {
    assert.equal(jawaban(k).length, 1, k.id);
    const sah = [0, 1, 2].filter((i) => lolos(k, i));
    assert.ok(sah.length === 2, `${k.id}: yang lolos harus dua supaya tujuan ikut menentukan, sekarang ${sah.length}`);
    const u = k.kriteria.find((c) => c.id === k.utama)!, t = u.bagus === 'rendah' ? Math.min(...u.nilai) : Math.max(...u.nilai);
    assert.ok(!lolos(k, u.nilai.indexOf(t)), `${k.id}: yang terbaik di tujuan harus gugur oleh syarat, kalau tidak syaratnya tidak berguna`);
    for (let b = 0; b < 12; b++) assert.equal(jawaban(tukar(k, acakDari(b))).length, 1);
  }
});
test('ucapan benar cocok dengan tabel, ucapan salah selalu bertentangan, dan pelurusannya benar', () => {
  let n = 0;
  for (const asli of KASUS) for (let b = 0; b < 400; b++) {
    const r = acakDari(b * 31 + 7), k = b % 2 ? tukar(asli, r) : asli, benar = b % 3 !== 0, sulit = b % 4 ? 1 : 0;
    const tertutup = new Set(b % 5 ? [] : [kunciSel(k.kriteria[b % 3].id, b % 3)]), p = buatIsi(k, benar, r, { sulit, tertutup });
    assert.equal(cocok(k, p), benar);
    assert.ok(!selDipakai(k, p).some((x) => tertutup.has(x)), 'menyebut sel yang masih kosong');
    const t = ucapkan(k, p), l = luruskan(k, p);
    assert.ok(t.length <= MAKS, `${t.length} huruf: ${t}`); assert.ok(!/undefined|NaN|\{/.test(t + l + catatan(k, p)), t);
    assert.ok(cocok(k, dibenarkan(k, p))); if (!benar) assert.notEqual(t, l);
    assert.ok(catatan(k, p).length <= 46, catatan(k, p)); n++;
  }
  assert.ok(n > 4000);
});
test('data baru untuk sel kosong benar dan muat di papan', () => {
  for (const k of KASUS) for (const c of k.kriteria) for (let i = 0; i < 3; i++) {
    const p = isiSel(k, c.id, i), t = ucapkanData(k, p); assert.ok(cocok(k, p)); assert.ok(t.length <= 58, `${t.length}: ${t}`);
  }
});
test('ralat mengubah jawaban dan tetap menyisakan satu jawaban', () => {
  for (const k of KASUS) for (let b = 0; b < 20; b++) {
    const q = ralat(k, acakDari(b)); assert.ok(q, `${k.id}: tidak ada ralat yang mungkin`);
    assert.equal(jawaban(q.kasus).length, 1); assert.notEqual(jawaban(q.kasus)[0], jawaban(k)[0]);
  }
});
