"""Membangun empat ruang rapat mini lalu memotretnya dengan Cycles.
Pakai: python ruang.py nama_ruang lapis(latar|meja) keluaran.webp lebar sampel
Kameranya sama persis dengan kamera game (src/panggung.ts). Sumbu y ke atas, z ke arah kamera.
Author : Zainul - Engineer PT. Elmecon Multikencana"""
import math
import os
import sys
import time

import bpy
import numpy as np
from jaring import rgb, rot
from mathutils import Matrix, Vector

SINI = os.path.dirname(os.path.abspath(__file__))
if os.name == "nt":  # render berjalan di belakang layar, jangan mengganggu pekerjaan lain
    import ctypes
    _k = ctypes.windll.kernel32
    _k.GetCurrentProcess.restype = ctypes.c_void_p
    _saya = ctypes.c_void_p(_k.GetCurrentProcess())
    _k.SetPriorityClass(_saya, 0x4000)
    _k.SetProcessInformation(_saya, 4, (ctypes.c_ulong * 3)(1, 1, 0), 12)  # tetapi tetap boleh memakai inti cepat
# kamera game: harus sama dengan KAMERA di src/panggung.ts
MATA, SASARAN, TAN, LEBAR, TINGGI = (0, 3.4, 14.6), (0, -.18, 0), .1433, 3.0, 1.7


def b3(v):
    """(x, y atas, z depan) menjadi koordinat Blender."""
    return (v[0], -v[2], v[1])


def taut(o):
    bpy.context.scene.collection.objects.link(o)
    return o


# ---------------------------------------------------------------- bahan
def bahan(nama, warna, kasar=.8, logam=0., tonjol=0., skala=30., belang=0., pancar=0., alpha=1., kilau=.3, warna2=None, serat=None):
    """Bahan serbaguna: cat tembok, kain, kayu (serat), logam, atau lampu (pancar)."""
    m = bpy.data.materials.new(nama)
    m.use_nodes = True
    t = m.node_tree
    N, L = t.nodes, t.links
    p = next(n for n in N if n.type == "BSDF_PRINCIPLED")
    c = (*rgb(warna), 1)
    p.inputs["Base Color"].default_value = c
    p.inputs["Roughness"].default_value, p.inputs["Metallic"].default_value, p.inputs["Alpha"].default_value = kasar, logam, alpha
    p.inputs["Specular IOR Level"].default_value = kilau
    if pancar:
        p.inputs["Emission Color"].default_value, p.inputs["Emission Strength"].default_value = c, pancar
    if belang or tonjol or serat:
        k = N.new("ShaderNodeTexCoord")
        g = N.new("ShaderNodeMapping")
        g.inputs["Scale"].default_value = serat or (1, 1, 1)
        L.new(k.outputs["Object"], g.inputs[0])
        n = N.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = skala, 6
        if serat:
            n.inputs["Distortion"].default_value = 1.4
        L.new(g.outputs[0], n.inputs["Vector"])
        if belang:
            x = N.new("ShaderNodeMix")
            x.data_type = "RGBA"
            x.inputs["A"].default_value, x.inputs["B"].default_value = c, (*(rgb(warna2) if warna2 else rgb(warna) * .6), 1)
            r = N.new("ShaderNodeMapRange")
            r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[4].default_value = .34, .68, belang
            L.new(n.outputs[0], r.inputs[0])
            L.new(r.outputs[0], x.inputs[0])
            L.new(x.outputs["Result"], p.inputs["Base Color"])
        if tonjol:
            b = N.new("ShaderNodeBump")
            b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = tonjol, .03
            L.new(n.outputs[0], b.inputs["Height"])
            L.new(b.outputs[0], p.inputs["Normal"])
    return m


