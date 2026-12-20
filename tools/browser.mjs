// Membuka browser tanpa jendela (profil sementara sendiri, tidak menyentuh profil pengguna).
// Author : Zainul - Engineer PT. Elmecon Multikencana
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const CALON = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter((p) => fs.existsSync(p));
export async function buka(args = []) {
  let err;
  for (const executablePath of CALON) { try { return await puppeteer.launch({ executablePath, headless: true, args }); } catch (e) { err = e; } }
  throw err;
}
/** Menutup browser tanpa menunggu lama; sisanya dibereskan puppeteer saat proses selesai. */
export const tutup = (b) => Promise.race([b.close().catch(() => {}), new Promise((y) => setTimeout(y, 3000))]);
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
/** Alamat yang diuji: server dev, alamat web, atau folder hasil build (ALAMAT=dist) yang dilayani sendiri selama pengujian. */
export async function alamat() {
  const a = process.env.ALAMAT ?? 'http://localhost:8092/'; if (/^https?:/.test(a)) return a.split('#')[0] + '#uji';
  const akar = path.resolve(a), s = http.createServer((q, r) => { const f = path.join(akar, decodeURIComponent(new URL(q.url, 'http://x').pathname)), g = f.endsWith(path.sep) ? path.join(f, 'index.html') : f; if (!g.startsWith(akar) || !fs.existsSync(g)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': JENIS[path.extname(g)] ?? 'application/octet-stream' }); fs.createReadStream(g).pipe(r); });
  await new Promise((y) => s.listen(0, '127.0.0.1', y)); s.unref(); return `http://127.0.0.1:${s.address().port}/#uji`;
}
