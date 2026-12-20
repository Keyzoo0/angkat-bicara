// Ruang rias: menampilkan boneka berjajar. Contoh: lihat.html?siapa=suci,bagas&putar=20&mulut=.4
// Author : Zainul - Engineer PT. Elmecon Multikencana
import * as T from 'three';
import { Boneka, muatModel } from '../src/boneka';
const q = new URLSearchParams(location.search), angka = (k: string, d: number) => Number(q.get(k) ?? d);
const siapa = (q.get('siapa') ?? 'suci,bagas,rara,dito,vina,nanda,zainul').split(',');
const r = new T.WebGLRenderer({ antialias: true }); document.body.append(r.domElement);
r.outputColorSpace = T.LinearSRGBColorSpace; r.setClearColor(parseInt(q.get('latar') ?? '55606b', 16));
const adegan = new T.Scene(), k = new T.PerspectiveCamera(16, 1, 1, 60);
const semua = await Promise.all(siapa.map(async (s, i) => {
  const b = new Boneka(await muatModel(`/boneka/${s}.bin`)); b.lapis(angka('bulu', 5)); b.grup.position.x = (i - (siapa.length - 1) / 2) * angka('jarak', 1.6);
  b.grup.rotation.y = angka('putar', 0) * Math.PI / 180; adegan.add(b.grup); return b;
}));
function ukur() { r.setPixelRatio(angka('dpr', devicePixelRatio)); r.setSize(innerWidth, innerHeight); k.aspect = innerWidth / innerHeight; k.updateProjectionMatrix(); }
addEventListener('resize', ukur); ukur();
const lebar = siapa.length * angka('jarak', 1.6) + 0.2, t = Math.tan(8 * Math.PI / 180), jarak = Math.max(lebar / 2 / t / k.aspect, angka('tinggi', 2.5) / 2 / t);
k.position.set(0, 0.45, jarak); k.lookAt(0, angka('tengah', 0.22), 0);
const diam = q.has('diam');
(window as unknown as { __rias: unknown }).__rias = { semua, k, r, adegan };
r.setAnimationLoop((w) => {
  const s = diam ? 0 : w / 1000;
  semua.forEach((b, i) => {
    const u = b.tulang, f = s * 1.3 + i * 1.7, buka = angka('mulut', -1);
    u.kepala.ry = Math.sin(f * 0.7) * 0.25 * +!diam + angka('kepala', 0) * Math.PI / 180; u.kepala.rx = Math.sin(f) * 0.06; u.kepala.rz = Math.sin(f * 0.8) * 0.05;
    u.rahang.rx = buka >= 0 ? buka : Math.max(0, Math.sin(s * 9 + i)) * 0.35 * +(Math.sin(f) > 0);
    const kel = angka('kelopak', -0.62); u.kelopak_ki.rx = u.kelopak_ka.rx = !diam && Math.sin(s * 2 + i * 2) > 0.985 ? 0.75 : kel;
    u.lengan_ki.rz = -0.3 + Math.sin(f) * 0.1; u.lengan_ka.rz = 0.3 + Math.sin(f + 1) * 0.1;
    if (b.nama !== 'zainul' || !q.has('kumis')) { if (u.kumis) u.kumis.s = 0.001; }
    b.ayun.set(Math.sin(f * 2) * 0.03, 0, 0); b.hitung();
  });
  r.render(adegan, k);
});
document.title = 'siap';