# ---------------------------------------------------------------- benda dasar
def kotak(c, s, m, putar=None, tumpul=.015):
    """Kotak berpusat di c berukuran s (x, y, z game)."""
    me = bpy.data.meshes.new("kotak")
    x, y, z = (q / 2 for q in s)
    V = [(a, b, d) for a in (-x, x) for b in (-y, y) for d in (-z, z)]
    if putar is not None:
        V = [tuple(putar @ np.array(v)) for v in V]
    me.from_pydata([b3(v) for v in V], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    me.update()
    o = taut(bpy.data.objects.new("kotak", me))
    o.location = b3(c)
    o.data.materials.append(m)
    if tumpul:
        q = o.modifiers.new("t", "BEVEL")
        q.width, q.segments = min(tumpul, min(s) * .4), 2
    return o


def lembar(P, m, tebal=0., halus=True):
    """Permukaan dari kisi titik (baris, kolom, 3)."""
    a, b = P.shape[:2]
    i = np.arange(a * b).reshape(a, b)
    F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("lembar")
    me.from_pydata([b3(v) for v in P.reshape(-1, 3)], [], F.tolist())
    me.polygons.foreach_set("use_smooth", np.full(len(F), halus))
    me.update()
    o = taut(bpy.data.objects.new("lembar", me))
    o.data.materials.append(m)
    if tebal:
        o.modifiers.new("s", "SOLIDIFY").thickness = tebal
    return o


def bola(c, r, m, skala=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=r, location=b3(c))
    o = bpy.context.object
    o.scale = (skala[0], skala[2], skala[1])
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def pipa(titik, r, m):
    c = bpy.data.curves.new("pipa", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", r, 3
    s = c.splines.new("NURBS")
    s.points.add(len(titik) - 1)
    for q, p in zip(s.points, titik):
        q.co = (*b3(p), 1)
    s.use_endpoint_u, s.order_u = True, 3
    o = taut(bpy.data.objects.new("pipa", c))
    o.data.materials.append(m)
    return o


def tulis(teks, c, tinggi, m, huruf="arialbd.ttf", rata="CENTER", tebal=.004, putar=0.):
    f = bpy.data.curves.new("teks", "FONT")
    f.body, f.size, f.align_x, f.align_y, f.extrude = teks, tinggi, rata, "CENTER", tebal
    f.font = bpy.data.fonts.load("C:/Windows/Fonts/" + huruf, check_existing=True)
    o = taut(bpy.data.objects.new("teks", f))
    o.location, o.rotation_euler = b3(c), (math.pi / 2, 0, 0)
    o.rotation_euler.rotate_axis("Z", putar)
    o.data.materials.append(m)
    o.visible_shadow = tebal > .015  # tulisan cat tidak punya bayangan sendiri
    return o


_PROPERTI = {}


def properti(nama, c, skala=1., putar=(0, 0, 0), ganti=None):
    """Menaruh benda buatan Sculta (Program/properti.sculta). Putar dalam derajat: x, y (tegak), z."""
    if not _PROPERTI:
        lama = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(SINI, "model", "properti.glb"))
        for o in [o for o in bpy.data.objects if o not in lama]:
            if o.type == "MESH":
                _PROPERTI.setdefault(o.name.split("_")[0], []).append(o)
            for k in list(o.users_collection):
                k.objects.unlink(o)
    T = Matrix.Translation(b3(c)) @ Matrix.Rotation(math.radians(putar[1]), 4, "Z") @ Matrix.Rotation(math.radians(putar[0]), 4, "X") @ Matrix.Rotation(math.radians(putar[2]), 4, "Y") @ Matrix.Scale(skala, 4)
    hasil = []
    for o in _PROPERTI[nama]:
        n = taut(bpy.data.objects.new(o.name, o.data.copy()))
        n.matrix_world = T @ o.matrix_world
        for i, m in enumerate(n.data.materials):
            if ganti and m and m.name.split(".")[0] in ganti:
                n.data.materials[i] = ganti[m.name.split(".")[0]]
        bpy.context.view_layer.objects.active = n
        hasil.append(n)
    return hasil


# ---------------------------------------------------------------- cahaya dan kamera
def lampu(c, ke, kuat, ukuran, warna, jenis="AREA", sebar=None):
    l = bpy.data.lights.new("l", jenis)
    l.energy, l.color = kuat, warna
    if jenis == "AREA":
        l.size = ukuran
        if sebar:
            l.spread = math.radians(sebar)
    elif jenis == "SUN":
        l.angle = ukuran
    else:
        l.shadow_soft_size = ukuran
    o = taut(bpy.data.objects.new("l", l))
    o.location = b3(c)
    o.rotation_euler = (Vector(b3(ke)) - Vector(b3(c))).to_track_quat("-Z", "Y").to_euler()


def kamera(lebar, sampel, buram, bening=False):
    s = bpy.context.scene
    s.render.engine, s.cycles.samples, s.cycles.use_denoising = "CYCLES", sampel, True
    s.render.resolution_x, s.render.resolution_y = lebar, round(lebar * TINGGI / LEBAR)
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    s.render.film_transparent = bening
    c = bpy.data.cameras.new("k")
    c.sensor_fit, c.sensor_height, c.sensor_width = "VERTICAL", 24, 24 * LEBAR / TINGGI
    c.lens = 12 / (TAN * TINGGI)
    c.clip_end = 200
    if buram:
        c.dof.use_dof, c.dof.focus_distance, c.dof.aperture_fstop = True, 15., buram
    o = taut(bpy.data.objects.new("k", c))
    o.location = b3(MATA)
    o.rotation_euler = (Vector(b3(SASARAN)) - Vector(b3(MATA))).to_track_quat("-Z", "Y").to_euler()
    s.camera = o


def langit(warna, kuat):
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    b = w.node_tree.nodes["Background"]
    b.inputs[0].default_value, b.inputs[1].default_value = (*rgb(warna), 1), kuat
    bpy.context.scene.world = w


# ---------------------------------------------------------------- bagian ruangan
ZB = -3.2  # letak dinding belakang


def dinding(atas, bawah, batas=-.15, papan=.42, rel="#efe6d2", tonjol=.12):
    kotak((0, 4.2 + batas, ZB - .1), (20, 8.4, .2), bahan("tembok", atas, .92, tonjol=tonjol, skala=26, belang=.25, warna2=atas), tumpul=0)
    if papan:
        m, r = bahan("papan", bawah, .62, tonjol=.10, skala=8, serat=(6, .6, 6), belang=.35), np.random.default_rng(4)
        for i in range(int(20 / papan)):
            x = -10 + papan * (i + .5)
            kotak((x, batas - 2.1, ZB + .03 + r.uniform(-.006, .006)), (papan * .97, 4.2, .07), m, tumpul=.018)
    else:
        kotak((0, batas - 2.1, ZB - .02), (20, 4.2, .1), bahan("bawah", bawah, .9, tonjol=tonjol, skala=26, belang=.25), tumpul=0)
    kotak((0, batas + .03, ZB + .07), (20, .12, .12), bahan("rel", rel, .55, tonjol=.05), tumpul=.03)


def gorden(x0, x1, y0, y1, warna, z=ZB + .25, lipat=9., dalam=.11, ikat=None, m=None):
    u, v = np.linspace(0, 1, 160), np.linspace(0, 1, 26)
    U, V = np.meshgrid(u, v)
    lebar = x1 - x0
    X, Y = x0 + U * lebar, y1 + (y0 - y1) * V
    if ikat is not None:  # ditarik ke satu sisi di ketinggian tertentu
        sisi, t = ikat
        tarik = np.exp(-((Y - t) / .75) ** 2) * .62
        X = X + ((x0 if sisi < 0 else x1) - X) * tarik
    Z = z + dalam * np.sin(U * lipat * lebar + .6 * np.sin(U * 13) + V * .5) * (.55 + .45 * V) + .03 * np.sin(U * lebar * 27 + V * 4)
    return lembar(np.stack([X, Y, Z], -1), m or bahan("gorden", warna, .9, tonjol=.25, skala=70, kilau=.25), .012)


def jendela(x0, x1, y0, y1, luar, kusen="#e9e2d2", kisi=(3, 1), kuat=4.):
    W, H, cx, cy = x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2
    kotak((cx, cy, ZB + .005), (W, H, .02), bahan("luar", luar, pancar=kuat), tumpul=0)
    k = bahan("kusen", kusen, .5, tonjol=.06, skala=14)
    for y in (y0, y1):
        kotak((cx, y, ZB + .1), (W + .24, .14, .2), k)
    for i in range(kisi[0] + 1):
        kotak((x0 + W * i / kisi[0], cy, ZB + .1), (.12, H, .17), k)
    for i in range(1, kisi[1]):
        kotak((cx, y0 + H * i / kisi[1], ZB + .08), (W, .08, .12), k)


def bingkai_foto(c, s, isi, warna="#8a5a2b", tebal=.09, logam=0.):
    m = bahan("bingkai", warna, .4, logam=logam, tonjol=.05)
    x, y, z = c
    kotak((x, y, z), (s[0], s[1], .03), isi, tumpul=0)
    for t in (-1, 1):
        kotak((x, y + t * s[1] / 2, z + .03), (s[0] + tebal * 2, tebal, .09), m, tumpul=.025)
        kotak((x + t * s[0] / 2, y, z + .03), (tebal, s[1], .09), m, tumpul=.025)


def spanduk(teks, anak, c, s, dasar, tinta, garis):
    """Spanduk kain yang sedikit melorot."""
    u, v = np.meshgrid(np.linspace(-.5, .5, 50), np.linspace(.5, -.5, 10))
    Y = c[1] + v * s[1] - .07 * (1 - (2 * u) ** 2) * (1 + .3 * v)
    Z = c[2] + .035 * np.sin(u * 23 + v * 2) + .02 * np.sin(u * 51)
    lembar(np.stack([c[0] + u * s[0], Y, Z], -1), bahan("spanduk", dasar, .75, tonjol=.08, skala=60), .006)
    lembar(np.stack([c[0] + u * s[0], Y - s[1] * .40 * np.sign(v + 1e-9) * 0 - v * s[1] + v * s[1] * .07 - s[1] * .42, Z + .012], -1), bahan("garis", garis, .75))
    tulis(teks, (c[0], c[1] + s[1] * .10, c[2] + .06), s[1] * .46, bahan("tinta", tinta, .7), "impact.ttf")
    tulis(anak, (c[0], c[1] - s[1] * .26, c[2] + .06), s[1] * .17, bahan("tinta2", tinta, .7))
    for t in (-1, 1):
        pipa([(c[0] + t * s[0] / 2, c[1] + s[1] / 2, c[2]), (c[0] + t * (s[0] / 2 + .5), c[1] + s[1] / 2 + .45, c[2] - .1)], .012, bahan("tali", "#e9e4d8"))


def lidah_mertua(c, n=13, tinggi=1.9, benih=2, pot="#b5532f"):
    """Tanaman lidah mertua: daun kaku belang yang selalu ada di kantor."""
    r = np.random.default_rng(benih)
    hijau, tepi = bahan("daun", "#3f6b3a", .55, belang=.9, warna2="#8fae5d", skala=5, serat=(1.2, 1.2, 9)), bahan("tepi", "#d9c65a", .55)
    for i in range(n):
        a, h, w, miring = r.uniform(0, 6.28), tinggi * r.uniform(.55, 1), r.uniform(.11, .17), r.uniform(.05, .34)
        q = np.linspace(0, 1, 16)
        lebar = w * np.clip(np.sin(np.clip(q * .92 + .10, 0, 1) * np.pi) ** .6, .02, 1)
        g = np.stack([np.cos(a) * (.10 + miring * q ** 1.6), q * h, np.sin(a) * (.10 + miring * q ** 1.6)], 1) + c
        s = np.stack([np.cos(a + 1.57 + q * 1.1), 0 * q, np.sin(a + 1.57 + q * 1.1)], 1)
        k = np.stack([np.cos(a), 0, np.sin(a)])
        for m, f, d in ((tepi, 1., 0.), (hijau, .80, .008)):
            lembar(np.stack([g - s * lebar[:, None] * f + k * .02, g - k * (.02 - d), g + s * lebar[:, None] * f + k * .02], 1), m, .012)
    th = np.linspace(0, 6.2832, 30)
    prof = [(.30, -.62), (.40, -.10), (.45, -.10), (.45, .04), (.38, .04), (.36, -.08), (0, -.08)]
    lembar(np.stack([np.stack([c[0] + rr * np.cos(th), c[1] + y + 0 * th, c[2] + rr * np.sin(th)], -1) for rr, y in prof]), bahan("pot", pot, .7, tonjol=.1))


def akuarium(c, s):
    """Akuarium menyala: air bergradasi, kerikil, ganggang, gelembung, dan tiga ikan yang bosan."""
    r, (x, y, z), (l, t) = np.random.default_rng(4), c, s
    for i in range(16):  # air makin ke bawah makin gelap
        q = (i + .5) / 16
        kotak((x, y - t / 2 + q * t, z), (l, t / 16 + .002, .03), bahan("air", "#%02x%02x%02x" % (round(16 + 74 * q ** 1.6), round(74 + 118 * q), round(98 + 108 * q)), .4, pancar=.55 + .75 * q), tumpul=0)
    for i in range(70):  # kerikil
        bola((x + r.uniform(-.48, .48) * l, y - t / 2 + .03 + r.uniform(0, .06), z + .07 + r.uniform(0, .1)), r.uniform(.025, .055), bahan("kerikil", ["#c9a36b", "#e7d6b0", "#8d6a4a", "#d98b6b"][r.integers(4)], .8, pancar=.25))
    for i in range(9):  # ganggang
        a, h, q = x + (-.46 + i * .115) * l + r.uniform(-.04, .04), t * r.uniform(.35, .78), np.linspace(0, 1, 9)
        pipa([(a + .05 * np.sin(k * 7 + i), y - t / 2 + .04 + k * h, z + .08) for k in q], .018, bahan("ganggang", ["#3f8f4a", "#66b04f", "#2b7a5b"][i % 3], .7, pancar=.35))
    for i in range(14):
        bola((x + l * .31 + r.uniform(-.03, .03), y - t * .40 + i * t * .06, z + .12), r.uniform(.010, .022), bahan("gelembung", "#e8fbff", .1, pancar=1.6))
    for a, b, w, h, k in ((-.22, .10, "#f0651f", 1, 1.), (.10, -.12, "#f5b92b", -1, .85), (.26, .24, "#f0651f", 1, .7)):
        bola((x + a * l, y + b * t, z + .16), .095 * k, bahan("ikan", w, .6, pancar=.7), (1.5, .95, .4))
        bola((x + a * l - h * .15 * k, y + b * t, z + .16), .07 * k, bahan("ekor", w, .6, pancar=.5), (.75, 1.25, .25))
        bola((x + a * l + h * .09 * k, y + b * t + .02, z + .20), .018 * k, bahan("mata", "#111111", .3))
    hitam = bahan("rangka", "#1a1512", .4)
    for e in (-1, 1):
        kotak((x + e * l / 2, y, z + .12), (.035, t, .28), hitam, tumpul=.01)
    kotak((x, y - t / 2 - .03, z + .12), (l + .08, .07, .34), hitam, tumpul=.015)
    kotak((x, y + t / 2 + .05, z + .12), (l + .10, .13, .38), hitam, tumpul=.02)
    lampu((x, y, z + .35), (x, y - .2, z + 3), 9, 1.2, (.55, .88, 1))


def kertas_tempel(c, s, warna, teks=None, putar=0., tinta="#333333", tinggi=.1):
    kotak((c[0], c[1], c[2]), (s[0], s[1], .008), bahan("kertas", warna, .9), putar=rot("z", putar), tumpul=0)
    if teks:
        for i, t in enumerate(teks):
            tulis(t, (c[0], c[1] + s[1] * .5 - tinggi * (1.1 + i * 1.5), c[2] + .012), tinggi, bahan("tinta", tinta), putar=math.radians(putar))


# ---------------------------------------------------------------- empat ruangan
def rapat():
    """Ruang rapat lantai 2, pagi hari."""
    langit("#b9c7d6", .55)
    dinding("#d9d3bf", "#4f7a78")
    jendela(2.15, 5.9, .35, 3.0, "#dcefff", kuat=5.5)
    for i, (x, h, w) in enumerate([(2.5, .7, .5), (3.2, 1.25, .6), (3.9, .5, .7), (4.7, .95, .55), (5.4, .6, .6)]):
        kotak((x, .35 + h / 2, ZB + .02), (w, h, .01), bahan("gedung", ["#9fb6c8", "#8ea7bb", "#a9bccb"][i % 3], pancar=2.4), tumpul=0)
    m = bahan("tirai", "#efe9da", .8, kilau=.2)  # tirai vertikal kantor, beberapa bilahnya bengkok
    r = np.random.default_rng(8)
    for i in range(17):
        x = 2.2 + i * .23
        sudut = 62 + r.uniform(-8, 8) + (38 if i in (5, 11) else 0)
        kotak((x, 1.72, ZB + .30), (.21, 2.75 - (.5 if i == 11 else 0), .012), m, putar=rot("y", sudut), tumpul=0)
    kotak((4.05, 3.14, ZB + .30), (4.1, .12, .16), bahan("rel2", "#dad6cc", .4))
    # papan tulis dengan coretan rapat sebelumnya
    bingkai_foto((-1.55, 1.12, ZB + .07), (3.5, 1.72), bahan("papan_tulis", "#f2f4f1", .25, kilau=.6), "#aeb4b8", .07, .7)
    for teks, x, y, t, w, p in (("AGENDA HARI INI", -2.0, 1.72, .17, "#234a9a", 1), ("1. Rapat", -2.55, 1.42, .16, "#2b2b2b", 0), ("2. Rapat soal rapat", -2.07, 1.17, .16, "#2b2b2b", -1), ("3. Makan siang!!", -2.12, .90, .16, "#b3261e", 1), ("JANGAN DIHAPUS", -.55, .47, .12, "#b3261e", 3)):
        tulis(teks, (x, y, ZB + .10), t, bahan("spidol", w), "segoepr.ttf", putar=math.radians(p))
    s = np.linspace(0, 1, 30)  # grafik penjualan naik lalu ambruk
    pipa([(-.95, 1.72, ZB + .1), (-.95, .72, ZB + .1), (.02, .72, ZB + .1)], .012, bahan("spidol", "#2b2b2b"))
    pipa(list(zip(-.93 + s * .9, .78 + .8 * np.clip(s * 1.5, 0, 1) ** 2 - 1.5 * np.clip(s - .68, 0, 1) * 1.6, np.full(30, ZB + .1))), .016, bahan("spidol", "#b3261e"))
    properti("ac", (-4.75, 1.42, ZB + .52), .78)
    properti("galon", (.98, -2.05, ZB + .62), .74)
    kertas_tempel((.98, 1.48, ZB + .02), (.62, .80), "#f7f2df", ["AIR HABIS?", "GANTI", "SENDIRI"], -3, "#b3261e", .105)
    kertas_tempel((-3.72, .62, ZB + .02), (.42, .55), "#ffe27a", ["password", "wifi:", "tanya", "Pak Budi"], 4, "#333333", .07)
    lidah_mertua((6.55, -1.0, ZB + .9), pot="#e6ded0")
    for i, x in enumerate((-6.6, -5.9)):
        bingkai_foto((x, .72, ZB + .05), (.52, .68), bahan("foto", ["#c7b48a", "#a9b7b0"][i], .7, belang=.6, skala=2), "#3a2c20", .05)
    spanduk("FORUM DISKUSI KELOMPOK", "Semua bicara, semua didengar, semua pulang tepat waktu", (-.6, 2.62, ZB + .2), (6.6, .78), "#b92d2b", "#fff6df", "#f0b429")
    lampu((5.2, 4.6, 3.4), (-2.2, -.2, ZB), 5.2, .03, (1, .88, .70), "SUN")
    lampu((-5.5, 5.6, 5.5), (0, .3, ZB), 620, 3.2, (1, .93, .82))
    lampu((6.5, 2.4, 3.5), (0, 0, ZB), 190, 4, (.78, .88, 1))


def ballroom():
    """Ballroom hotel yang belum dibereskan setelah resepsi."""
    langit("#4a3326", .5)
    dinding("#b78d58", "#5d2a24", papan=0, rel="#e2bd6c", tonjol=.3)
    kain, emas = bahan("beludru", "#8c1f2d", .85, tonjol=.2, skala=80, kilau=.35), bahan("emas", "#d9a83f", .32, logam=.85, tonjol=.05)
    for x0, x1, s in ((-8.2, -5.0, -1), (-2.1, .1, -1), (1.3, 3.5, 1), (5.4, 8.4, 1)):
        gorden(x0, x1, -3, 3.3, "", ikat=(s, .1), m=kain, lipat=7)
        x = x0 + .42 if s < 0 else x1 - .42
        pipa([(x - .5, .16, ZB + .5), (x, .02, ZB + .62), (x + .5, .16, ZB + .5)], .05, emas)
    u, v = np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 1, 12))
    for i in range(6):  # lambrekin melengkung di atas
        x = -8.1 + i * 2.75
        lembar(np.stack([x + u * 2.75, 3.15 - v * (.35 + .62 * np.sin(u * np.pi)) - .02 * np.sin(v * 24), ZB + .46 + .09 * np.sin(v * 19 + u * 2)], -1), kain, .01)
        bola((x, 2.82, ZB + .62), .07, emas, (1, 1.9, 1))
    r = np.random.default_rng(6)  # gapura bunga sisa resepsi
    bunga = [bahan("bunga%d" % i, w, .8, tonjol=.5, skala=24) for i, w in enumerate(("#f2e6d8", "#e9a7a5", "#d9738a", "#fff6ec", "#7d9a5a"))]
    for i in range(230):
        a = r.uniform(0, np.pi)
        R = 1.62 + r.normal(0, .12)
        bola((-3.55 + R * np.cos(a) * .92, -.55 + R * np.sin(a) * 1.35 + r.normal(0, .05), ZB + .75 + r.normal(0, .12)), r.uniform(.07, .17), bunga[r.integers(5)], (1, r.uniform(.6, 1), 1))
    tulis("Rini & Joko", (-3.55, .72, ZB + .42), .36, emas, "segoescb.ttf", tebal=.02)
    tulis("Selamat Menempuh Hidup Baru", (-3.55, .36, ZB + .42), .13, emas, "segoescb.ttf", tebal=.01)
    kertas_tempel((4.45, .55, ZB + .12), (1.1, .78), "#fbf6e6", ["FGD DI SINI", "(bukan", "kondangan)"], 2, "#222222", .14)
    for x, y, n in ((-.95, 2.15, 18), (4.45, 2.3, 18)):  # lampu dinding kristal
        for i in range(n):
            a = i * 2.4
            bola((x + .34 * np.cos(a) * (1 - i / n * .7), y - i * .035, ZB + .5 + .2 * np.sin(a)), .045, bahan("kristal", "#ffd9a0", pancar=14))
        lampu((x, y - .1, ZB + 1.0), (x, y - 2, ZB), 34, .3, (1, .76, .45), "POINT")
    properti("ac", (-5.0, 1.42, ZB + .9), .74)
    for i in range(4):  # kursi pesta bertumpuk
        kotak((.72, -1.35 + i * .42, ZB + .8), (1.0, .16, .8), bahan("jok", "#e9dcc4", .8, tonjol=.1), tumpul=.07)
        kotak((.72, -1.02 + i * .42, ZB + .45), (.92, .5, .07), bahan("jok", "#e9dcc4", .8), tumpul=.03)
    lampu((-5.2, 5.4, 5.5), (0, .4, ZB), 560, 2.6, (1, .84, .62))
    lampu((5.8, 4.6, 3.5), (1, 0, ZB), 260, 2, (1, .70, .46))


