// Akting boneka: tiap suasana hati hanya menentukan sasaran pose, lalu pegas yang menggerakkannya. Jadi semua gerak punya ancang-ancang dan ayunan.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import type { Boneka } from './boneka';
import type { Wajah } from './panggung';

export type Laku = 'diam' | 'angkat' | 'siap' | 'panas' | 'kesal' | 'sembunyi' | 'intip' | 'napas' | 'senang' | 'oh' | 'kaget' | 'mikir' | 'catat' | 'tunjuk' | 'sambut' | 'ngeri' | 'sorak' | 'lesu' | 'tarik' | 'hormat';
const KUNCI = ['naik', 'condong', 'bungkuk', 'putar', 'angguk', 'tengok', 'miring', 'mulut', 'kelopak', 'alis', 'marah', 'lx', 'ly', 'kiA', 'kiD', 'kiS', 'kiT', 'kaA', 'kaD', 'kaS', 'kaT'] as const;
type Kunci = (typeof KUNCI)[number];
type Pose = Record<Kunci, number>;
/** Kekakuan dan redaman pegas: makin kecil redaman, makin membal. */
const PEGAS: Partial<Record<Kunci, [number, number]>> = { naik: [150, 14], mulut: [1400, 62], kelopak: [1600, 70], lx: [900, 55], ly: [900, 55], angguk: [170, 15], tengok: [120, 15], miring: [120, 12], alis: [300, 22], marah: [300, 22] };
const DASAR: Pose = { naik: 0, condong: 0, bungkuk: 0, putar: 0, angguk: 0, tengok: 0, miring: 0, mulut: 0, kelopak: 0, alis: 0, marah: 0, lx: 0, ly: 0, kiA: 0.1, kiD: 0.55, kiS: -0.75, kiT: 0, kaA: 0.1, kaD: 0.55, kaS: -0.75, kaT: 0 };
/** Kelopak santai tiap orang: inilah separuh dari wataknya. */
const LID: Record<Wajah, number> = { suci: -0.85, bagas: -0.62, rara: -0.5, dito: -0.45, vina: -0.7, nanda: -1, zainul: -0.75 };
/** Cara duduk khas, ditambahkan ke semua pose. */
const WATAK: Record<Wajah, Partial<Pose>> = {
  suci: {}, bagas: { bungkuk: -0.06, angguk: -0.08, miring: 0.05 }, rara: { bungkuk: 0.07, angguk: 0.1, naik: -0.06 }, dito: { condong: -0.06, miring: -0.1, bungkuk: 0.05 },
  vina: { angguk: -0.06, tengok: 0.05, putar: 0.08 }, nanda: { miring: 0.08, angguk: -0.03 }, zainul: { bungkuk: -0.03 },
};
const s = Math.sin, jepit = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class Aktor {
  readonly b: Boneka; readonly siapa: Wajah; readonly kursi: number; readonly dasarY: number;
  x = 0; jarak = 1.7;
  /** Tangan yang memegang papan. */
  kanan: boolean;
  laku: Laku = 'diam'; tetap: Laku = 'diam'; t = 0;
  /** 0..1: seberapa tinggi papan terangkat; dipakai papan.ts untuk letak karton. */
  pegang = 0; tongkat = true;
  /** Jarak mendatar papan dari kursinya (satuan dunia), supaya ujung tongkat selalu tersembunyi di balik karton. */
  ulur = 0;
  bicara = 0; arah: Wajah | 'kamera' | null = null;
  kumis = false; kumisLepas = 0;
  private sisa = 0; private w = Math.random() * 10; private p: Pose = { ...DASAR }; private v: Pose = Object.fromEntries(KUNCI.map((k) => [k, 0])) as Pose;
  private kedip = 1 + Math.random() * 3; private tutup = 0; private lirik = 0; private mx = 0; private my = 0; private suku = 0; private buka = 0; private hop = 0; private vhop = 0; private hy = 0; private hx = 0; private ax = 0; private ay = 0; private vax = 0; private vay = 0;

  constructor(b: Boneka, siapa: Wajah, kursi: number, dasarY: number) {
    this.b = b; this.siapa = siapa; this.kursi = kursi; this.dasarY = dasarY; this.kanan = kursi % 2 === 1;
    b.grup.position.set(0, dasarY, 0); b.grup.rotation.set(0, 0, 0); b.redup.value = 1;
  }
  /** Suasana sementara (detik), lalu kembali ke suasana tetap. */
  main(l: Laku, detik = 0): void { this.laku = l; this.t = 0; if (detik) this.sisa = detik; else { this.sisa = 0; this.tetap = l; } }
  loncat(n = 1): void { this.vhop += 2.6 * n; }
  /** Langsung ke pose tanpa animasi (awal level). */
  mapan(): void { const q = this.sasaran(); for (const k of KUNCI) { this.p[k] = q[k]; this.v[k] = 0; } this.pegang = 0; }
  /** Titik dunia tempat tongkat bertemu papan. */
  ujung(): [number, number, number] { const a = this.kanan ? 1 : -1, p = this.pegang; return [this.x + this.p.condong * -1.1 + this.ulur + a * 0.12, 0.2 + p * 1.02 + this.hop, -0.28]; }

  private sasaran(): Pose {
    const q: Pose = { ...DASAR, kelopak: LID[this.siapa] }, t = this.t, w = this.w, W = WATAK[this.siapa];
    for (const k in W) q[k as Kunci] += W[k as Kunci]!;
    const pegang = (n: number) => { const [A, D, S, T] = [0.25 + n * 1.72, 0.5 - n * 0.4, -0.6 + n * 0.95, n * 0.1]; if (this.kanan) { q.kaA = A; q.kaD = D; q.kaS = S; q.kaT = T; } else { q.kiA = A; q.kiD = D; q.kiS = S; q.kiT = T; } };
    const bebas = (A: number, D: number, S: number, T = 0) => { if (this.kanan) { q.kiA = A; q.kiD = D; q.kiS = S; q.kiT = T; } else { q.kaA = A; q.kaD = D; q.kaS = S; q.kaT = T; } };
    const dua = (A: number, D: number, S: number, T = 0) => { q.kiA = q.kaA = A; q.kiD = q.kaD = D; q.kiS = q.kaS = S; q.kiT = q.kaT = T; };
    switch (this.laku) {
      case 'diam': break;
      case 'angkat': pegang(1); q.bungkuk -= 0.04; q.angguk -= 0.06; q.naik += 0.05; q.alis = 0.035; bebas(0.45 + s(w * 5.1) * 0.22, 0.75 + s(w * 3.7) * 0.2, -0.25 + s(w * 6.3) * 0.35); if (this.siapa === 'bagas') { bebas(0.5, 0.95, -1.25 + s(w * 8) * 0.12); q.angguk -= 0.06; } if (this.siapa === 'rara') { q.angguk += 0.1; bebas(0.1, 0.9, -1.2); } break;
      case 'siap': pegang(1); q.alis = 0.02; q.miring += s(w * 1.6) * 0.03; break;
      case 'panas': pegang(1); q.bungkuk = 0.16; q.angguk = -0.02 + s(w * 44) * 0.02; q.marah = 1; q.alis = -0.03; q.kelopak = -0.62; q.condong = s(w * 52) * 0.016; q.naik = 0.06; bebas(0.9, 1.0, 0.1 + s(w * 18) * 0.18); break;
      case 'kesal': q.putar = this.kursi % 2 ? 0.6 : -0.6; q.tengok = this.kursi % 2 ? 0.5 : -0.5; q.angguk = -0.12; q.kelopak = -0.1; q.marah = 0.8; q.naik = -0.12; dua(0.1, 1.15, -1.5); break;
      case 'sembunyi': q.naik = -1.62 + s(w * 0.9) * 0.02; q.bungkuk = 0.12; q.angguk = 0.06; dua(0.1, 0.4, -0.5); break;
      case 'intip': q.naik = -0.93; q.angguk = -0.16; q.kelopak = -0.95; q.alis = 0.05; q.lx = s(w * 1.7) * 0.4; dua(0.15, 1.2, -0.6); break;
      case 'napas': q.bungkuk = -0.2; q.angguk = -0.28; q.mulut = 0.42; q.naik = 0.1; q.alis = 0.06; q.kelopak = -0.2; pegang(0.45); bebas(0.5, 0.8, -1.2); break;
      case 'senang': q.angguk = s(t * 11) * 0.13; q.kelopak = -0.25; q.mulut = 0.2; q.alis = 0.04; q.naik = Math.max(0, s(t * 9)) * 0.06; break;
      case 'oh': q.angguk = 0.2; q.tengok = -0.12; q.alis = 0.05; q.mulut = t < 0.5 ? 0.2 : 0; q.kelopak -= 0.12; q.naik = -0.05; break;
      case 'kaget': q.bungkuk = -0.18; q.angguk = -0.1; q.kelopak = -1; q.alis = 0.09; q.mulut = 0.3; q.naik = 0.1; dua(1.0, 0.6, 0.9); break;
      case 'mikir': q.miring = 0.2; q.lx = 0.3; q.ly = -0.32; q.alis = 0.05; q.marah = 0.3; bebas(0.2, 1.35, -1.75); break;
      case 'catat': q.angguk = 0.27; q.ly = 0.25; q.bungkuk = 0.12; q.kaA = 0.1; q.kaD = 1.0 + s(w * 17) * 0.06; q.kaS = -1.0 + s(w * 26) * 0.16; q.kelopak = -0.5; break;
      case 'tunjuk': q.tengok = 0.28; q.angguk = -0.02; q.kaA = 0.62; q.kaD = 0.9; q.kaS = 0.15; q.kaT = -0.2; q.alis = 0.03; break;
      case 'sambut': q.tengok = 0.25; q.miring = 0.12; q.kaA = 0.85; q.kaD = 0.8; q.kaS = 0.5; q.kiA = 0.3; q.alis = 0.05; q.kelopak -= 0.1; break;
      case 'ngeri': q.naik = -0.16; q.bungkuk = 0.05; q.kelopak = -1; q.marah = -0.9; q.alis = 0.07; q.mulut = 0.16 + s(w * 38) * 0.05; dua(0.55, 1.1, 0.9); q.condong = s(w * 46) * 0.01; break;
      case 'sorak': dua(2.15 + s(w * 12) * 0.2, 0.1, 0.45); q.naik = 0.06 + Math.abs(s(w * 7)) * 0.16; q.mulut = 0.38; q.kelopak = -0.3; q.alis = 0.06; q.condong = s(w * 7) * 0.07; break;
      case 'lesu': q.naik = -0.2; q.bungkuk = 0.22; q.angguk = 0.3; q.kelopak = 0.05; q.marah = -0.7; dua(0.02, 0.2, 0); break;
      case 'tarik': pegang(0.82); q.bungkuk = -0.16; q.condong = (this.kanan ? -1 : 1) * 0.1; q.marah = 0.9; q.kelopak = -0.4; q.mulut = 0.16; q.angguk = -0.1; break;
      case 'hormat': q.bungkuk = 0.34 * Math.min(1, t * 4) * (t < 1 ? 1 : Math.max(0, 1 - (t - 1) * 3)); q.angguk = q.bungkuk * 0.7; q.kelopak = -0.3; break;
    }
    return q;
  }
  maju(dt: number, semua: readonly Aktor[], gerah: number): void {
    this.t += dt; this.w += dt; if (this.sisa > 0 && (this.sisa -= dt) <= 0) { this.laku = this.tetap; this.t = 0; }
    const q = this.sasaran(), w = this.w;
    // melihat lawan bicara
    if (this.arah && this.laku !== 'kesal' && this.laku !== 'catat') { const o = semua.find((a) => a.siapa === this.arah), g = o ? jepit((o.x - this.x) / (this.jarak * 1.5), -1, 1) : 0; q.tengok += g * 0.5; q.putar += g * 0.12; q.lx += g * 0.22; }
    // napas, badan tidak pernah benar-benar diam
    q.naik += s(w * 1.7) * 0.012; q.condong += s(w * 0.73 + this.kursi) * 0.014; q.miring += s(w * 0.91 + this.kursi * 2) * 0.018; q.kiS += s(w * 1.1) * 0.04; q.kaS += s(w * 1.3 + 1) * 0.04;
    if (gerah > 0.45 && (this.laku === 'diam' || this.laku === 'siap')) { const n = (gerah - 0.45) * 1.6; q.kelopak += n * 0.35; q.angguk += n * 0.08; if (this.laku === 'diam') { const k = this.kursi % 2 ? 'ka' : 'ki'; q[`${k}A`] = 0.25; q[`${k}D`] = 1.5; q[`${k}S`] = -0.9 + s(w * 15) * 0.4; } }
    // lirikan kecil
    if ((this.lirik -= dt) < 0) { this.lirik = 0.5 + Math.random() * 1.9; this.mx = (Math.random() - 0.5) * 0.28; this.my = (Math.random() - 0.5) * 0.14; if (Math.random() < 0.3) this.kedip = 0; }
    q.lx += this.mx; q.ly += this.my;
    // bicara: rahang terbuka per suku kata
    if (this.bicara > 0) { this.bicara -= dt; if ((this.suku -= dt) < 0) { this.suku = 0.1 + Math.random() * 0.09; this.buka = this.buka > 0.2 ? 0.03 : 0.26 + Math.random() * 0.26; if (this.buka > 0.2) this.v.angguk -= 0.8; } q.mulut = this.buka; q.angguk -= 0.03; }
    if ((this.kedip -= dt) < 0) { this.tutup = 0.12; this.kedip = 1.8 + Math.random() * 3.8; }
    if (this.tutup > 0) { this.tutup -= dt; q.kelopak = 0.75; }
    // pegas, langkah kecil supaya stabil
    const n = Math.ceil(dt / 0.012), h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const k of KUNCI) { const [a, b] = PEGAS[k] ?? [140, 13]; this.v[k] += ((q[k] - this.p[k]) * a - this.v[k] * b) * h; this.p[k] += this.v[k] * h; }
      this.vhop += (-this.hop * 260 - this.vhop * 11) * h; this.hop += this.vhop * h;
    }
    const mau = this.laku === 'angkat' || this.laku === 'siap' || this.laku === 'panas' || this.laku === 'tarik' ? 1 : 0; this.pegang += (mau - this.pegang) * (1 - Math.exp(-dt * (mau ? 16 : 26)));
    this.pasang(dt);
  }
  private pasang(dt: number): void {
    const p = this.p, u = this.b.tulang, g = this.b.grup;
    g.position.set(this.x, this.dasarY + p.naik + this.hop, 0);
    u.badan.rx = p.bungkuk; u.badan.ry = p.putar; u.badan.rz = p.condong;
    u.kepala.rx = p.angguk; u.kepala.ry = jepit(p.tengok, -0.95, 0.95); u.kepala.rz = p.miring;
    u.rahang.rx = jepit(p.mulut, -0.02, 0.75);
    u.kelopak_ki.rx = u.kelopak_ka.rx = jepit(p.kelopak, -1.05, 0.8);
    u.mata_ki.ry = u.mata_ka.ry = jepit(p.lx, -0.5, 0.5); u.mata_ki.rx = u.mata_ka.rx = jepit(p.ly, -0.4, 0.4);
    u.alis_ki.y = u.alis_ka.y = p.alis - Math.max(0, p.marah) * 0.04; u.alis_ki.rz = -p.marah * 0.42; u.alis_ka.rz = p.marah * 0.42;
    const tangan = (k: 'ki' | 'ka', a: number) => {
      u[`lengan_${k}`].rz = a * p[`${k}A`]; u[`lengan_${k}`].rx = -p[`${k}D`]; u[`siku_${k}`].rz = a * p[`${k}S`]; u[`siku_${k}`].rx = -Math.max(0, -p[`${k}S`]) * 0.55; u[`tangan_${k}`].rz = a * p[`${k}T`];
    };
    tangan('ki', -1); tangan('ka', 1);
    u.tongkat_ki.s = !this.kanan && this.pegang > 0.2 ? 0.001 : 1; u.tongkat_ka.s = this.kanan && this.pegang > 0.2 ? 0.001 : 1; u.tongkat_ki.rz = p.kiA * 0.1; u.tongkat_ka.rz = p.kaA * -0.1;
    if (u.kumis) { u.kumis.s = this.kumis && this.kumisLepas < 1 ? 1 : 0.001; u.kumis.rz = this.kumisLepas * 1.1; u.kumis.y = -this.kumisLepas * 0.12; }
    // rambut dan bagian lembut tertinggal di belakang gerakan kepala
    const hx = this.x + p.condong * -1.3 + p.tengok * 0.35 + p.miring * -0.5, hy = p.naik + this.hop + p.angguk * -0.2, vx = (hx - this.hx) / Math.max(dt, 0.01), vy = (hy - this.hy) / Math.max(dt, 0.01);
    this.hx = hx; this.hy = hy; if (Math.abs(vx) > 12 || Math.abs(vy) > 12) { this.ax = this.ay = this.vax = this.vay = 0; }
    else { const tx = jepit(-vx * 0.085, -0.2, 0.2), ty = jepit(-vy * 0.07, -0.16, 0.16), n = Math.ceil(dt / 0.012), h = dt / n; for (let i = 0; i < n; i++) { this.vax += ((tx - this.ax) * 190 - this.vax * 9) * h; this.ax += this.vax * h; this.vay += ((ty - this.ay) * 190 - this.vay * 9) * h; this.ay += this.vay * h; } }
    this.b.ayun.set(jepit(this.ax, -0.22, 0.22), jepit(this.ay, -0.2, 0.2), 0);
    this.b.hitung();
  }
}
