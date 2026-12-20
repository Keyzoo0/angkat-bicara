// Papan karton yang diangkat peserta: diketik huruf demi huruf, bisa diseret, dijentik, dan jatuh.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import type { Aktor } from './laku';
import type { Panggung } from './panggung';
import type { Tanda } from './sim';
import type { Aksi } from './ucapan';

const ARAH: Record<Aksi, string> = { catat: 'CATAT', parkir: 'PARKIR', luruskan: 'LURUSKAN', tanya: 'TANYA' };
export interface Papan { id: number; t: Tanda; a: Aktor; el: HTMLElement; tampil: HTMLElement; sisa: HTMLElement; cap: HTMLElement; x: number; y: number; vx: number; vy: number; seret: boolean; mati: boolean; huruf: number; w: number; fasa: number; sudut: number; getar: number; h: number; geser: number }
interface Sentuh { id: number; p: Papan; x0: number; y0: number; t0: number; jejak: [number, number, number][]; motong: boolean; jauh: number }

export const buat = (kelas: string, induk?: Element, teks = ''): HTMLElement => { const e = document.createElement('div'); e.className = kelas; if (teks) e.textContent = teks; induk?.append(e); return e; };

export class ParaPapan {
  readonly daftar: Papan[] = [];
  private wadah: HTMLElement; private pg: Panggung; private aksi: (id: number, a: Aksi) => void; private arahkan: (a: Aksi | null) => void;
  private jari: Sentuh | null = null; private jam = 0; aktif = false; pilih = -1;
  /** Besar satu satuan rancangan (800 x 360) dalam piksel. */
  u = 1;
  /** Saat memilih usulan, papan tidak punya arah: sentuhan apa pun berarti memilih. */
  bebas = false;

  constructor(pg: Panggung, wadah: HTMLElement, aksi: (id: number, a: Aksi) => void, arahkan: (a: Aksi | null) => void) {
    this.pg = pg; this.wadah = wadah; this.aksi = aksi; this.arahkan = arahkan;
    wadah.addEventListener('pointerdown', (e) => this.turun(e)); addEventListener('pointermove', (e) => this.gerak(e), { passive: true }); addEventListener('pointerup', (e) => this.naik(e, false)); addEventListener('pointercancel', (e) => this.naik(e, true));
  }
  pasang(t: Tanda, a: Aktor): Papan {
    const gaya = t.jenis === 'serang' ? 'serang' : t.jenis === 'data' ? 'data' : `k${(t.id % 3) + 1}`, el = buat(`papan ${gaya}`, this.wadah), kar = buat('karton', el), tulis = buat('tulis', kar), tampil = document.createElement('span'), sisa = document.createElement('span');
    sisa.className = 'belum'; sisa.textContent = t.teks; tulis.append(tampil, sisa); const n = t.teks.length, huruf = [1.85, 1.62, 1.42, 1.3, 1.18];
    const cap = buat('cap', kar); buat('gagang', el); el.dataset.id = String(t.id);
    const p: Papan = { id: t.id, t, a, el, tampil, sisa, cap, x: 0, y: 0, vx: 0, vy: 0, seret: false, mati: false, huruf: -1, w: 0, fasa: Math.random() * 9, sudut: 0, getar: 0, h: 0, geser: 0 };
    for (let i = n <= 18 ? 0 : n <= 27 ? 1 : n <= 40 ? 2 : 3; i < huruf.length; i++) { tulis.style.fontSize = `${huruf[i]}rem`; if (kar.offsetHeight <= 72 * this.u) break; } // paling tinggi tiga baris, supaya wajahnya tidak tertutup
    this.daftar.push(p); p.h = kar.offsetHeight; p.w = kar.offsetWidth; this.taruh(p, 0); return p;
  }
  ukur(): void { for (const p of this.daftar) { const k = p.el.firstElementChild as HTMLElement; p.h = k.offsetHeight; p.w = k.offsetWidth; } }
  cari(id: number): Papan | undefined { return this.daftar.find((p) => p.id === id); }
  kosongkan(): void { for (const p of this.daftar) p.el.remove(); this.daftar.length = 0; this.jari = null; this.arahkan(null); }
  ganti(): void { for (const p of this.daftar) { p.huruf = -1; } }

