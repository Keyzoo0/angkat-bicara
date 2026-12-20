// Meringankan jaring boneka untuk HP: titik-titiknya tidak digeser, hanya segitiga yang bedanya tidak terlihat yang digabung.
// Mata, kelopak, mulut, kacamata, dan benda kecil dibiarkan utuh karena di situlah mata pemain melihat.
// Pakai: node tools/ringan.mjs <folder hasil ekspor.py> <folder keluar> [kain=0.38] [benang=0.5]
// Author : Zainul - Engineer PT. Elmecon Multikencana
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
const [, , masuk, keluar, ...sisa] = process.argv, opsi = Object.fromEntries(sisa.map((s) => s.split('='))), KAIN = Number(opsi.kain ?? 0.38), BENANG = Number(opsi.benang ?? 0.5), KECIL = 70;
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]); fs.mkdirSync(keluar, { recursive: true });
/** Yang ikut dijaga selain bentuk: arah permukaan, warna, bayangan lekuk, pembagian tulang, dan letak serat kain. */
const BOBOT = [0.35, 0.35, 0.35, 0.5, 0.5, 0.5, 0.35, 0.4, 0.06, 0.06], N = BOBOT.length;
for (const f of fs.readdirSync(masuk).filter((x) => x.endsWith('.bin'))) {
  const b = zlib.gunzipSync(fs.readFileSync(path.join(masuk, f))), B = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), n = new Uint32Array(B, 0, 1)[0], k = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))), { nv, ni, nf } = k; let o = 4 + n;
  const ambil = (C, j) => { const a = new C(B, o, j); o += j * C.BYTES_PER_ELEMENT; return a; }, pos = ambil(Int16Array, nv * 4), nor = ambil(Int8Array, nv * 4), war = ambil(Uint8Array, nv * 4), uv = ambil(Int16Array, nv * 2), sen = ambil(Uint8Array, nv * 4), ix = ambil(Uint16Array, ni);
  const P = new Float32Array(nv * 3), A = new Float32Array(nv * N);
  for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = pos[i * 4 + j] / 32767; A[i * N + j] = nor[i * 4 + j] / 127; A[i * N + 3 + j] = war[i * 4 + j] / 255; } A[i * N + 6] = war[i * 4 + 3] / 255; A[i * N + 7] = sen[i * 4 + 2] / 255; A[i * N + 8] = uv[i * 2] / 2048; A[i * N + 9] = uv[i * 2 + 1] / 2048; }
  // potongan yang menyatu dikenali dari letak titiknya, supaya benda kecil bisa dikecualikan
  const sama = MeshoptSimplifier.generatePositionRemap(P, 3), induk = Int32Array.from({ length: nv }, (_, i) => i), akar = (v) => { while (induk[v] !== v) v = induk[v] = induk[induk[v]]; return v; };
  for (let t = 0; t < ni; t += 3) for (const j of [1, 2]) { const x = akar(sama[ix[t]]), y = akar(sama[ix[t + j]]); if (x !== y) induk[x] = y; }
  const besar = new Int32Array(nv); for (let t = 0; t < ni; t += 3) besar[akar(sama[ix[t]])]++;
  const kelopak = new Set(k.tulang.flatMap(([x], i) => (x.startsWith('kelopak') ? [i] : [])));
  const kelompok = (dari, sampai, boleh, rasio, galat) => {
    const I = [], utuh = []; for (let t = dari; t < sampai; t += 3) (boleh(nor[ix[t] * 4 + 3]) && !kelopak.has(sen[ix[t] * 4]) && besar[akar(sama[ix[t]])] >= KECIL ? I : utuh).push(ix[t], ix[t + 1], ix[t + 2]);
    const [r, e] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(I), P, 3, A, N, BOBOT, null, Math.floor((I.length * rasio) / 3) * 3, galat, []); return [Uint32Array.from([...r, ...utuh]), e];
  };
  const [f1, g1] = kelompok(0, nf, () => true, KAIN, 0.002), [f2, g2] = kelompok(nf, ni, (m) => m === 2, BENANG, 0.005);
  // urutan segitiga dan titik diatur supaya kartu grafis jarang menghitung titik yang sama dua kali
  for (const g of [f1, f2]) { const salin = Uint32Array.from(g), [peta] = MeshoptEncoder.reorderMesh(salin, true, false), balik = new Map(); for (const v of g) balik.set(peta[v], v); for (let i = 0; i < g.length; i++) g[i] = balik.get(salin[i]); }
  const peta = new Int32Array(nv).fill(-1), asal = []; const J = new Uint16Array(f1.length + f2.length); [...f1, ...f2].forEach((v, i) => { if (peta[v] < 0) { peta[v] = asal.length; asal.push(v); } J[i] = peta[v]; });
  const pilih = (C, a, l) => { const r = new C(asal.length * l); asal.forEach((v, i) => r.set(a.subarray(v * l, v * l + l), i * l)); return Buffer.from(r.buffer); };
  let h = JSON.stringify({ ...k, nv: asal.length, ni: J.length, nf: f1.length }); h += ' '.repeat((4 - ((Buffer.byteLength(h) + 4) % 4)) % 4); const H = Buffer.from(h), p0 = Buffer.alloc(4); p0.writeUInt32LE(H.length);
  const isi = zlib.gzipSync(Buffer.concat([p0, H, pilih(Int16Array, pos, 4), pilih(Int8Array, nor, 4), pilih(Uint8Array, war, 4), pilih(Int16Array, uv, 2), pilih(Uint8Array, sen, 4), Buffer.from(J.buffer)]), { level: 9 }); fs.writeFileSync(path.join(keluar, f), isi);
  console.log(`${f}: ${nv} -> ${asal.length} titik, ${ni / 3} -> ${J.length / 3} segitiga (berbulu ${nf / 3} -> ${f1.length / 3}), galat ${(g1 * 100).toFixed(2)}% dan ${(g2 * 100).toFixed(2)}%, ${(fs.statSync(path.join(masuk, f)).size / 1024) | 0} -> ${(isi.length / 1024) | 0} KB`);
}
