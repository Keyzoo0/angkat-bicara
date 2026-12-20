"""Memotret benda-benda kecil (karton, buku, lembar kasus, bel, dan lain-lain) menjadi gambar berlatar bening.
Pakai: python benda.py folder_keluaran nama...   (tanpa nama = semua)
Author : Zainul - Engineer PT. Elmecon Multikencana"""
import math
import os
import sys
import time

import bpy
import numpy as np
import ruang as R
from jaring import rgb
from mathutils import Vector
from ruang import bahan, b3, kotak, lembar, pipa, properti, taut, tulis

HURUF = os.environ.get("HURUF_TEBAL", "")


def mulai(sampel):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    R._PROPERTI.clear()
    s = bpy.context.scene
    s.render.engine, s.cycles.samples, s.cycles.use_denoising = "CYCLES", sampel, True
    s.render.film_transparent = True
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    R.langit("#cfd8e4", .55)


def potret(keluar, lebar, w, h, pusat=(0, 0), naik=0., hangat=(1, .93, .82), kuat=1.):
    """Kamera ortografis. Naik = sudut kamera dari atas bidang (0 = lurus menghadap benda)."""
    s = bpy.context.scene
    c = bpy.data.cameras.new("k")
    c.type, c.ortho_scale, c.clip_end = "ORTHO", max(w, h), 100
    o = taut(bpy.data.objects.new("k", c))
    a = math.radians(naik)
    p = np.array([pusat[0], pusat[1], 0.])
    o.location = b3(p + np.array([0, math.sin(a), math.cos(a)]) * 30)
    o.rotation_euler = (Vector(b3(p)) - o.location).to_track_quat("-Z", "Y").to_euler()
    s.camera = o
    R.lampu((-5, 6, 8), (pusat[0], pusat[1], 0), 900 * kuat, 3.0, hangat)
    R.lampu((7, 2, 7), (pusat[0], pusat[1], 0), 190 * kuat, 5, (.8, .9, 1))
    s.render.resolution_x, s.render.resolution_y = lebar, round(lebar * h / w)
    s.render.image_settings.file_format, s.render.image_settings.color_mode, s.render.image_settings.quality = "WEBP", "RGBA", 88
    s.render.filepath = keluar
    bpy.ops.render.render(write_still=True)


def bidang_bayang(z=0., putar_datar=False):
    """Bidang penangkap bayangan supaya benda terlihat menempel di meja."""
    bpy.ops.mesh.primitive_plane_add(size=60, location=b3((0, 0 if not putar_datar else z, z if not putar_datar else 0)))
    o = bpy.context.object
    if not putar_datar:
        o.rotation_euler = (math.pi / 2, 0, 0)
    o.is_shadow_catcher = True


def garis_sobek(w, h, r, kasar=.02, potong=.06, rapat=.05):
    """Tepi karton yang digunting tangan: sudut terpotong, garis sedikit bergelombang."""
    S = [(-w / 2 + potong * r.random(), -h / 2), (w / 2 - potong * r.random(), -h / 2 + r.uniform(-.02, .02)), (w / 2 + r.uniform(-.02, .02), h / 2 - potong * r.random()), (-w / 2 + r.uniform(-.02, .03), h / 2)]
    P = []
    for i in range(4):
        a, b = np.array(S[i]), np.array(S[(i + 1) % 4])
        n = max(3, int(np.linalg.norm(b - a) / rapat))
        t = np.arange(n) / n
        d = (b - a) / np.linalg.norm(b - a)
        g = np.cumsum(r.normal(0, 1, n))
        g = (g - np.linspace(g[0], g[-1], n)) * kasar * .35 + r.normal(0, kasar * .18, n)
        P.append(a + (b - a) * t[:, None] + np.array([-d[1], d[0]]) * g[:, None])
    return np.concatenate(P)


def potongan(P, tebal, m, z=0., tumpul=.004, tepi=None):
    """Lembaran padat dari garis tepi dua dimensi."""
    c = bpy.data.curves.new("potongan", "CURVE")
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = "2D", "BOTH", tebal / 2, tumpul, 2
    s = c.splines.new("POLY")
    s.points.add(len(P) - 1)
    for q, p in zip(s.points, P):
        q.co = (p[0], p[1], 0, 1)
    s.use_cyclic_u = True
    o = taut(bpy.data.objects.new("potongan", c))
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.location = b3((0, 0, z))
    o.data.materials.append(m)
    return o