def balai():
    """Balai warga: kipas, corong TOA, piala lomba, kursi plastik."""
    langit("#cfe0e0", .45)
    dinding("#d8c79a", "#4f7d66", papan=0, rel="#eadfc0", batas=-.2, tonjol=.5)
    for x0, x1 in ((-1.9, .3), (3.6, 5.8)):  # jendela nako
        jendela(x0, x1, .45, 2.55, "#f3f6d8", "#7a4d2c", (2, 1), 4.5)
        kaca = bahan("kaca", "#a9c9b8", .12, kilau=.7, alpha=.72)
        for i in range(9):
            kotak(((x0 + x1) / 2, .60 + i * .225, ZB + .17), (x1 - x0 - .1, .235, .016), kaca, putar=rot("x", -38), tumpul=0)
        for i in range(5):
            kotak((x0 + .2 + i * (x1 - x0 - .4) / 4, 1.5, ZB + .04), (.5, 1.1 + .4 * math.sin(i * 2.1), .01), bahan("pohon", ["#7fa35a", "#5f8a4a"][i % 2], pancar=1.6), tumpul=.2)
    rak = bahan("rak", "#8a5a34", .5, tonjol=.1, skala=6, serat=(1, 8, 8), belang=.5)
    kotak((1.95, .30, ZB + .3), (2.5, .09, .6), rak)
    for x, s, w in ((1.05, .62, 0), (1.65, .86, 14), (2.25, .55, -8), (2.82, .72, 5)):
        properti("piala", (x, .35, ZB + .34), s, (0, w, 0))
    kertas_tempel((1.95, 1.72, ZB + .02), (1.7, .72), "#fffbea", ["JUARA 1 LOMBA", "MAKAN KERUPUK"], -2, "#b3261e", .17)
    properti("toa", (-2.9, 1.62, ZB + .25), .62, (72, 18, 0))
    properti("kipas", (6.75, 1.45, ZB + .55), .95, (0, -16, 0))
    for k, (x, w) in enumerate(((-6.15, "#b5483a"), (2.72, "#44709c"))):  # kursi plastik bertumpuk
        p = bahan("plastik%d" % k, w, .38, kilau=.5)
        for i in range(6):
            kotak((x, -1.55 + i * .17, ZB + .9 + i * .02), (1.0, .05, .9), p, tumpul=.02)
        kotak((x, -.18, ZB + .48), (1.0, .98, .05), p, tumpul=.15)
        for t in (-.3, 0, .3):
            kotak((x + t, -.16, ZB + .515), (.09, .6, .02), bahan("celah", "#5a1613" if k == 0 else "#17345c", .6), tumpul=.02)
    properti("ac", (-4.75, 1.42, ZB + .52), .78)
    kertas_tempel((-3.78, .56, ZB + .02), (.75, .95), "#ffffff", ["JADWAL", "RONDA", "Sen: Budi", "Sel: Budi", "Rab: Budi"], 2, "#1d3b78", .1)
    spanduk("BALAI WARGA RW 07", "Tamu 1 x 24 jam wajib ikut diskusi", (.6, 3.08, ZB + .2), (5.6, .72), "#f2c230", "#3b1d12", "#2f7d4f")
    lampu((4.4, 5.0, 3.0), (-2.5, -.4, ZB), 3.4, .03, (1, .86, .58), "SUN")
    lampu((-5.5, 5.6, 5.5), (0, .3, ZB), 420, 3.2, (1, .90, .74))
    lampu((6.5, 2.4, 3.5), (0, 0, ZB), 170, 4, (.86, .95, .92))


