// Boneka flanel: memuat berkas biner buatan Program/ekspor.py, menggerakkan tulangnya, dan mewarnainya sebagai kain.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import * as T from 'three';

interface Kepala {
  nama: string; nv: number; ni: number; nf: number; skala: number;
  K: { W: number; H: number; D: number; y0: number; ym: number };
  tulang: [string, number, number, number, number][];
}
export interface Model { kepala: Kepala; dasar: T.BufferGeometry; bulu: T.InstancedBufferGeometry }

const LAPIS = 5, MAKS = 24;

/** Berkas dikemas gzip; browser lama tanpa DecompressionStream tidak didukung (Chrome 80+, Safari 16.4+). */
async function urai(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const b = await r.arrayBuffer(), u = new Uint8Array(b);
  // sebagian server sudah membuka gzip-nya sendiri
  if (u[0] !== 0x1f || u[1] !== 0x8b) return b;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

export async function muatModel(url: string): Promise<Model> {
  const b = await urai(url), n = new Uint32Array(b, 0, 1)[0];
  const kepala = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Kepala, { nv, ni, nf } = kepala;
  let o = 4 + n;
  const ambil = <A>(C: { new (b: ArrayBuffer, o: number, n: number): A; BYTES_PER_ELEMENT: number }, jumlah: number): A => { const a = new C(b, o, jumlah); o += jumlah * C.BYTES_PER_ELEMENT; return a; };
  const atribut = {
    pos: new T.BufferAttribute(ambil(Int16Array, nv * 4), 4, true), nor: new T.BufferAttribute(ambil(Int8Array, nv * 4), 4, true),
    war: new T.BufferAttribute(ambil(Uint8Array, nv * 4), 4, true), teks: new T.BufferAttribute(ambil(Int16Array, nv * 2), 2, false),
    sendi: new T.BufferAttribute(ambil(Uint8Array, nv * 4), 4, false),
  };
  const indeks = new T.BufferAttribute(ambil(Uint16Array, ni), 1), dasar = new T.BufferGeometry(), bulu = new T.InstancedBufferGeometry();
  for (const g of [dasar, bulu]) {
    for (const [k, a] of Object.entries(atribut)) g.setAttribute(k, a);
    g.setIndex(indeks);
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 3);
  }
  bulu.setAttribute('lapis', new T.InstancedBufferAttribute(Float32Array.from({ length: LAPIS }, (_, i) => (i + 1) / LAPIS), 1));
  bulu.instanceCount = LAPIS;
  bulu.setDrawRange(0, nf);
  return { kepala, dasar, bulu };
}

