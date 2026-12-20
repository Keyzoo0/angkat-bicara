// Semua suara dibuat langsung di browser: band kantor (bas, gitar redam, ketuk meja, ketik), ocehan boneka, dan efek kertas.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import type { Wajah } from './panggung';

type Gel = OscillatorType;
const MUSIK = 0.17, EFEK = 1.5, hz = (s: number) => 220 * 2 ** (s / 12);
/** Watak suara: [nada dasar, naik turun, dua formant vokal terbuka, dua formant vokal tertutup, kasar, suku kata per detik]. */
const PITA: Record<Wajah, { f: number; g: number; a: [number, number]; b: [number, number]; j: Gel; s: number }> = {
  suci: { f: 262, g: 0.22, a: [850, 1550], b: [430, 2100], j: 'sawtooth', s: 7.5 }, bagas: { f: 112, g: 0.3, a: [680, 1080], b: [380, 820], j: 'sawtooth', s: 7 }, rara: { f: 330, g: 0.16, a: [700, 1900], b: [330, 2400], j: 'triangle', s: 5.2 },
  dito: { f: 142, g: 0.1, a: [600, 1000], b: [420, 760], j: 'sawtooth', s: 5 }, vina: { f: 236, g: 0.34, a: [900, 1750], b: [380, 2250], j: 'square', s: 8.6 }, nanda: { f: 296, g: 0.5, a: [950, 1600], b: [450, 2000], j: 'sawtooth', s: 8.4 },
  zainul: { f: 96, g: 0.2, a: [640, 1020], b: [360, 780], j: 'sawtooth', s: 6 },
};
/** Bas berjalan 16 ketuk per akor, gaya bossa kantor yang agak canggung. */
const AKOR = [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]] as const, BAS = [0, -12, 9 - 12, 4 - 12] as const;
const LAGU: (number | null)[] = [7, null, null, 11, null, 9, null, null, 4, null, null, 7, null, null, null, null, 9, null, null, 12, null, 11, null, null, 5, null, null, 9, null, 7, null, null, 7, null, 9, null, 11, null, 12, null, null, 14, null, null, 12, null, null, null, 11, null, null, 7, null, 9, null, 5, null, 4, null, null, 2, null, null, null];

export class Suara {
  private c: AudioContext | null = null; private musik!: GainNode; private efek!: GainNode; private saring!: BiquadFilterNode; private bising!: AudioBuffer; private langkah = 0; private berikut = 0; private jam = 0; private tegang = 0; private isi = 0.5; nyala = true;