def karton(nama, warna="#c79a62", gelap="#a87c48"):
    """Karton cokelat bergelombang: serat acak dan garis-garis tipis."""
    m = bahan(nama, warna, .95, tonjol=.16, skala=60, belang=.55, warna2=gelap, serat=(1, 1, .18), kilau=.12)
    return m


def selotip(x, y, w, h, putar, z=.06):
    kotak((x, y, z), (w, h, .006), bahan("selotip", "#e9dfb8", .35, alpha=.72, kilau=.6), putar=R.rot("z", putar), tumpul=0)


# ---------------------------------------------------------------- daftar benda
def papan(benih, w=3.2, h=1.26):
    r = np.random.default_rng(benih)
    m = karton("karton", ["#cda26b", "#c39460", "#d2aa76"][benih % 3], ["#b0834f", "#a67846", "#b98f5b"][benih % 3])
    potongan(garis_sobek(w, h, r, .022, .12), .06, m)
    for i in range(3):  # bekas lipatan samar
        y = r.uniform(-h * .4, h * .4)
        kotak((r.uniform(-.2, .2), y, .034), (w * .9, .006, .004), bahan("lipat", "#8f6a3c", .95, alpha=.35), tumpul=0)
    selotip(-w * .5 + .13 + r.random() * .1, h * .5 - .12, .42, .17, 38 + r.uniform(-9, 9))
    if benih % 2:
        selotip(w * .5 - .16, -h * .5 + .13, .40, .16, 40 + r.uniform(-9, 9))
    return w + .26, h + .26


def papan_data(w=3.2, h=1.26):
    r = np.random.default_rng(31)
    potongan(garis_sobek(w, h, r, .012, .03), .05, karton("karton", "#c39460", "#a67846"))
    potongan(garis_sobek(w - .22, h - .20, r, .006, .02), .012, bahan("kertas", "#f7f3e6", .9, tonjol=.05, skala=18), .05)
    for x, y, p in ((-w / 2 + .12, h / 2 - .1, 42), (w / 2 - .12, h / 2 - .1, -42), (-w / 2 + .12, -h / 2 + .1, -42), (w / 2 - .12, -h / 2 + .1, 42)):
        selotip(x, y, .36, .14, p, .075)
    return w + .26, h + .26


def papan_serang(w=3.3, h=1.36):
    """Karton bertepi gerigi dengan bingkai cat merah."""
    r = np.random.default_rng(5)

    def gerigi(w, h, d, n, m):
        P = []
        for i, (a, b, k) in enumerate((((-w / 2, -h / 2), (w / 2, -h / 2), n), ((w / 2, -h / 2), (w / 2, h / 2), m), ((w / 2, h / 2), (-w / 2, h / 2), n), ((-w / 2, h / 2), (-w / 2, -h / 2), m))):
            a, b = np.array(a), np.array(b)
            u = (b - a) / np.linalg.norm(b - a)
            for j in range(k):
                P.append(a + (b - a) * (j + .02) / k)
                P.append(a + (b - a) * (j + .5 + r.uniform(-.12, .12)) / k + np.array([u[1], -u[0]]) * d * r.uniform(.7, 1.25))
        return np.array(P)
    potongan(gerigi(w - .34, h - .34, .17, 13, 5), .06, karton("karton", "#c33a2c", "#9c2a20"))
    potongan(garis_sobek(w - .46, h - .46, r, .016, .05), .02, karton("karton2", "#d2aa76", "#b98f5b"), .045)
    return w + .24, h + .24