def direksi():
    """Ruang direksi malam hari, potret Pak Zainul mengawasi."""
    langit("#1d2740", .55)
    kayu = dict(tonjol=.08, skala=3.2, serat=(7, 7, .55), belang=.75)
    dinding("#5d3825", "#54301f", papan=.9, rel="#b98a3f", tonjol=.1)
    m = bahan("panel", "#86532f", .42, warna2="#5a3420", kilau=.5, **kayu)
    for x in (-6.4, -4.75, -1.0, .55, 6.9):
        kotak((x, 1.8, ZB + .03), (1.45, 3.4, .08), m, tumpul=.04)
    jendela(1.75, 5.95, -.05, 3.2, "#0e1a33", "#2a1a12", (3, 1), .7)
    r = np.random.default_rng(12)
    for i in range(10):  # gedung malam dengan lampu menyala
        x, h = 1.9 + i * .43, r.uniform(.5, 2.1)
        kotak((x, h / 2, ZB + .03), (.40, h, .01), bahan("gedung", "#16233f", pancar=.6), tumpul=0)
        for _ in range(int(h * 9)):
            kotak((x + r.uniform(-.15, .15), r.uniform(.05, h - .05), ZB + .045), (.055, .075, .01), bahan("lampu", ["#ffd58a", "#ffb765", "#bfe0ff"][r.integers(3)], pancar=9), tumpul=0)
    bola((5.0, 2.55, ZB + .03), .2, bahan("bulan", "#fff1cf", pancar=7), (1, 1, .1))
    # potret besar Pak Zainul
    emas = "#c9963a"
    bingkai_foto((-2.85, 1.28, ZB + .08), (1.75, 2.1), bahan("kanvas", "#274a45", .9, belang=.7, warna2="#12211f", skala=1.2), emas, .17, .85)
    from para import SEMUA
    from potret import jadi_mesh
    b = SEMUA["zainul"]()
    g = b.j.gabung()
    g["v"] = (g["v"] * [.98, .98, .05]) + np.array([-2.85, 1.12, ZB + .19])
    h = g["v"][:, 1] > .30
    g["f"] = g["f"][h[g["f"]].all(1)]
    buang = {"lengan_ki", "lengan_ka", "siku_ki", "siku_ka", "tangan_ki", "tangan_ka", "tongkat_ki", "tongkat_ka"}
    tangan = np.array([a in buang for a in g["A"]]) | (np.abs(g["v"][:, 0] + 2.85) > .80)
    g["f"] = g["f"][~tangan[g["f"]].any(1)]
    jadi_mesh(g, "potret")
    kotak((-2.85, -.10, ZB + .12), (.9, .16, .04), bahan("plat", emas, .3, logam=.9))
    tulis("PAK ZAINUL", (-2.85, -.10, ZB + .15), .10, bahan("ukir", "#2a1a0c"), "georgiab.ttf")
    lampu((-2.85, 3.0, ZB + 1.3), (-2.85, 1.0, ZB), 46, .5, (1, .80, .52))
    properti("ac", (-5.0, 1.42, ZB + .6), .74)
    akuarium((.35, -.42, ZB + .75), (1.75, 1.0))
    lidah_mertua((6.75, -.95, ZB + .9), pot="#26242a", benih=5)
    lampu((-5.4, 5.4, 5.5), (0, .4, ZB), 900, 2.4, (1, .80, .56))
    lampu((4.2, 2.2, ZB + .8), (0, -.4, 1), 60, 2.2, (.45, .62, 1))
    lampu((5.5, 4.6, 4.0), (1.5, .2, ZB), 260, 3, (1, .72, .46))
    for x in (-5.0, -1.0, 1.15):  # lampu sorot dinding yang membentuk kipas cahaya
        kotak((x, 2.62, ZB + .22), (.34, .20, .26), bahan("rumah", "#b98a3f", .3, logam=.9), tumpul=.04)
        lampu((x, 2.50, ZB + .26), (x, .2, ZB + .12), 26, .16, (1, .74, .42), sebar=96)


