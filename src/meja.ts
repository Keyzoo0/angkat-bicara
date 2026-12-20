// Meja Suci: buku catatan (kiri), lembar kasus (tengah), lahan parkir obrolan dan bel (kanan), serta jam dinding.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import type { Kasus } from './kasus';
import { kunciSel } from './kasus';
import { buat } from './papan';
import type { Catatan } from './sim';
import type { Aksi } from './ucapan';

const RUAS: Record<string, number> = { '0': 0b1110111, '1': 0b0100100, '2': 0b1011101, '3': 0b1101101, '4': 0b0101110, '5': 0b1101011, '6': 0b1111011, '7': 0b0100101, '8': 0b1111111, '9': 0b1101111, ' ': 0, '-': 0b0001000, C: 0b1010011 };
/** Tujuh ruas lampu digital: atas, kiri atas, kanan atas, tengah, kiri bawah, kanan bawah, bawah. */
const BENTUK = ['M2 1h8l-2 2H4z', 'M1 2l2 2v5l-1 1-1-1z', 'M11 2v7l-1 1-1-1V4z', 'M3 10.5l1-1h4l1 1-1 1H4z', 'M1 12l1-1 1 1v5l-2 2z', 'M11 12v7l-2-2v-5l1-1z', 'M4 18h4l2 2H2z'];
export function angkaLed(teks: string): string {
  let x = 0, s = '';
  for (const c of teks) {
    if (c === ':') { s += `<path d="M${x + 1.5} 6h2v2h-2zM${x + 1.5} 13h2v2h-2z"/>`; x += 5.5; continue; }
    if (c === '°') { s += `<path fill-rule="evenodd" d="M${x} 1h5v5h-5zM${x + 1.5} 2.5v2h2v-2z"/>`; x += 6.5; continue; }
    const n = RUAS[c] ?? 0; BENTUK.forEach((d, i) => { s += `<path class="${n & (1 << i) ? '' : 'mati'}" transform="translate(${x} 0)" d="${d}"/>`; }); x += 13.5;
  }
  return `<svg viewBox="-1 0 ${x} 21" aria-hidden="true">${s}</svg>`;
}
const kecil = (n: number) => `${n}`;

export class Meja {
  readonly el: HTMLElement; readonly buku: HTMLElement; readonly lembar: HTMLElement; readonly parkir: HTMLElement; readonly bel: HTMLElement; readonly jam: HTMLElement;
  private daftar: HTMLElement; private hitung: HTMLElement; private isi: HTMLElement; private slot: HTMLElement; private waktu: HTMLElement; private suhu: HTMLElement; private batang: HTMLElement;
  private t = ''; private d = ''; private baris = new Map<number, HTMLElement>(); private k: Kasus | null = null;
  onBel = (): void => {}; onCatatan = (_: number): void => {}; onJam = (): void => {}; onPilih = (_: number): void => {};