def buku(w=3.5, h=2.5):
    """Buku catatan spiral Suci."""
    bidang_bayang(-.02)
    r = np.random.default_rng(3)
    kotak((.03, 0, .03), (w, h, .05), bahan("sampul", "#27496d", .55, tonjol=.12, skala=50), tumpul=.02)
    for i in range(5):
        kotak((.06 + i * .006, -.01 - i * .004, .07 + i * .012), (w - .16, h - .14, .010), bahan("kertas", "#f6f1df", .92, tonjol=.02, skala=14), tumpul=.004)
    g = bahan("garis", "#9fb9cf", .9)
    for i in range(7):
        kotak((.06, h / 2 - .46 - i * .30, .126), (w - .2, .010, .002), g, tumpul=0)
    kotak((-w / 2 + .50, 0, .1265), (.012, h - .16, .002), bahan("marjin", "#d9837c", .9), tumpul=0)
    besi = bahan("kawat", "#c9ccd1", .25, logam=1.)
    th = np.linspace(0, 2 * np.pi, 22)
    for i in range(15):
        y = h / 2 - .20 - i * (h - .40) / 14
        pipa([(-w / 2 + .06 + .12 * np.cos(a), y + .02 * np.sin(a / 2), .10 + .13 * np.sin(a)) for a in th], .016, besi)
        kotak((-w / 2 + .20, y, .127), (.07, .05, .002), bahan("lubang", "#2a3642", .9), tumpul=0)
    return w + .45, h + .4


def kertas_kasus(w=6.4, h=2.5):
    """Lembar kasus fotokopian: kertas agak melengkung, bekas lipatan, noda kopi, penjepit."""
    bidang_bayang(-.02)
    u, v = np.meshgrid(np.linspace(-.5, .5, 90), np.linspace(.5, -.5, 40))
    X, Y = u * w, v * h
    Z = .05 + .05 * np.clip(np.abs(u) * 2 - .82, 0, 1) ** 1.5 * 2.6 + .02 * np.exp(-(X / .05) ** 2) + .012 * np.sin(X * 1.3 + Y * .7)
    m = bahan("kertas", "#f4f1e8", .92, tonjol=.035, skala=9, belang=.16, warna2="#d9d5c8")
    o = lembar(np.stack([X + .012 * np.sin(Y * 9), Y + .010 * np.sin(X * 7), Z], -1), m, .008)
    o.modifiers["s"].offset = -1
    # noda kopi: cincin yang tidak rata
    t = m.node_tree
    p = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")
    a = np.linspace(0, 2 * np.pi, 60)
    c = bahan("kopi", "#a8794a", .9, alpha=.30)
    for rr, k in ((.36, .020), (.345, .008)):
        pipa([(w * .5 - .46 + rr * np.cos(q), -h * .5 + .34 + rr * np.sin(q), .16 + .0 * q) for q in a[4:57]], k, c)
    del p
    besi = bahan("penjepit", "#b9bec6", .25, logam=1.)
    x, y = -w * .5 + .42, h * .5 - .02
    P = [(x - .07, y - .42, .13), (x - .07, y + .02, .14), (x + .07, y + .06, .14), (x + .09, y - .46, .13), (x - .03, y - .50, .13), (x - .03, y - .05, .14), (x + .04, y - .02, .14), (x + .045, y - .36, .13)]
    pipa(P, .016, besi)
    return w + .35, h + .35


def lahan_parkir(w=2.9, h=2.5):
    """Maket lahan parkir dari karton: tempat menyimpan obrolan yang melebar."""
    bidang_bayang(-.02)
    r = np.random.default_rng(9)
    potongan(garis_sobek(w, h, r, .014, .05), .07, karton("karton", "#c39460", "#a67846"), .035)
    potongan(garis_sobek(w - .14, h - .14, r, .010, .03), .02, bahan("aspal", "#5b5f66", .95, tonjol=.25, skala=90, belang=.4, warna2="#4a4e55"), .085)
    putih = bahan("cat", "#f3f0e4", .85, tonjol=.2, skala=60)
    for i in range(4):  # garis slot dicat tangan
        x = -w / 2 + .34 + i * (w - .68) / 3
        for t in (-1, 1):
            kotak((x + r.uniform(-.01, .01), t * h * .285, .098), (.045, h * .36, .004), putih, putar=R.rot("z", r.uniform(-1.2, 1.2)), tumpul=0)
    for i in range(5):
        kotak((-w / 2 + .5 + i * (w - 1) / 4, 0, .098), (.26, .04, .004), putih, tumpul=0)
    for x, y in ((-w / 2 + .13, h / 2 - .13), (w / 2 - .13, -h / 2 + .13)):
        R.bola((x, y, .18), .11, bahan("semak", "#5f8a4a", .95, tonjol=.8, skala=30))
    return w + .35, h + .35


