// Takarir di bawah panggung, seperti terjemahan film, dan benda-benda kecil di meja rapat.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import { buat } from './papan';
import type { Panggung, Wajah } from './panggung';

export type Nada = 'biasa' | 'salah' | 'info';
export class Kata {
  private el: HTMLElement; private sisa = 0; private kini: HTMLElement | null = null; private utama = 0;
  constructor(el: HTMLElement) { this.el = el; el.setAttribute('aria-live', 'polite'); }
  /** Kalimat pendek; `siapa` ditulis tebal di depan. Pesan penting tidak ditimpa oleh pesan biasa. */
  ucap(siapa: string, teks: string, nada: Nada = 'biasa', penting = false, lama = 0): void {
    if (this.utama > 0 && !penting) return;
    const e = document.createElement('div'); e.className = `takarir ${nada}`; if (siapa) { const b = document.createElement('b'); b.textContent = `${siapa} `; e.append(b); } e.append(teks);
    this.el.replaceChildren(e); this.kini = e; this.sisa = lama || Math.max(1.9, 1.0 + (siapa.length + teks.length) * 0.052); this.utama = penting ? this.sisa * 0.75 : 0;
  }
  maju(dt: number): void { this.utama = Math.max(0, this.utama - dt); if (this.kini && (this.sisa -= dt) <= 0) { this.bersih(); } }
  bersih(): void { this.el.replaceChildren(); this.kini = null; this.utama = 0; }
}

interface Hias { el: HTMLElement; x: number; z: number; y: number; v: number; r: number; vr: number; siapa?: Wajah }
/** Tinggi permukaan meja di dunia; sama dengan taplak() di Program/ruang.py. */
export const MEJA_Y = -0.62;
export class Benda {
  private el: HTMLElement; private pg: Panggung; private d: Hias[] = []; private tenda = new Map<Wajah, HTMLElement>();
  constructor(el: HTMLElement, pg: Panggung) { this.el = el; this.pg = pg; }
  /** Nama, gelas, dan dus snack di depan tiap orang. */
  tata(nama: [Wajah, string][]): void {
    this.el.replaceChildren(); this.d = []; this.tenda.clear();
    nama.forEach(([s, n], i) => {
      const a = this.pg.aktor[i], t = buat('tenda', this.el, n); buat('stiker', t); this.tenda.set(s, t); this.d.push({ el: t, x: a.x, z: 0.8, y: 0, v: 0, r: (i % 2 ? 1.2 : -1), vr: 0, siapa: s });
      if (i < nama.length - 1) { const dus = i % 2 === 1, g = buat(`hias ${dus ? 'dus' : 'gelas'}`, this.el); this.d.push({ el: g, x: a.x + a.jarak / 2, z: 0.9 + (i % 3) * 0.05, y: 0, v: 0, r: 0, vr: 0 }); }
    });
    this.taruh();
  }
  stiker(s: Wajah): void { this.tenda.get(s)?.classList.add('punya'); }
  /** Meja digebrak: semua benda melompat. */
  gebrak(n = 1): void { for (const h of this.d) { h.v = (1.4 + Math.random() * 1.2) * n; h.vr = (Math.random() - 0.5) * 240 * n; } }
  maju(dt: number): void {
    let gerak = false;
    for (const h of this.d) { if (h.y <= 0 && h.v === 0) continue; gerak = true; h.v -= 11 * dt; h.y += h.v * dt; h.r += h.vr * dt; if (h.y <= 0) { h.y = 0; h.v = Math.abs(h.v) > 0.5 ? -h.v * 0.34 : 0; h.vr *= -0.4; h.r *= 0.5; } }
    if (gerak) this.taruh();
  }
  taruh(): void { for (const h of this.d) { const [x, y] = this.pg.proyeksi(h.x, MEJA_Y + h.y, h.z); h.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${h.r.toFixed(1)}deg)`; } }
}