  // ---------- sentuhan ----------
  private turun(e: PointerEvent): void {
    if (!this.aktif || this.jari) return; const el = (e.target as Element).closest<HTMLElement>('.papan'); if (!el) return;
    const p = this.cari(Number(el.dataset.id)); if (!p || p.mati) return;
    e.preventDefault(); p.seret = true; p.el.classList.add('seret'); this.jari = { id: e.pointerId, p, x0: e.clientX, y0: e.clientY, t0: performance.now(), jejak: [[performance.now(), e.clientX, e.clientY]], motong: false, jauh: 0 };
  }
  private gerak(e: PointerEvent): void {
    const j = this.jari; if (!j || e.pointerId !== j.id) return; const t = performance.now(), dx = e.clientX - j.x0, dy = e.clientY - j.y0;
    j.jejak.push([t, e.clientX, e.clientY]); while (j.jejak.length > 2 && t - j.jejak[0][0] > 90) j.jejak.shift(); j.jauh = Math.max(j.jauh, Math.hypot(dx, dy));
    const tahan = j.p.t.fase === 'bicara' || j.p.t.panas > 0 ? 0.28 : 1; j.p.x = dx * tahan; j.p.y = dy * (dy < 0 ? 0.35 : 1) * tahan;
    if (tahan < 1 && !j.motong && j.jauh > 20 * this.u) { j.motong = true; this.aksi(j.p.id, 'catat'); } // masih bicara: yang punya papan tidak mau melepas
    const a = tahan < 1 || this.bebas ? null : this.arah(dx, dy, 16); this.arahkan(a); this.cap(j.p, a, Math.hypot(dx, dy));
  }
  private arah(dx: number, dy: number, batas: number): Aksi | null { const b = batas * this.u; if (dy > b && dy > Math.abs(dx) * 0.85) return 'luruskan'; if (Math.abs(dx) < b) return null; return dx < 0 ? 'catat' : 'parkir'; }
  private cap(p: Papan, a: Aksi | null, d: number): void { const k = a ? Math.min(1, (d / this.u - 12) / 34) : 0; p.cap.style.opacity = String(Math.max(0, k)); if (a) { p.cap.textContent = ARAH[a]; p.cap.dataset.a = a; } }
  private naik(e: PointerEvent, batal: boolean): void {
    const j = this.jari; if (!j || e.pointerId !== j.id) return; this.jari = null; j.p.seret = false; j.p.el.classList.remove('seret'); this.arahkan(null); this.cap(j.p, null, 0);
    if (batal || j.p.mati || !this.aktif) return; const t = performance.now(), [t1, x1, y1] = j.jejak[0], w = Math.max(16, t - t1), vx = ((e.clientX - x1) / w) * 1000, vy = ((e.clientY - y1) / w) * 1000;
    if (j.motong) return; if (this.bebas) { this.aksi(j.p.id, 'tanya'); return; }
    if (j.jauh < 10 * this.u) { this.aksi(j.p.id, 'tanya'); return; }
    const a = this.arah(e.clientX - j.x0 + vx * 0.11, e.clientY - j.y0 + vy * 0.11, 42); if (a) { j.p.vx = vx; j.p.vy = vy; this.aksi(j.p.id, a); }
  }
  /** Papan paling lama yang siap dijawab, untuk pemain papan ketik. */
  tertua(): Papan | undefined { const s = this.daftar.filter((p) => !p.mati && p.t.fase === 'siap').sort((a, b) => b.t.umur - a.t.umur); return s.find((p) => p.id === this.pilih) ?? s[0]; }
  berikut(): void { const s = this.daftar.filter((p) => !p.mati), i = s.findIndex((p) => p === this.tertua()); if (s.length) this.pilih = s[(i + 1) % s.length].id; }