def mobil(w):
    """Mobil-mobilan kayu dilihat dari atas agak miring."""
    warna = dict(merah="#cf3a2b", kuning="#eab02e", biru="#2f6fb0", hijau="#4d9a5b")[w]
    properti("mobil", (0, 0, 0), 1., (0, 0, 0), {"mobil_merah": bahan("cat_mobil", warna, .3, kilau=.6)})
    bidang_bayang(0, True)
    return 1.75, 1.25


def bel():
    properti("bel", (0, 0, 0), 1.)
    bidang_bayang(0, True)
    return 1.5, 1.35


def gelas():
    properti("gelas", (0, 0, 0), 1., (0, 25, 0))
    bidang_bayang(0, True)
    return 1.25, 1.5


def dus():
    properti("dus", (0, 0, 0), 1., (0, -24, 0))
    bidang_bayang(0, True)
    return 2.0, 1.35


def mik():
    properti("mik", (0, 0, 0), 1., (0, -18, 0))
    bidang_bayang(0, True)
    return 1.7, 2.35


def stempel():
    properti("stempel", (0, 0, 0), 1., (0, -14, 0))
    return 1.1, 1.35


def led(w=3.5, h=1.55):
    """Jam digital dinding: rangka hitam dengan mika gelap."""
    kotak((0, 0, 0), (w, h, .24), bahan("rangka", "#1b1c20", .42, tonjol=.06, skala=60, kilau=.5), tumpul=.07)
    kotak((0, 0, .10), (w - .24, h - .24, .06), bahan("mika", "#2a0d0d", .10, kilau=.7), tumpul=.02)
    for x, y in ((-1, 1), (1, 1), (-1, -1), (1, -1)):
        R.bola((x * (w / 2 - .075), y * (h / 2 - .075), .12), .03, bahan("baut", "#8f949b", .3, logam=1.))
    return w + .24, h + .24


def klip(w=5.6, h=3.5):
    """Papan klip kayu untuk menu dan berita acara."""
    bidang_bayang(-.05)
    kotak((0, -.05, .04), (w, h, .10), bahan("papan", "#8f5b32", .5, tonjol=.08, skala=3.2, serat=(.5, 8, 8), belang=.7, warna2="#6d411f"), tumpul=.05)
    for i in range(3):
        kotak((.02 - i * .012, -.17 + i * .008, .10 + i * .008), (w - .32, h - .46, .006), bahan("kertas", "#f5f1e6", .92, tonjol=.03, skala=8), putar=R.rot("z", [-.5, .35, 0][i]), tumpul=0)
    besi = bahan("besi", "#b4bac2", .28, logam=1.)
    kotak((0, h / 2 - .20, .17), (1.5, .24, .07), besi, tumpul=.03)
    kotak((0, h / 2 - .06, .20), (.95, .20, .12), besi, tumpul=.05)
    pipa([(-.40, h / 2 - .12, .24), (-.30, h / 2 + .12, .30), (.30, h / 2 + .12, .30), (.40, h / 2 - .12, .24)], .035, besi)
    return w + .4, h + .55