/** Ubin serat flanel: RG arah permukaan, B terang-gelap, A panjang bulu. */
export function ubinFlanel(): T.DataTexture {
  const S = 256, h = new Float32Array(S * S), d = new Uint8Array(S * S * 4);
  let a = 20261220;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < 5200; i++) { // serat pendek yang melengkung ke segala arah
    let x = r() * S, y = r() * S, s = r() * 6.283;
    const l = 8 + r() * 22, b = (r() - 0.35) * 0.9, k = (r() - 0.5) * 0.22;
    for (let j = 0; j < l; j++) { h[((y | 0) & 255) * S + ((x | 0) & 255)] += b * Math.sin((j / l) * Math.PI); x += Math.cos(s); y += Math.sin(s); s += k; }
  }
  const helai = new Float32Array(S * S); // tiap helai bulu: bintik kecil yang makin ke ujung makin runcing
  for (let i = 0; i < 5600; i++) {
    const x = r() * S, y = r() * S, j = 1.3 + r() * 1.3, t = 0.35 + r() * 0.65;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const px = Math.floor(x) + dx, py = Math.floor(y) + dy, q = Math.hypot(px + 0.5 - x, py + 0.5 - y) / j, k = (py & 255) * S + (px & 255);
      if (q < 1) helai[k] = Math.max(helai[k], t * Math.sqrt(1 - q));
    }
  }
  const g = new Float32Array(h); // sedikit dihaluskan
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const q = (dx: number, dy: number) => h[((y + dy) & 255) * S + ((x + dx) & 255)];
    g[y * S + x] = q(0, 0) * 0.4 + (q(1, 0) + q(-1, 0) + q(0, 1) + q(0, -1)) * 0.15;
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, v = g[y * S + x], gx = g[y * S + ((x + 1) & 255)] - v, gy = g[((y + 1) & 255) * S + x] - v, c = (q: number) => Math.max(0, Math.min(255, q));
    d[i] = c(128 + gx * 70); d[i + 1] = c(128 + gy * 70); d[i + 2] = c(128 + v * 52); d[i + 3] = c(helai[y * S + x] * 255);
  }
  const t = new T.DataTexture(d, S, S, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** Cahaya panggung dipakai bersama oleh semua boneka dan benda. */
export const CAHAYA = /* glsl */ `
const vec3 ARAH_UTAMA = vec3(-.515, .606, .606), ARAH_ISI = vec3(.80, .12, .588), ARAH_TEPI = vec3(.38, .62, -.686);
uniform vec3 warnaUtama, warnaIsi, warnaTepi, langit, lantai;
vec3 nada(vec3 c) { // kurva film supaya warna terang tidak terpotong
  c = max(c, 0.); c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  return mix(12.92 * c, 1.055 * pow(clamp(c, 0., 1.), vec3(1. / 2.4)) - .055, step(.0031308, c));
}`;
export const cahaya = {
  warnaUtama: { value: new T.Color(2.15, 1.86, 1.5) }, warnaIsi: { value: new T.Color(0.26, 0.33, 0.44) }, warnaTepi: { value: new T.Color(1.25, 1.02, 0.78) },
  langit: { value: new T.Color(0.46, 0.5, 0.58) }, lantai: { value: new T.Color(0.26, 0.19, 0.15) },
};

const VERT = /* glsl */ `
precision highp float;
in vec4 pos, nor, war, sendi; in vec2 teks;
#ifdef BULU
in float lapis;
#endif
uniform mat4 modelMatrix, viewMatrix, projectionMatrix, tulang[${MAKS}];
uniform vec3 cameraPosition, ayun; uniform float skala;
out vec3 vN, vA, vV; out vec2 vT; out vec4 vX;
void main() {
  mat4 M = tulang[int(sendi.x + .5)] * (1. - sendi.z / 255.) + tulang[int(sendi.y + .5)] * (sendi.z / 255.);
  float bahan = floor(nor.w * 127. + .5), l = pos.w * pos.w;
  vec4 p = modelMatrix * (M * vec4(pos.xyz * skala, 1.));
  vec3 n = normalize(mat3(modelMatrix) * (mat3(M) * nor.xyz));
  p.xyz += ayun * l - vec3(0., dot(ayun, ayun) * l * .6, 0.);
  vV = normalize(cameraPosition - p.xyz);
  vX = vec4(bahan, war.a, sendi.w / 255., 0.);
#ifdef BULU
  float serong = 1. - smoothstep(.42, .80, dot(n, vV)), t = bahan < .5 ? .040 : .020;
  p.xyz += (n * lapis + vec3(0., -.35, 0.) * lapis * lapis) * t * serong - n * (1. - serong) * .004;
  vX.w = lapis;
#endif
  vN = n; vA = war.rgb * war.rgb; vT = teks / 2048.;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
const FRAG = /* glsl */ `
precision highp float; precision highp int;
in vec3 vN, vA, vV; in vec2 vT; in vec4 vX; out vec4 keluar;
uniform sampler2D flanel; uniform float redup;
${CAHAYA}
float kawung(vec2 u) { // motif batik kawung: empat kelopak bertemu di titik silang
  vec2 a = fract(u) - .5, s = abs(a); float d = length(vec2(s.x - s.y, (s.x + s.y - .5) * 1.0) * vec2(1.9, 1.));
  float kel = 1. - smoothstep(.43, .47, d), isi = 1. - smoothstep(.06, .085, length(vec2(s.x - s.y, s.x + s.y - .5) * vec2(2.4, .62))), titik = 1. - smoothstep(.05, .075, length(a));
  return clamp(kel - isi * .75 + titik, 0., 1.);
}
void main() {
  float b = vX.x, ao = vX.y, sh = vX.z; vec3 a = vA, V = normalize(vV), N = normalize(vN); vec4 f = texture(flanel, vT * (b > 1.5 && b < 2.5 ? 1. : 1.15));
  bool kain = b < 2.5 || b > 5.5;
#ifdef BULU
  if (f.a < .10 + vX.w * .62) discard;
  N = normalize(N + (f.rgb - .5) * .5);
#else
  if (!gl_FrontFacing) N = -N;
  if (kain) N = normalize(N + vec3(f.r - .5, f.g - .5, 0.) * (b > 1.5 && b < 2.5 ? .55 : .85));
#endif
  if (b > 5.5) a = mix(a * .62, vec3(.68, .48, .23), kawung(vT * 2.7));
  if (b > 1.5 && b < 2.5) { float p = sin((vT.x * 2. + vT.y * 11.) * 6.2832); a *= .80 + .30 * smoothstep(-.9, .7, p); N = normalize(N + vec3(0., p * .16, 0.)); } // pilinan benang
  else if (kain) a *= .84 + f.b * .32;
  float nv = clamp(dot(N, V), 0., 1.), tepi = 1. - nv, k = dot(N, ARAH_UTAMA), bungkus = kain ? .28 : .08;
  float d = clamp((k + bungkus) / (1. + bungkus), 0., 1.) * mix(sh, 1., .12);
  vec3 c = a * (warnaUtama * d + warnaIsi * clamp(dot(N, ARAH_ISI) * .7 + .3, 0., 1.) * ao + mix(lantai, langit, N.y * .5 + .5) * ao * ao * 1.05);
  c += a * a * warnaUtama * d * (1. - ao) * .35; // pantulan warna di lipatan
  float belakang = clamp(dot(N, ARAH_TEPI) + .18, 0., 1.);
  if (kain) c += (a * .75 + .05) * warnaTepi * belakang * tepi * tepi * 1.5 + (a * .5 + .03) * pow(tepi, 3.) * langit * .7;
  else if (b < 3.5 || b > 4.5) { // mata dan plastik mengilap
    vec3 H = normalize(ARAH_UTAMA + V); float s = pow(clamp(dot(N, H), 0., 1.), b < 3.5 ? 190. : 46.);
    c += warnaUtama * s * (b < 3.5 ? 1.5 : .35) * sh + langit * pow(tepi, 4.) * .55;
  } else c *= .95;
#ifdef BULU
  c *= .92 + vX.w * .38;
  keluar = vec4(nada(c * redup), 1. - vX.w * .35);
#else
  keluar = vec4(nada(c * redup), 1.);
#endif
}`;

interface Tulang { i: number; induk: number; p: T.Vector3; rx: number; ry: number; rz: number; x: number; y: number; z: number; s: number; sy: number; gantung: boolean }
let ubin: T.DataTexture | undefined;
const _m = new T.Matrix4(), _e = new T.Euler(), _v = new T.Vector3(), _w = new T.Vector3();

export class Boneka {
  readonly grup = new T.Group();
  readonly tulang: Record<string, Tulang> = {};
  readonly ayun = new T.Vector3();
  readonly K: Kepala['K'];
  readonly nama: string;
  private daftar: Tulang[] = [];
  private mat = Array.from({ length: MAKS }, () => new T.Matrix4());
  readonly redup = { value: 1 };
  private bulu: T.Mesh<T.InstancedBufferGeometry>;

  constructor(m: Model) {
    ubin ??= ubinFlanel();
    this.K = m.kepala.K; this.nama = m.kepala.nama;
    m.kepala.tulang.forEach(([n, induk, x, y, z], i) => { const t: Tulang = { i, induk, p: new T.Vector3(x, y, z), rx: 0, ry: 0, rz: 0, x: 0, y: 0, z: 0, s: 1, sy: 1, gantung: n.startsWith('tongkat_') }; this.tulang[n] = t; this.daftar.push(t); });
    const uniforms = { ...cahaya, tulang: { value: this.mat }, ayun: { value: this.ayun }, skala: { value: m.kepala.skala }, flanel: { value: ubin }, redup: this.redup };
    const dasar = new T.Mesh(m.dasar, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms, side: T.DoubleSide }));
    this.grup.add(dasar);
    this.bulu = new T.Mesh(m.bulu, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms, defines: { BULU: 1 }, transparent: true, depthWrite: false }));
    this.bulu.renderOrder = 2; this.grup.add(this.bulu);
    this.grup.traverse((o) => { o.frustumCulled = false; });
    this.hitung();
  }
  /** Banyak lapis bulu yang digambar (0 sampai LAPIS); makin sedikit makin ringan. */
  lapis(n: number): void { this.bulu.visible = n > 0; this.bulu.geometry.instanceCount = Math.min(LAPIS, n); }
  /** Matriks tulang: putar di sendi, geser, lalu ikut induknya. */
  hitung(): void {
    for (const t of this.daftar) {
      const m = this.mat[t.i];
      if (t.gantung) { // tongkat dalang: letaknya ikut tangan, arahnya selalu ke bawah
        _v.copy(t.p).applyMatrix4(this.mat[t.induk]); m.makeRotationZ(t.rz); m.scale(_w.set(t.s, t.s, t.s)); _w.copy(t.p).negate().applyMatrix4(m); m.setPosition(_w.add(_v)); continue;
      }
      _e.set(t.rx, t.ry, t.rz, 'YXZ');
      m.makeRotationFromEuler(_e);
      if (t.s !== 1 || t.sy !== 1) m.scale(_v.set(t.s, t.s * t.sy, t.s));
      _v.copy(t.p).negate().applyMatrix4(m);
      m.setPosition(_v.x + t.p.x + t.x, _v.y + t.p.y + t.y, _v.z + t.p.z + t.z);
      if (t.induk >= 0) m.premultiply(_m.copy(this.mat[t.induk]));
    }
  }
  /** Letak sendi sebuah tulang di dunia. */
  letak(nama: string, keluar = new T.Vector3()): T.Vector3 {
    const t = this.tulang[nama];
    return keluar.copy(t.p).applyMatrix4(this.mat[t.i]).applyMatrix4(this.grup.matrixWorld);
  }
}
