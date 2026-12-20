// Panggung: foto ruang rapat di belakang, boneka flanel di tengah, foto meja di depan. Semuanya satu kanvas.
// Boneka digambar 15 kali per detik (gaya stop-motion) supaya HP tidak panas; papan dan kamera tetap 60 kali per detik.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import * as T from 'three';
import { Aktor } from './laku';
import { Boneka, CAHAYA, cahaya, muatModel } from './boneka';
import type { Model } from './boneka';
import type { Ruang } from './level';

/** Harus sama dengan MATA, SASARAN, TAN, LEBAR, TINGGI di Program/ruang.py. */
const MATA = [0, 3.4, 14.6] as const, SASARAN = [0, -0.18, 0] as const, TAN = 0.1433, LEBAR = 3.0, TINGGI = 1.7;
export type Wajah = 'suci' | 'bagas' | 'rara' | 'dito' | 'vina' | 'nanda' | 'zainul';
/** Tinggi duduk tiap boneka, supaya puncak kepala semuanya di bawah papan. */
const DUDUK: Record<Wajah, number> = { suci: -0.3, bagas: -0.3, rara: -0.27, dito: -0.46, vina: -0.36, nanda: -0.32, zainul: -0.46 };

const VERT = `precision highp float; in vec3 position; in vec2 uv; uniform vec2 setengah; out vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy * setengah, 0., 1.); }`;
const FRAG = `precision mediump float; in highp vec2 vU; uniform sampler2D gambar; uniform vec3 nuansa; out vec4 k; void main() { vec4 c = texture(gambar, vU); k = vec4(c.rgb * nuansa, c.a); }`;
const VERT_KAYU = `in vec3 position, normal; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vN, vP; void main() { vN = normalize(mat3(modelMatrix) * normal); vP = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
const FRAG_KAYU = `precision highp float; in vec3 vN, vP; out vec4 k; ${CAHAYA}
void main() { vec3 N = normalize(vN); float s = .86 + .14 * sin(vP.y * 34. + sin(vP.x * 90.) * 2.); vec3 a = vec3(.62, .43, .24) * s;
k = vec4(nada(a * (warnaUtama * clamp(dot(N, ARAH_UTAMA) * .85 + .15, 0., 1.) + mix(lantai, langit, N.y * .5 + .5))), 1.); }`;

/** Suasana lampu tiap ruang: [utama, isi, tepi, langit, lantai]. */
const LAMPU: Record<Ruang, [number, number, number][]> = {
  rapat: [[2.1, 1.85, 1.52], [0.26, 0.34, 0.45], [1.2, 1.05, 0.85], [0.5, 0.53, 0.6], [0.25, 0.2, 0.17]],
  ballroom: [[2.25, 1.72, 1.2], [0.3, 0.2, 0.34], [1.7, 1.1, 0.55], [0.5, 0.42, 0.42], [0.3, 0.17, 0.12]],
  balai: [[2.2, 2.0, 1.66], [0.28, 0.4, 0.36], [1.5, 1.4, 1.0], [0.5, 0.58, 0.58], [0.24, 0.25, 0.16]],
  direksi: [[2.0, 1.6, 1.14], [0.2, 0.28, 0.55], [0.7, 0.95, 1.7], [0.34, 0.38, 0.56], [0.22, 0.15, 0.12]],
};
export const LANGKAH = 1 / 15;
/** Tangga mutu [kerapatan piksel, lapis bulu]. Turun setingkat tiap kali perangkat kewalahan. */
const MUTU: readonly (readonly [number, number])[] = [[1.5, 5], [1.15, 4], [1, 3], [0.8, 0]];

export class Panggung {
  readonly wadah: HTMLElement; readonly aktor: Aktor[] = [];
  lebar = 1; tinggi = 1;
  private r: T.WebGLRenderer; private adegan = new T.Scene(); private k = new T.PerspectiveCamera(16, 1, 1, 60);
  private latar: T.Mesh<T.PlaneGeometry, T.RawShaderMaterial>; private meja: T.Mesh<T.PlaneGeometry, T.RawShaderMaterial>;
  private tongkat: T.Mesh[] = []; private bahanKayu: T.RawShaderMaterial; private geoKayu = new T.CylinderGeometry(0.034, 0.038, 1, 7, 1);
  private model = new Map<string, Promise<Model>>(); private foto = new Map<string, Promise<T.Texture>>(); private boneka = new Map<string, Boneka>();
  private sisa = 0; private _v = new T.Vector3(); private hv = 1; private lama: number[] = []; mutu = 0;
  // kamera: dorongan dan guncangan dengan pegas
  private cam = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 1, g: 0 };
  ruang: Ruang = 'rapat'; gerah = 0; waktu = 0;
  /** Lapisan DOM yang ikut bergerak bersama kamera. */
  ikut: HTMLElement[] = [];

  constructor(wadah: HTMLElement, kanvas: HTMLCanvasElement) {
    this.wadah = wadah;
    const r = (this.r = new T.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }));
    r.outputColorSpace = T.LinearSRGBColorSpace; r.setClearColor(0x2a211c); r.info.autoReset = true;
    const kosong = new T.DataTexture(new Uint8Array([60, 48, 40, 255]), 1, 1); kosong.needsUpdate = true;
    const lembar = (urut: number): T.Mesh<T.PlaneGeometry, T.RawShaderMaterial> => {
      const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { gambar: { value: kosong }, setengah: { value: new T.Vector2(1, 1) }, nuansa: { value: new T.Color(1, 1, 1) } }, depthTest: false, depthWrite: false, transparent: urut > 0 }));
      m.frustumCulled = false; m.renderOrder = urut; this.adegan.add(m); return m;
    };
    this.latar = lembar(-10); this.meja = lembar(50); this.meja.visible = false;
    this.bahanKayu = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT_KAYU, fragmentShader: FRAG_KAYU, uniforms: { ...cahaya } });
    this.k.position.set(...MATA); this.k.lookAt(...SASARAN);
  }
  ambilModel(n: string): Promise<Model> { let p = this.model.get(n); if (!p) { p = muatModel(`boneka/${n}.bin`); this.model.set(n, p); } return p; }
  ambilFoto(n: string): Promise<T.Texture> {
    let p = this.foto.get(n);
    if (!p) {
      p = new Promise<T.Texture>((ya, tidak) => new T.TextureLoader().load(`ruang/${n}.webp`, (t) => { t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.premultiplyAlpha = false; ya(t); }, undefined, () => tidak(new Error(n))));
      this.foto.set(n, p); p.catch(() => this.foto.delete(n));
    }
    return p;
  }
  /** Menata ruangan dan mendudukkan peserta (urut dari kiri). */
  async tata(ruang: Ruang, siapa: Wajah[]): Promise<void> {
    const [a, b, ...m] = await Promise.all([this.ambilFoto(`${ruang}-latar`), this.ambilFoto(`${ruang}-meja`), ...siapa.map((s) => this.ambilModel(s))]);
    this.ruang = ruang; this.latar.material.uniforms.gambar.value = a; this.meja.material.uniforms.gambar.value = b; this.meja.visible = true;
    for (const x of this.aktor) this.adegan.remove(x.b.grup); for (const t of this.tongkat) this.adegan.remove(t);
    this.aktor.length = 0; this.tongkat.length = 0;
    siapa.forEach((s, i) => {
      let b = this.boneka.get(s); if (!b) { b = new Boneka(m[i]); b.lapis(MUTU[this.mutu][1]); this.boneka.set(s, b); }
      const x = new Aktor(b, s, i, DUDUK[s]); this.aktor.push(x); this.adegan.add(b.grup);
      const t = new T.Mesh(this.geoKayu, this.bahanKayu); t.visible = false; t.frustumCulled = false; this.tongkat.push(t); this.adegan.add(t);
    });
    const L = LAMPU[ruang]; [cahaya.warnaUtama, cahaya.warnaIsi, cahaya.warnaTepi, cahaya.langit, cahaya.lantai].forEach((u, i) => u.value.setRGB(...L[i]));
    this.ukur();
  }
  /** Menyesuaikan kamera dengan ukuran layar. */
  ukur(): void {
    const w = (this.lebar = Math.max(1, this.wadah.clientWidth)), h = (this.tinggi = Math.max(1, this.wadah.clientHeight)), A = w / h, n = Math.max(4, this.aktor.length);
    const jarak = n >= 6 ? 1.55 : n === 5 ? 1.7 : 1.92, perlu = (n - 1) * jarak + 2.05; // lebar dunia yang harus terlihat
    this.hv = Math.max(n >= 6 ? 1 : n === 5 ? 0.97 : 0.94, perlu / (4.308 * A));
    this.r.setPixelRatio(Math.min(MUTU[this.mutu][0], devicePixelRatio || 1)); this.r.setSize(w, h, false);
    this.k.fov = (2 * Math.atan(TAN * this.hv) * 180) / Math.PI; this.k.aspect = A; this.k.updateProjectionMatrix(); this.k.updateMatrixWorld();
    for (const m of [this.latar, this.meja]) (m.material.uniforms.setengah.value as T.Vector2).set(LEBAR / (this.hv * A), TINGGI / this.hv);
    this.aktor.forEach((a, i) => { a.x = (i - (this.aktor.length - 1) / 2) * jarak; a.jarak = jarak; });
    this.gambar();
  }
  setMutu(n: number): void { n = Math.max(0, Math.min(MUTU.length - 1, n)); if (n === this.mutu) return; this.mutu = n; for (const b of this.boneka.values()) b.lapis(MUTU[n][1]); this.ukur(); }
  /** Titik dunia menjadi piksel di dalam wadah panggung. */
  proyeksi(x: number, y: number, z: number): [number, number] { const v = this._v.set(x, y, z).project(this.k); return [((v.x + 1) / 2) * this.lebar, ((1 - v.y) / 2) * this.tinggi]; }
  /** Banyak piksel layar untuk satu satuan dunia di kursi peserta. */
  get skala(): number { return this.tinggi / (4.308 * this.hv); }

  dorong(x: number, y: number, besar: number): void { const c = this.cam; c.tx = x; c.ty = y; c.tz = besar; }
  guncang(n: number): void { this.cam.g = Math.max(this.cam.g, n); }
  maju(dt: number): void {
    this.waktu += dt;
    const c = this.cam, k = 60, d = 13;
    c.vx += ((c.tx - c.x) * k - c.vx * d) * dt; c.x += c.vx * dt; c.vy += ((c.ty - c.y) * k - c.vy * d) * dt; c.y += c.vy * dt; c.vz += ((c.tz - c.z) * k - c.vz * d) * dt; c.z += c.vz * dt; c.g *= Math.exp(-dt * 6);
    const g = c.g * this.skala * 0.07, t = this.waktu * 43, z = Math.max(1, c.z + c.g * 0.02), batas = (z - 1) / 2;
    const px = Math.max(-batas, Math.min(batas, -c.x * (z - 1))) * this.lebar + Math.sin(t) * g, py = Math.max(-batas, Math.min(batas, c.y * (z - 1))) * this.tinggi + Math.cos(t * 1.3) * g;
    const tr = z > 1.001 || g > 0.05 ? `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0) scale(${z.toFixed(4)})` : ''; for (const e of [this.wadah, ...this.ikut]) if (e.style.transform !== tr) e.style.transform = tr;
    this.sisa += dt; if (this.sisa < LANGKAH * 0.97) return;
    const l = Math.min(this.sisa, 0.12); this.sisa = this.sisa > LANGKAH * 2 ? 0 : this.sisa - LANGKAH;
    for (const a of this.aktor) a.maju(l, this.aktor, this.gerah);
    this.gambar();
  }
  gambar(): void {
    const U = 1 + this.gerah * 0.05, n = (m: T.Mesh<T.PlaneGeometry, T.RawShaderMaterial>) => (m.material.uniforms.nuansa.value as T.Color).setRGB(U, 1 - this.gerah * 0.06, 1 - this.gerah * 0.2);
    n(this.latar); n(this.meja);
    this.aktor.forEach((a, i) => {
      const t = this.tongkat[i]; t.visible = a.pegang > 0.02 && a.tongkat; if (!t.visible) return;
      a.b.grup.updateMatrixWorld(); const h = a.b.letak(a.kanan ? 'tongkat_ka' : 'tongkat_ki', this._v), x0 = h.x, y0 = h.y, z0 = h.z, ujung = a.ujung();
      const dx = ujung[0] - x0, dy = ujung[1] - y0, dz = ujung[2] - z0, p = Math.hypot(dx, dy, dz) || 1, b = 0.22;
      t.position.set(x0 + dx * 0.5 - (dx / p) * b * 0.5, y0 + dy * 0.5 - (dy / p) * b * 0.5, z0 + dz * 0.5 - (dz / p) * b * 0.5); t.scale.set(1, p + b, 1); t.quaternion.setFromUnitVectors(_y, _d.set(dx / p, dy / p, dz / p));
    });
    const t0 = performance.now(); this.r.render(this.adegan, this.k); this.lama.push(performance.now() - t0); if (this.lama.length > 60) this.lama.shift();
  }
  /** Rata-rata lama menggambar (milidetik di sisi CPU), untuk menurunkan mutu bila perangkat lambat. */
  get berat(): number { return this.lama.reduce((s, x) => s + x, 0) / (this.lama.length || 1); }
  get info(): { segitiga: number; panggilan: number } { return { segitiga: this.r.info.render.triangles, panggilan: this.r.info.render.calls }; }
  get gl(): WebGL2RenderingContext { return this.r.getContext() as WebGL2RenderingContext; }
  dari(siapa: Wajah): Aktor | undefined { return this.aktor.find((a) => a.siapa === siapa); }
}
const _y = new T.Vector3(0, 1, 0), _d = new T.Vector3();