def judul():
    """Judul satu baris dari flanel isi kapas: tiap huruf beda ukuran, miring, dan tidak sejajar."""
    from potret import bahan as bahan_flanel
    from potret import bulu, bz
    r = np.random.default_rng(14)
    warna = ["#d9602b", "#dfae35", "#c22a68", "#5f8fbd", "#6f9a42", "#f0e4c8", "#dd8290", "#2e8a80"]
    f = bpy.data.fonts.load(HURUF)
    x, daftar = 0., []
    for i, h in enumerate("ANGKAT BICARA"):
        if h == " ":
            x += .34
            continue
        c = bpy.data.curves.new("h", "FONT")
        c.body, c.font, c.size, c.extrude, c.resolution_u = h, f, 1.42 * r.uniform(.94, 1.07), .10, 12
        t = taut(bpy.data.objects.new(h, c))
        bpy.context.view_layer.update()
        o = taut(bpy.data.objects.new(h, bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()))))
        bpy.data.objects.remove(t)
        kisi = o.modifiers.new("k", "REMESH")  # kisi rapat lalu dihaluskan: hurufnya jadi gembung seperti bantal
        kisi.mode, kisi.voxel_size = "VOXEL", .019
        gembung = o.modifiers.new("g", "DISPLACE")
        gembung.strength, gembung.mid_level = .038, 0
        halus = o.modifiers.new("h", "SMOOTH")
        halus.factor, halus.iterations = .5, 9
        bpy.context.view_layer.update()
        m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        k = np.empty(len(m.vertices) * 3)
        m.vertices.foreach_get("co", k)
        k = k.reshape(-1, 3)
        m.calc_loop_triangles()
        F = np.array([t.vertices[:] for t in m.loop_triangles])
        bpy.data.objects.remove(o)
        lebar = np.ptp(k[:, 0])
        daftar.append((k, F, x + lebar / 2, warna[(i * 3) % 8]))
        x += lebar + .05
    for k, F, cx, w in daftar:
        k[:, 0] -= (k[:, 0].min() + k[:, 0].max()) / 2
        k[:, 1] -= (k[:, 1].min() + k[:, 1].max()) / 2
        a, dy = math.radians(r.uniform(-8, 8)), r.uniform(-.07, .07)
        p = np.stack([k[:, 0] * math.cos(a) - k[:, 1] * math.sin(a) + cx - x / 2, k[:, 0] * math.sin(a) + k[:, 1] * math.cos(a) + dy, k[:, 2] + .16], 1)
        N, nn = np.zeros_like(p), np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]])
        for i in range(3):
            np.add.at(N, F[:, i], nn)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        g = dict(v=p, n=N, f=F, b=np.zeros(len(p), int), w=np.tile(rgb(w), (len(p), 1)))
        me = bpy.data.meshes.new("huruf")
        me.from_pydata(bz(p).tolist(), [], F.tolist())
        me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
        me.color_attributes.new("warna", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate([g["w"], np.ones((len(p), 1))], 1).ravel().astype(np.float32))
        me.materials.append(bpy.data.materials.get("flanel") or bahan_flanel("flanel", 0))
        taut(bpy.data.objects.new("huruf", me))
        A, W = bulu(g, r, 11000, .020, (0,))
        h = bpy.data.hair_curves.new("serat")
        h.add_curves([3] * len(A))
        h.position_data.foreach_set("vector", bz(A).reshape(-1).astype(np.float32))
        h.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", np.tile([.0026, .0020, .0008], len(A)).astype(np.float32))
        W = np.repeat(np.concatenate([np.clip(W * 1.12 + .01, 0, 1), np.ones((len(W), 1))], 1), 3, 0)
        h.attributes.new("warna", "FLOAT_COLOR", "POINT").data.foreach_set("color", W.ravel().astype(np.float32))
        h.materials.append(bpy.data.materials.get("flanel"))
        taut(bpy.data.objects.new("serat", h))
    potongan(garis_sobek(x + .75, 1.62, r, .03, .14), .08, karton("karton", "#c79a62", "#a87c48"))
    for i, (u, v, p) in enumerate(((-.5, .5, 41), (.5, .5, -38))):
        selotip(u * (x + .6), v * 1.46, .52, .21, p, .07)
    return x + 1.05, 1.98


def tenda(w=2.3, h=.92):
    """Kertas nama yang dilipat berdiri di meja."""
    kertas = bahan("kertas", "#fbf7ea", .9, tonjol=.04, skala=12)
    kotak((0, 0, 0), (w, h, .02), kertas, tumpul=.006)
    kotak((0, h / 2 - .045, .012), (w, .09, .004), bahan("strip", "#b8322a", .8), tumpul=0)
    kotak((0, -h / 2 + .02, .02), (w, .04, .03), bahan("lipat", "#cfc7b2", .9), tumpul=.004)
    return w + .12, h + .12


def bintang():
    """Stiker bintang dari flanel kuning dengan jahitan tepi."""
    r = np.random.default_rng(8)
    P = []
    for i in range(10):
        a, q = math.pi / 2 + i * math.pi / 5 + r.uniform(-.05, .05), (.62 if i % 2 == 0 else .30) * r.uniform(.95, 1.06)
        P.append((math.cos(a) * q, math.sin(a) * q))
    P = np.array(P)
    H = []  # sudut ditumpulkan
    for i in range(10):
        a, b, c = P[i - 1], P[i], P[(i + 1) % 10]
        for t in np.linspace(0, 1, 7):
            u, v = b + (a - b) * .22, b + (c - b) * .22
            H.append((1 - t) ** 2 * u + 2 * t * (1 - t) * b + t * t * v)
    potongan(np.array(H), .10, bahan("flanel", "#f0b421", .95, tonjol=.5, skala=34, belang=.25, warna2="#d8920f"), tumpul=.035)
    benang = bahan("benang", "#fff3cf", .9)
    Q = np.array([p * .78 for p in H])
    for i in range(0, len(Q), 4):
        a, b = Q[i], Q[(i + 2) % len(Q)]
        pipa([(a[0], a[1], .085), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .10), (b[0], b[1], .085)], .013, benang)
    return 1.5, 1.5


