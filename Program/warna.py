"""Warna mobil parkir dan potongan karton papan, diturunkan dari satu hasil render benda.py.

Pakai: python Program/warna.py (perlu numpy dan Pillow)
Author : Zainul - Engineer PT. Elmecon Multikencana
"""
from PIL import Image, ImageFilter
from pathlib import Path
import numpy as np
D = str(Path(__file__).resolve().parent.parent / 'public' / 'benda') + '/'
def hsv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; M = a[..., :3].max(-1); m = a[..., :3].min(-1); d = M - m; h = np.zeros_like(M)
    with np.errstate(all='ignore'):
        h = np.where(M == r, ((g - b) / d) % 6, np.where(M == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    return np.nan_to_num(h), np.where(M > 0, d / np.maximum(M, 1e-6), 0), M
def rgb(h, s, v):
    i = np.floor(h * 6).astype(int) % 6; f = h * 6 - np.floor(h * 6); p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s)
    return np.stack([np.choose(i, [v, q, p, p, t, v]), np.choose(i, [t, v, v, q, p, p]), np.choose(i, [p, p, t, v, v, q])], -1)
im = Image.open(D + 'mobil-merah.webp').convert('RGBA'); a = np.asarray(im).astype(float) / 255; h, s, v = hsv(a); jarak = np.minimum(np.abs(h - 0.0), 1 - h); k = np.clip((0.085 - jarak) / 0.03, 0, 1) * np.clip((s - 0.07) / 0.08, 0, 1) * np.clip((v - 0.12) / 0.1, 0, 1)
for nama, hu, ks, kv in [('kuning', 0.125, 0.92, 1.28), ('biru', 0.585, 0.78, 1.0), ('hijau', 0.375, 0.72, 0.86)]:
    b = rgb(np.full_like(h, hu), np.clip(s * ks, 0, 1), np.clip(v * kv, 0, 1)); o = a.copy(); o[..., :3] = a[..., :3] * (1 - k[..., None]) + b * k[..., None]
    Image.fromarray((o * 255 + .5).astype('uint8')).save(D + f'mobil-{nama}.webp', quality=88, method=6)
p = Image.open(D + 'papan1.webp').convert('RGBA'); p.transpose(Image.FLIP_LEFT_RIGHT).save(D + 'papan2.webp', quality=86, method=6)
# papan3: potongan yang sama dibalik atas-bawah, lalu bayangannya dibuat ulang supaya cahayanya tetap dari atas
q = p.transpose(Image.FLIP_TOP_BOTTOM); n = np.asarray(q).astype(float); padat = (n[..., 3] > 235) & (n[..., :3].max(-1) > 95); topeng = Image.fromarray((padat * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
bayang = Image.new('L', q.size, 0); bayang.paste(topeng, (4, 6)); bayang = bayang.filter(ImageFilter.GaussianBlur(5)).point(lambda x: int(x * 0.42)); hasil = Image.new('RGBA', q.size, (24, 14, 8, 0)); hasil.putalpha(bayang); atas = q.convert('RGB').convert('RGBA'); atas.putalpha(topeng); hasil.alpha_composite(atas); hasil.save(D + 'papan3.webp', quality=86, method=6)