def taplak(ruang):
    """Permukaan meja yang dilihat dari sisi pemain."""
    warna = dict(rapat=("#b98a57", "#8a5d34", "#e7d9bd"), ballroom=("#efe7d8", "#efe7d8", "#a3283a"), balai=("#6d8f7a", "#547663", "#e9e0c4"), direksi=("#5a3220", "#34190f", "#c9963a"))[ruang]
    y, z0 = -.62, .75
    if ruang == "ballroom":  # taplak kain putih dengan rumbai
        u, v = np.meshgrid(np.linspace(-9, 9, 240), np.linspace(0, 1, 60))
        Z = z0 + v * 7.5
        Y = y + .012 * np.sin(u * 2.1 + Z * 1.2) * np.sin(Z * 1.7) + .006 * np.sin(u * 7 + Z * 3)
        lembar(np.stack([u, Y, Z], -1), bahan("taplak", warna[0], .9, tonjol=.16, skala=120, kilau=.15))
    elif ruang == "balai":  # perlak plastik kotak-kotak
        kotak((0, y - .06, z0 + 3.75), (18, .12, 7.5), bahan("perlak", warna[0], .35, kilau=.5), tumpul=.03)
        a, b = bahan("kotak1", warna[2], .35, kilau=.5), bahan("kotak2", warna[1], .35, kilau=.5)
        for i in range(-18, 19):
            kotak((i * .5, y + .002, z0 + 3.8), (.085, .004, 7.4), a if i % 2 else b, tumpul=0)
        for i in range(15):
            kotak((0, y + .003, z0 + .25 + i * .5), (18, .004, .085), a if i % 2 else b, tumpul=0)
    else:
        m = bahan("kayu_meja", warna[0], .38 if ruang == "rapat" else .22, warna2=warna[1], belang=.8, tonjol=.02, skala=1.5, serat=(.35, 6, 6), kilau=.5)
        for i in range(8):
            kotak((0, y - .06, z0 + .47 + i * .94), (18, .12, .936), m, tumpul=.006)
        kotak((0, y - .05, z0 + .01), (18, .15, .05), bahan("lis", warna[2], .4, logam=.8 if ruang == "direksi" else 0), tumpul=.02)
    bpy.context.view_layer.update()