def toa():
    """Corong pengeras suara untuk tombol bunyi."""
    properti("toa", (-.34, -.20, 0), 1., (0, -38, 62))
    return 2.35, 2.1


# bayangan lembut dipanggang ke gambar, supaya browser tidak perlu menghitung drop-shadow: (geser bawah, buram, pekat) dalam bagian lebar
BAYANG = {**{k: (.016, .012, .42) for k in ("papan1", "papan2", "papan3", "papan-data", "papan-serang")}, "judul": (.010, .008, .45), "tenda": (.02, .016, .35), "bintang": (.03, .03, .4), "toa": (.03, .03, .4), "led": (.018, .016, .5), "stempel": (.03, .03, .35)}


def beri_bayang(berkas, geser, buram, pekat):
    from PIL import Image, ImageChops, ImageFilter
    g = Image.open(berkas).convert("RGBA")
    w = g.width
    a = ImageChops.offset(g.getchannel("A"), 0, round(geser * w)).filter(ImageFilter.GaussianBlur(buram * w)).point(lambda v: int(v * pekat))
    b = Image.new("RGBA", g.size, (28, 16, 8, 0))
    b.putalpha(a)
    Image.alpha_composite(b, g).save(berkas, quality=88, method=6)


def lembutkan_tepi(berkas, n=.07):
    """Bayangan yang terpotong di pinggir gambar dibuat memudar."""
    from PIL import Image
    g = np.array(Image.open(berkas).convert("RGBA")).astype(float)
    h, w = g.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    d = np.minimum.reduce([x, w - 1 - x, y, h - 1 - y]) / (n * w)
    gelap = g[..., :3].max(-1) < 60  # hanya bayangan, bukan bendanya
    g[..., 3] *= np.where(gelap, np.clip(d, 0, 1), 1)
    Image.fromarray(g.astype(np.uint8)).save(berkas, quality=88, method=6)


BENDA = {
    "papan1": (lambda: papan(1), 620, 0), "papan2": (lambda: papan(2), 620, 0), "papan3": (lambda: papan(3), 620, 0), "papan-data": (papan_data, 620, 0), "papan-serang": (papan_serang, 620, 0),
    "buku": (buku, 900, 0), "lembar": (kertas_kasus, 1400, 0), "parkir": (lahan_parkir, 760, 0), "bel": (bel, 420, 24), "gelas": (gelas, 260, 16), "dus": (dus, 380, 16), "mik": (mik, 320, 14),
    "stempel": (stempel, 300, 12), "led": (led, 560, 0), "klip": (klip, 1500, 0), "judul": (judul, 1700, 0), "tenda": (tenda, 330, 0), "bintang": (bintang, 200, 0), "toa": (toa, 260, 10),
    **{"mobil-" + w: ((lambda w=w: mobil(w)), 240, 34) for w in ("merah", "kuning", "biru", "hijau")},
}

if __name__ == "__main__":
    folder = sys.argv[1]
    os.makedirs(folder, exist_ok=True)
    for nama in sys.argv[2:] or BENDA:
        t = time.time()
        buat, lebar, naik = BENDA[nama]
        mulai(int(os.environ.get("SAMPEL", "48")))
        w, h = buat()
        datar = naik > 0
        potret(os.path.join(folder, nama + ".webp"), lebar, w, h, (0, {"bel": .34, "gelas": .50, "dus": .24, "mik": .92, "stempel": .48, "toa": 0}.get(nama, .30) if datar else 0), naik)
        berkas = os.path.join(folder, nama + ".webp")
        if nama in BAYANG:
            beri_bayang(berkas, *BAYANG[nama])
        elif datar:
            lembutkan_tepi(berkas)
        print(f"{nama}: {time.time() - t:.1f} dtk, {os.path.getsize(os.path.join(folder, nama + '.webp')) / 1024:.0f} KB", flush=True)