  constructor(induk: HTMLElement, atas: HTMLElement) {
    this.el = buat('meja', induk);
    this.buku = buat('buku', this.el); this.hitung = buat('hitung', this.buku); this.daftar = buat('daftar', this.buku);
    this.lembar = buat('lembar', this.el); this.isi = buat('isi', this.lembar);
    this.parkir = buat('parkir', this.el); buat('nama', this.parkir, 'PARKIR TOPIK'); this.slot = buat('slot', this.parkir);
    this.bel = document.createElement('button'); this.bel.className = 'bel'; this.bel.setAttribute('aria-label', 'Simpulkan'); buat('kata', this.bel, 'SIMPULKAN'); this.el.append(this.bel);
    this.jam = document.createElement('button'); this.jam.className = 'jam'; this.jam.setAttribute('aria-label', 'Waktu dan suhu ruangan'); this.waktu = buat('waktu', this.jam); this.suhu = buat('suhu', this.jam); this.batang = buat('batang', this.jam); buat('isi', this.batang); atas.append(this.jam);
    this.bel.addEventListener('click', () => this.onBel()); this.jam.addEventListener('click', () => this.onJam());
    this.daftar.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-id]'); if (b) this.onCatatan(Number(b.dataset.id)); });
    this.isi.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-opsi]'); if (b && this.lembar.classList.contains('pilih')) this.onPilih(Number(b.dataset.opsi)); });
  }
  mulai(k: Kasus, tertutup: ReadonlySet<string>, target: number): void {
    this.daftar.replaceChildren(); this.baris.clear(); this.slot.replaceChildren(); this.bel.classList.remove('siap'); this.setTarget(0, target); this.lembar.classList.remove('pilih'); this.tabel(k, tertutup);
  }
  tabel(k: Kasus, tertutup: ReadonlySet<string>): void {
    this.k = k; const i3 = [0, 1, 2];
    this.isi.innerHTML = `<div class="kepala"><b>${k.judul}</b><span>LEMBAR KASUS</span></div><div class="aturan"><span>1. <b>${k.batas.teks}</b>.</span><span>2. ${k.tujuan}.</span></div>
<table><tr><th></th>${i3.map((i) => `<th data-opsi="${i}">${k.opsi[i]}</th>`).join('')}</tr>${k.kriteria.map((c) => `<tr><td>${c.nama}</td>${i3.map((i) => { const s = kunciSel(c.id, i), b = tertutup.has(s); return `<td data-opsi="${i}" data-sel="${s}" class="${b ? 'kosong' : ''}">${b ? '<i>?</i>' : c.sel(c.nilai[i])}</td>`; }).join('')}</tr>`).join('')}</table>`;
    for (const e of this.isi.querySelectorAll<HTMLElement>('th, td')) { const muat = (e.clientWidth - 2) / Math.max(1, e.scrollWidth); if (muat < 1) e.style.fontSize = `${Math.max(0.72, muat).toFixed(3)}em`; }
  }
  sel(id: string): HTMLElement | null { return this.isi.querySelector(`[data-sel="${id}"]`); }
  /** Menandai sel yang dibicarakan: hijau (cocok), merah (keliru), kuning (petunjuk). */
  sorot(sel: string[], warna: 'hijau' | 'merah' | 'kuning', lama = 1800): void { for (const s of sel) { const e = this.sel(s); if (!e) continue; e.classList.remove('hijau', 'merah', 'kuning'); void e.offsetWidth; e.classList.add(warna); setTimeout(() => e.classList.remove(warna), lama); } }
  bukaSel(s: string): void { const e = this.sel(s); if (!e || !this.k) return; const c = this.k.kriteria.find((x) => s.startsWith(x.id))!; e.classList.remove('kosong'); e.classList.add('terisi'); e.textContent = c.sel(c.nilai[Number(s.slice(c.id.length))]); }
  tukarSel(k: Kasus, c: string, a: number, b: number): void { this.k = k; const q = k.kriteria.find((x) => x.id === c)!; for (const i of [a, b]) { const e = this.sel(kunciSel(c, i)); if (!e) continue; const lama = e.textContent ?? ''; e.innerHTML = ''; buat('lama', e, lama); buat('ganti', e, q.sel(q.nilai[i])); e.classList.add('ralat'); } }
  setTarget(n: number, target: number): void { this.hitung.textContent = n >= target ? `${kecil(n)} catatan` : `${kecil(n)} / ${target}`; this.hitung.classList.toggle('cukup', n >= target); }
  /** Dua orang menyebut hal yang sama: cukup satu baris dengan tanda "2x". */
  tulis(c: Catatan): void {
    const lama = [...this.baris.values()].find((e) => e.dataset.teks === c.teks), b = lama ?? buat(`baris o-${c.siapa}`, this.daftar, c.teks);
    if (lama) { const n = Number(lama.dataset.kali ?? 1) + 1; lama.dataset.kali = String(n); lama.querySelector('b')?.remove(); const k = document.createElement('b'); k.textContent = ` ${n}x`; lama.append(k); } else { b.dataset.id = String(c.id); b.dataset.teks = c.teks; }
    this.baris.set(c.id, b); b.classList.remove('dua'); b.style.fontSize = ''; const muat = this.daftar.clientWidth / Math.max(1, b.scrollWidth); if (muat < 0.84) { b.classList.add('dua'); for (let f = 1.1; f > 0.84 && b.scrollHeight > b.clientHeight + 3; f -= 0.05) b.style.fontSize = `${f.toFixed(2)}rem`; } else if (muat < 1) b.style.fontSize = `${(1.15 * muat).toFixed(3)}rem`;
    b.classList.toggle('basi', c.basi && !c.coret); if (lama) this.daftar.scrollTo({ top: lama.offsetTop - this.daftar.clientHeight / 2, behavior: 'smooth' }); else this.gulung();
  }
  /** Catatan yang papannya masih terbang belum punya baris; ia ditandai saat mendarat di tulis(). */
  basi(daftar: readonly Catatan[]): void { for (const c of daftar) { const b = this.baris.get(c.id); if (c.basi && b) { b.classList.add('basi'); this.daftar.append(b); } } this.gulung(); }
  coret(id: number): void { this.baris.get(id)?.classList.add('coret'); }
  goyangBaris(id: number): void { this.baris.get(id)?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], 220); }
  private gulung(): void { const lebih = this.daftar.scrollHeight - this.daftar.clientHeight; this.daftar.scrollTo({ top: Math.max(0, lebih), behavior: 'smooth' }); }
  mobil(n: number): void { const m = buat(`mobil w${n % 4}`, this.slot), i = this.slot.childElementCount - 1; if (i >= 6) { m.style.left = `${8 + (i % 5) * 18}%`; m.style.top = '40%'; } else { m.style.left = `${4 + (i % 3) * 32}%`; m.style.top = i < 3 ? '1%' : '56%'; } if (this.slot.childElementCount > 11) this.slot.firstElementChild!.remove(); }
  /** Tujuan terbang papan untuk tiap tindakan. */
  tujuan(a: Aksi): DOMRect { return (a === 'catat' ? this.buku : a === 'parkir' ? this.parkir : this.lembar).getBoundingClientRect(); }
  arahkan(a: Aksi | null): void { this.buku.classList.toggle('tuju', a === 'catat'); this.parkir.classList.toggle('tuju', a === 'parkir'); this.lembar.classList.toggle('tuju', a === 'luruskan'); }
  /** Angka kecil di samping termometer: naik merah, turun biru, beserta panjang jawaban benar beruntun. */
  letupSuhu(n: number, kompak = 0): void { this.jam.querySelector('.letup')?.remove(); const e = buat(`letup ${n > 0 ? 'naik' : 'turun'}`, this.jam, `${n > 0 ? '+' : '-'}${Math.abs(n).toFixed(1)}°`); if (n < 0 && kompak >= 3) buat('kompak', e, `${kompak}x kompak`); setTimeout(() => e.remove(), 1100); }
  setJam(sisa: number, suhu: number, buka: boolean): void {
    const n = Math.max(0, Math.ceil(sisa)), t = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`, d = `${Math.round(suhu)}°`;
    if (t !== this.t) { this.t = t; this.waktu.innerHTML = angkaLed(t); this.jam.classList.toggle('mepet', n <= 15); }
    if (d !== this.d) { this.d = d; this.suhu.innerHTML = angkaLed(d); this.jam.dataset.suhu = suhu < 28.5 ? 'adem' : suhu < 34 ? 'hangat' : 'panas'; }
    (this.batang.firstElementChild as HTMLElement).style.transform = `scaleX(${Math.min(1, Math.max(0, (suhu - 19) / 21)).toFixed(3)})`; this.jam.classList.toggle('buka', buka);
  }
}