RUANG = dict(rapat=rapat, ballroom=ballroom, balai=balai, direksi=direksi)

if __name__ == "__main__":
    ruang, lapis, keluar, lebar, sampel = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
    t = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    if lapis == "latar":
        RUANG[ruang]()
        kamera(lebar, sampel, .34)
    else:
        taplak(ruang)
        hangat = dict(rapat=(1, .93, .82), ballroom=(1, .86, .68), balai=(1, .95, .84), direksi=(1, .82, .60))[ruang]
        langit(dict(rapat="#b9c7d6", ballroom="#6a5140", balai="#cfe0e0", direksi="#27324d")[ruang], .75)
        lampu((-5.2, 5.6, 4.2), (.5, -.6, 2.6), 520, 2.4, hangat)
        lampu((6.0, 3.4, 5.0), (0, -.6, 2.6), 110, 4, (.8, .9, 1))
        for i in range(6):  # bayangan para peserta di meja: badan-badan bulat, bukan satu balok
            bola(((i - 2.5) * 1.62, .05, .05), .62, bahan("bayang", "#6b5a50"), (.92, 1.35, .5)).visible_camera = False
        kamera(lebar, sampel, 0, True)
    s.render.image_settings.file_format = "WEBP" if keluar.endswith(".webp") else "PNG"
    s.render.image_settings.quality = 84
    s.render.image_settings.color_mode = "RGB" if lapis == "latar" else "RGBA"
    s.render.filepath = keluar
    bpy.ops.render.render(write_still=True)
    print(f"{ruang} {lapis}: {time.time() - t:.1f} dtk, {os.path.getsize(keluar) / 1024:.0f} KB", flush=True)