  // ---------- tampilan ----------
  private taruh(p: Papan, dt: number): void {
    const u = p.a.ujung(), [sx, sy] = this.pg.proyeksi(p.a.x + (u[0] - p.a.x) * 0.22, u[1], u[2]), k = Math.min(1, Math.max(0, (p.a.pegang - 0.25) / 0.6)), siap = p.t.fase === 'siap' && p.t.panas <= 0, tunggu = siap ? p.t.umur / p.t.sabar : 0;
    if (!p.seret) { p.vx += (-p.x * 260 - p.vx * 20) * dt; p.vy += (-p.y * 260 - p.vy * 20) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    p.getar = Math.max(0, p.getar - dt); p.fasa += dt;
    const gusar = p.t.panas > 0 ? 1 : p.getar > 0 ? 1.2 : tunggu > 0.72 ? (tunggu - 0.72) * 2.2 : 0, goyang = Math.sin(p.fasa * 47) * gusar * 3.4, mau = Math.sin(p.fasa * 1.9) * 1.1 + goyang + p.x * 0.07 / this.u + Math.max(0, tunggu - 0.35) * (p.a.kanan ? 11 : -11);
    p.sudut += (mau - p.sudut) * Math.min(1, dt * 22);
    const x = this.mendatar(p, sx) + p.geser; p.a.ulur = (x - this.pg.proyeksi(p.a.x, 1.2, -0.28)[0]) / this.pg.skala; const y = Math.max(p.h + 3 * this.u, sy);
    p.el.style.transform = `translate3d(${(x + p.x).toFixed(1)}px,${(y + p.y + (1 - k) * 46 * this.u).toFixed(1)}px,0) rotate(${p.sudut.toFixed(2)}deg) scale(${(0.35 + 0.65 * k + (p.seret ? 0.07 : 0)).toFixed(3)})`; p.el.style.opacity = k < 0.15 ? '0' : '1';
  }
  private mendatar(p: Papan, sx = this.pg.proyeksi(p.a.x + (p.a.kanan ? 0.066 : -0.066), 1.2, -0.28)[0]): number { const w = p.w / 2; return Math.max(w + 12.6 * 10 * this.u, Math.min(this.pg.lebar - w - 2 * this.u, sx)); }
  /** Papan yang bertetangga saling menggeser supaya tulisannya tetap terbaca. */
  private longgarkan(dt: number): void {
    const s = this.daftar.filter((p) => !p.mati).sort((a, b) => a.a.x - b.a.x), x = s.map((p) => this.mendatar(p)), m = [...x];
    for (let k = 0; k < 4; k++) for (let i = 1; i < s.length; i++) { const perlu = (s[i].w + s[i - 1].w) * 0.47, d = m[i] - m[i - 1]; if (d < perlu) { const g = (perlu - d) / 2; m[i - 1] = this.mendatar(s[i - 1], m[i - 1] - g); m[i] = this.mendatar(s[i], m[i] + g); } }
    s.forEach((p, i) => { p.geser += (m[i] - x[i] - p.geser) * Math.min(1, dt * 14); });
  }
  maju(dt: number): void {
    this.longgarkan(dt); this.jam += dt; const tua = this.pilih >= 0 ? this.tertua() : null;
    for (const p of this.daftar) {
      if (p.mati) continue; const n = Math.floor(p.t.huruf);
      if (n !== p.huruf) { p.huruf = n; p.tampil.textContent = p.t.teks.slice(0, n); p.sisa.textContent = p.t.teks.slice(n); p.el.classList.toggle('siap', p.t.fase === 'siap'); }
      p.el.classList.toggle('panas', p.t.panas > 0); p.el.classList.toggle('sorot', p === tua); this.taruh(p, dt);
    }
  }
  /** Papan terbang ke tujuannya di meja. Hasil: kapan mendarat (milidetik). */
  terbang(id: number, ke: DOMRect, benar: boolean, selesai: () => void): void {
    const p = this.cari(id); if (!p) { selesai(); return; } p.mati = true; this.daftar.splice(this.daftar.indexOf(p), 1);
    const el = p.el, dari = el.getBoundingClientRect(), m0 = getComputedStyle(el).transform, M = new DOMMatrix(m0 === 'none' ? '' : m0), s = M.a || 1, dx = ke.left + ke.width / 2 - (dari.left + dari.width / 2), dy = ke.top + ke.height / 2 - (dari.top + dari.height / 2), sisi = Math.sign(dx) || 1, d = 330 + Math.min(160, Math.hypot(dx, dy) * 0.25);
    el.classList.add('lepas'); el.style.opacity = '1';
    const T = (x: number, y: number, r: number, f: number, k: number) => `translate3d(${M.e + x}px,${M.f + y}px,0) perspective(600px) rotateZ(${r}deg) rotateX(${f}deg) scale(${k})`;
    const an = el.animate([{ transform: T(0, 0, p.sudut, 0, s), easing: 'cubic-bezier(.3,.1,.7,.8)' }, { transform: T(dx * 0.55, dy * 0.3 - 26 * this.u, sisi * 16, 24, 0.98), offset: 0.45, easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: T(dx, dy + 18 * this.u, sisi * -5, 48, 0.52) }], { duration: d, fill: 'forwards' });
    an.onfinish = () => {
      selesai();
      if (benar) { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }).onfinish = () => el.remove(); return; }
      el.animate([{ transform: T(dx, dy + 18 * this.u, sisi * -5, 48, 0.52) }, { transform: T(dx - sisi * 40 * this.u, dy - 34 * this.u, sisi * -60, 10, 0.5), offset: 0.35, easing: 'ease-in' }, { transform: T(dx - sisi * 80 * this.u, dy + 190 * this.u, sisi * -210, 0, 0.46) }], { duration: 620, fill: 'forwards' }).onfinish = () => el.remove();
    };
  }
  /** Papan dibalik karena alasannya sedang dicari. */
  balik(id: number): void {
    const p = this.cari(id); if (!p) return; p.mati = true; this.daftar.splice(this.daftar.indexOf(p), 1); const m = getComputedStyle(p.el).transform, M = new DOMMatrix(m === 'none' ? '' : m), T = `translate3d(${M.e}px,${M.f}px,0)`;
    p.el.animate([{ transform: `${T} rotate(${p.sudut}deg) scaleX(1)` }, { transform: `${T} rotate(${p.sudut + 4}deg) translateY(-6%) scaleX(.04)`, offset: 0.4 }, { transform: `${T} translateY(70%) scaleX(.5) scaleY(.4)`, opacity: 0 }], { duration: 300, fill: 'forwards', easing: 'ease-in' }).onfinish = () => p.el.remove();
  }
  /** Papan dijatuhkan pemiliknya yang kesal. */
  jatuh(id: number): void {
    const p = this.cari(id); if (!p) return; p.mati = true; this.daftar.splice(this.daftar.indexOf(p), 1); if (this.jari?.p === p) { this.jari = null; this.arahkan(null); }
    const m = getComputedStyle(p.el).transform, M = new DOMMatrix(m === 'none' ? '' : m), a = p.a.kanan ? 1 : -1, T = (x: number, y: number, r: number, k: number) => `translate3d(${M.e + x * this.u}px,${M.f + y * this.u}px,0) rotate(${r}deg) scale(${k})`;
    p.el.classList.add('lepas'); p.el.animate([{ transform: T(0, 0, p.sudut, 1) }, { transform: T(a * 16, -14, a * 12, 1), offset: 0.25, easing: 'ease-in' }, { transform: T(a * 46, 200, a * 96, 0.8), opacity: 1 }], { duration: 560, fill: 'forwards' }).onfinish = () => p.el.remove();
  }
}