  /** Harus dipanggil dari sentuhan pertama pemain (aturan browser). */
  bangun(): void {
    if (this.c) { if (this.c.state === 'suspended' && !document.hidden) void this.c.resume(); return; }
    const K = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!K) return;
    const c = (this.c = new K()), b = c.createDynamicsCompressor(), t = c.createDynamicsCompressor(); b.threshold.value = -16; b.ratio.value = 4; t.threshold.value = -5; t.ratio.value = 20; t.knee.value = 2; t.attack.value = 0.001; t.release.value = 0.08; b.connect(t).connect(c.destination);
    this.saring = c.createBiquadFilter(); this.saring.type = 'lowpass'; this.saring.frequency.value = 5200; this.musik = c.createGain(); this.musik.gain.value = this.nyala ? MUSIK : 0; this.musik.connect(this.saring).connect(b); this.efek = c.createGain(); this.efek.gain.value = this.nyala ? EFEK : 0; this.efek.connect(b);
    this.bising = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.bising.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.berikut = c.currentTime + 0.12; this.jam = window.setInterval(() => this.jadwal(), 50);
  }
  setNyala(b: boolean): void { this.nyala = b; if (!this.c) return; const t = this.c.currentTime; this.musik.gain.setTargetAtTime(b ? MUSIK : 0, t, 0.05); this.efek.gain.setTargetAtTime(b ? EFEK : 0, t, 0.02); }
  tidur(b: boolean): void { if (!this.c) return; if (b) void this.c.suspend(); else void this.c.resume(); }
  berhenti(): void { clearInterval(this.jam); }
  /** Isi = banyaknya alat musik (0..1); tegang = panas ruangan (0..1). */
  suasana(isi: number, tegang: number): void { this.isi = isi; this.tegang = tegang; if (this.c) this.saring.frequency.setTargetAtTime(isi < 0.2 ? 900 : 5200, this.c.currentTime, 0.2); }

  private jadwal(): void {
    const c = this.c!; if (c.state !== 'running') return; if (this.berikut < c.currentTime - 0.3) this.berikut = c.currentTime + 0.05;
    const l = 60 / (104 + this.tegang * 30) / 4; while (this.berikut < c.currentTime + 0.16) { this.ketuk(this.langkah, this.berikut + (this.langkah % 2 ? l * 0.16 : 0), l); this.berikut += l; this.langkah = (this.langkah + 1) % 256; }
  }
  private ketuk(n: number, t: number, l: number): void {
    const b = n % 16, i = Math.floor(n / 16) % 4, a = AKOR[i], g = this.tegang > 0.6 ? 1 : 0;
    if (b === 0) this.bas(hz(BAS[i] - 12 + a[0] * 0 + g), t, l * 5); if (b === 6) this.bas(hz(BAS[i] - 5 + g), t, l * 1.6); if (b === 8) this.bas(hz(BAS[i] - 5 + g), t, l * 4.5); if (b === 14) this.bas(hz(BAS[i] - 12 + g), t, l * 1.6);
    if (this.isi > 0.15 && (b === 2 || b === 7 || b === 10 || b === 13)) a.forEach((s, k) => this.petik(hz(s + g), t + k * 0.006, b === 7 ? 0.07 : 0.1));
    if (this.isi > 0.35) { if (b % 4 === 0) this.desis(this.musik, t, 0.035, 900, 0.5, 'bandpass', 500, 1.2); if (b % 8 === 4) this.desis(this.musik, t, 0.06, 2300, 0.42, 'bandpass', 1500, 0.8); if (b % 2 === 1) this.desis(this.musik, t, 0.018, 5200, 0.16, 'highpass'); }
    const m = LAGU[(n % 128) >> 1]; if (this.isi > 0.55 && n % 2 === 0 && n >= 128 && m !== null && m !== undefined) this.vibra(hz(m + 12 + g), t, l * 4);
    if (this.tegang > 0.35 && b % 4 === 2) this.desis(this.musik, t, 0.05, 6500, 0.22 * this.tegang, 'highpass');
  }
  // ---------- alat ----------
  private nada(ke: AudioNode, j: Gel, f0: number, f1: number, t: number, d: number, v: number, serang = 0.004): void {
    const c = this.c!, o = c.createOscillator(), g = c.createGain(); o.type = j; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d * 0.85);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + serang); g.gain.setValueAtTime(v, t + serang + d * 0.12); g.gain.exponentialRampToValueAtTime(0.0012, t + d); o.connect(g).connect(ke); o.start(t); o.stop(t + d + 0.02);
  }
  private desis(ke: AudioNode, t: number, d: number, f: number, v: number, j: BiquadFilterType = 'bandpass', f1 = f, q = 1): void {
    const c = this.c!, s = c.createBufferSource(), g = c.createGain(), w = c.createBiquadFilter(); s.buffer = this.bising; s.loop = true; w.type = j; w.Q.value = q; w.frequency.setValueAtTime(f, t); w.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, d / 4)); g.gain.setValueAtTime(v, t + d * 0.35); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(w).connect(g).connect(ke); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.02);
  }
  private bas(f: number, t: number, d: number): void { this.nada(this.musik, 'triangle', f * 0.97, f, t, d, 0.75, 0.01); this.nada(this.musik, 'sine', f * 2, f * 2, t, d * 0.4, 0.14, 0.006); }
  private petik(f: number, t: number, v: number): void { this.nada(this.musik, 'triangle', f, f * 0.999, t, 0.26, v * 1.5); this.desis(this.musik, t, 0.012, 3000, v * 0.6); }
  private vibra(f: number, t: number, d: number): void { this.nada(this.musik, 'sine', f, f, t, d * 1.6, 0.26, 0.004); this.nada(this.musik, 'sine', f * 4, f * 4, t, 0.12, 0.06, 0.002); }

  // ---------- ocehan boneka ----------
  /** Suku kata acak lewat dua penyaring; tiap orang punya nada dan kecepatan sendiri. */
  bicara(s: Wajah, lama: number, marah = false): void {
    const c = this.c; if (!c || !this.nyala || c.state !== 'running') return; const P = PITA[s], o = c.createOscillator(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), n = Math.max(2, Math.round(lama * P.s)), l = lama / n, t0 = c.currentTime + 0.03, v = (marah ? 0.5 : 0.34) * (s === 'rara' ? 0.75 : 1) * (P.j === 'square' ? 0.62 : 1);
    o.type = P.j; for (const f of [f1, f2]) { f.type = 'bandpass'; f.Q.value = 5; } g.gain.setValueAtTime(0.0001, t0);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * l, x = P.f * (marah ? 1.18 : 1) * (1 + (Math.random() - 0.5) * P.g + (i === n - 1 ? -0.12 : 0.08 * Math.sin(i * 1.7))), buka = Math.random() < 0.6, k = buka ? P.a : P.b, jeda = Math.random() < 0.12 && i > 0 && i < n - 1;
      o.frequency.setValueAtTime(x, t); o.frequency.linearRampToValueAtTime(x * (0.92 + Math.random() * 0.16), t + l * 0.9); f1.frequency.setTargetAtTime(k[0] * (0.9 + Math.random() * 0.2), t, 0.018); f2.frequency.setTargetAtTime(k[1] * (0.9 + Math.random() * 0.2), t, 0.018);
      g.gain.setTargetAtTime(jeda ? 0.0001 : v, t, 0.012); g.gain.setTargetAtTime(v * 0.12, t + l * 0.62, 0.02);
    }
    const akhir = t0 + lama; g.gain.setTargetAtTime(0.0001, akhir, 0.03); o.connect(f1).connect(g); o.connect(f2).connect(g); g.connect(this.efek); o.start(t0); o.stop(akhir + 0.2);
  }
  /** Jawaban benar berturut-turut naik satu anak tangga nada. */
  kompak(n: number): void { const c = this.c; if (!c || !this.nyala || c.state !== 'running') return; const T = [0, 2, 4, 7, 9, 12, 14, 16, 19], s = T[Math.min(n - 1, T.length - 1)] + 12, t = c.currentTime + 0.01; this.nada(this.efek, 'sine', hz(s), hz(s), t, 0.35, 0.17); this.nada(this.efek, 'sine', hz(s + 7), hz(s + 7), t + 0.06, 0.3, 0.11); this.desis(this.efek, t, 0.03, 2600, 0.22); }

  bunyi(n: string): void {
    const c = this.c; if (!c || !this.nyala || c.state !== 'running') return; const t = c.currentTime + 0.004, e = this.efek, N = (j: Gel, a: number, b: number, w: number, d: number, v: number, s?: number) => this.nada(e, j, a, b, t + w, d, v, s), B = (w: number, d: number, f: number, v: number, f1 = f, j: BiquadFilterType = 'bandpass', q = 1) => this.desis(e, t + w, d, f, v, j, f1, q);
    switch (n) {
      case 'angkat': B(0, 0.1, 700, 0.5, 1900, 'bandpass', 0.8); B(0.05, 0.05, 340, 0.4, 260); break;
      case 'tulis': for (let i = 0; i < 5; i++) B(i * 0.06, 0.05, 3400 + (i % 2) * 900, 0.26, 2600, 'bandpass', 1.4); B(0, 0.04, 400, 0.7, 250); break;
      case 'coret': B(0, 0.16, 2600, 0.5, 4600, 'bandpass', 1.2); B(0.14, 0.12, 4600, 0.4, 2400, 'bandpass', 1.2); break;
      case 'mobil': N('sawtooth', 70, 150, 0, 0.3, 0.22, 0.05); B(0, 0.3, 320, 0.4, 700); N('square', 420, 420, 0.34, 0.09, 0.1); N('square', 420, 420, 0.46, 0.13, 0.1); break;
      case 'balik': B(0, 0.09, 1500, 0.5, 3200, 'bandpass', 0.8); B(0.08, 0.07, 900, 0.5, 500); break;
      case 'salah': N('sawtooth', 196, 120, 0, 0.26, 0.2, 0.01); N('sawtooth', 185, 110, 0.02, 0.28, 0.2, 0.01); B(0, 0.08, 500, 0.7, 250); break;
      case 'eits': N('sawtooth', 360, 250, 0, 0.1, 0.22); N('sawtooth', 300, 200, 0.12, 0.14, 0.22); B(0, 0.1, 1300, 0.4, 700); break;
      case 'gebrak': N('sine', 130, 46, 0, 0.28, 1); B(0, 0.09, 420, 1, 180); for (let i = 0; i < 4; i++) N('triangle', 1700 + i * 420, 1650 + i * 400, 0.05 + i * 0.035, 0.07, 0.08); break;
      case 'hela': B(0, 0.4, 1600, 0.3, 500, 'bandpass', 0.8); break;
      case 'napas': B(0, 0.5, 500, 0.55, 2600, 'bandpass', 0.9); B(0.1, 0.4, 1800, 0.2, 4200); break;
      case 'kesal': N('sawtooth', 240, 130, 0, 0.34, 0.2, 0.02); B(0.05, 0.3, 900, 0.5, 300); break;
      case 'pop': N('sine', 300, 900, 0, 0.1, 0.4); B(0, 0.03, 1800, 0.3); break;
      case 'colek': N('sine', 700, 300, 0, 0.09, 0.3); break;
      case 'benar': N('sine', hz(19), hz(19), 0, 0.22, 0.17); N('sine', hz(24), hz(24), 0.08, 0.35, 0.17); break;
      case 'klik': B(0, 0.025, 2400, 0.5, 1400); break;
      case 'kertas': B(0, 0.13, 3600, 0.36, 1900, 'bandpass', 0.7); B(0.08, 0.1, 4800, 0.24, 2600); break;
      case 'tik': for (let i = 0; i < 4; i++) B(i * 0.22, 0.025, i % 2 ? 2100 : 2700, 0.6, 1500, 'bandpass', 3); break;
      case 'tring': for (const [f, v] of [[2093, 0.2], [4186, 0.09], [6270, 0.04]] as const) N('sine', f, f, 0, 1.1, v, 0.002); B(0, 0.01, 5000, 0.3); break;
      case 'bel': for (let i = 0; i < 2; i++) for (const [f, v] of [[2093, 0.26], [4186, 0.12], [6270, 0.05]] as const) N('sine', f, f, i * 0.17, 1.4, v, 0.002); break;
      case 'toa': for (let i = 0; i < 3; i++) N('square', [587, 740, 880][i], [587, 740, 880][i], i * 0.13, 0.16, 0.09); B(0, 0.5, 1500, 0.14, 1500, 'bandpass', 3); break;
      case 'jangkrik': for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) N('sine', 4300, 4300, k * 0.55 + i * 0.045, 0.03, 0.05, 0.004); break;
      case 'stempel': N('sine', 140, 52, 0, 0.2, 1); B(0, 0.07, 700, 0.9, 240); break;
      case 'bintang': N('sine', hz(24), hz(24), 0, 0.2, 0.16); N('sine', hz(31), hz(31), 0.06, 0.4, 0.16); B(0, 0.03, 2200, 0.4); break;
      case 'denging': N('sine', 2500, 3150, 0, 0.5, 0.13, 0.08); break;
      case 'kumis': N('sine', 900, 180, 0, 0.6, 0.3); N('triangle', 160, 90, 0.6, 0.2, 0.5); break;
      case 'menang': [[0, 0], [4, 0.12], [7, 0.24], [12, 0.36], [11, 0.54], [12, 0.66]].forEach(([s, w]) => { N('triangle', hz(s + 12), hz(s + 12), w, w > 0.6 ? 0.9 : 0.2, 0.26); N('sine', hz(s + 4), hz(s + 4), w, w > 0.6 ? 0.9 : 0.2, 0.2); }); for (let i = 0; i < 16; i++) B(0.66 + Math.random() * 0.9, 0.03, 1500 + Math.random() * 1400, 0.26, 1000); break;
      case 'bubar': [[3, 0], [2, 0.26], [1, 0.52], [0, 0.78]].forEach(([s, w]) => N('sawtooth', hz(s), hz(s) * 0.97, w, w > 0.7 ? 0.9 : 0.24, 0.16, 0.02)); B(0, 0.4, 500, 0.8, 200); break;
    }
  }
}
