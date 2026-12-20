"""Para peserta rapat: setiap fungsi merakit satu boneka dan daftar tulangnya.
Author : Zainul - Engineer PT. Elmecon Multikencana"""
import numpy as np
from jaring import BENANG, FLANEL, KAIN, MOTIF, PLASTIK, Jaring, halus, rgb, rot, satuan
from rias import arah, bingkai, busur, gigi, helai, kulit_rambut, kumis, kutub, lengan, normal, pahat, pita, telur, warna_acak
from tokoh import TAU, Badan, Kepala, alis, der, hidung, kancing, kerah, kuping, mata, tanda_peserta


def tepi(*titik):
    """Batas bawah rambut per sudut (simetris kiri-kanan)."""
    return lambda a: float(np.interp(abs(a), [q[0] for q in titik], [q[1] for q in titik]))


class Boneka:
    def __init__(s, nama, K, B, warna, benih=1):
        s.nama, s.K, s.B, s.kulit, s.rng, s.j = nama, K, B, rgb(warna), np.random.default_rng(benih), Jaring()
        s.tulang = {"badan": (None, (0, -1.2, 0)), "kepala": ("badan", (0, .04, -.05)), "rahang": ("kepala", (0, K.ymulut, -.5 * K.D)),
                    "tanda": ("badan", (0, B.yatas - .12, float(halus(B.tebal, .15))))}

    def sendi(s, pusat, induk="kepala"):
        s.tulang.update({k: (induk, tuple(map(float, v))) for k, v in pusat.items()})

    def wajah(s, mulut="#5a1220", lidah="#d9606f", **m):
        s.K.bangun(s.j, s.kulit, rgb(mulut), rgb(lidah))
        c = mata(s.j, s.K, **m)
        s.sendi({"mata_" + k: v for k, v in c.items()} | {"kelopak_" + k: v for k, v in c.items()})
        return c

    def alis(s, *a, **k):
        s.sendi({"alis_" + q: v for q, v in alis(s.j, s.K, *a, **k).items()})

    def lengan(diri, warna, **k):
        for sisi in (-1, 1):
            beda = {q: (v[0] if sisi < 0 else v[1]) if isinstance(v, list) else v for q, v in k.items()}
            c = lengan(diri.j, sisi, rgb(warna), diri.kulit, **beda)
            n = "ki" if sisi < 0 else "ka"
            for q, p in (("lengan_", "badan"), ("siku_", "lengan_" + n), ("tangan_", "siku_" + n), ("tongkat_", "tangan_" + n)):
                diri.sendi({q + n: c[q + n]}, p)

    def tempat(s, az, lat, keluar=0., putar=0.):
        """Titik di kepala beserta kerangka lokal yang menghadap keluar."""
        P, N = arah(s.K, kutub(az, lat), keluar)
        x = satuan(np.cross([0, 1., 0], N))
        return P, np.stack([x, np.cross(N, x), N], 1) @ rot("z", putar)

    def hidung_pahat(s, bagian, gelap=.84, voxel=.013, ulang=9):
        V, F = pahat(bagian, voxel, ulang, .55)
        s.j.tambah(V, normal(V, F), V[:, :2] * 1.9, F, s.kulit * gelap, FLANEL, "kepala")


def jas(j, B, warna, sudut=40, dalam=.46, keluar=.028, bahan=KAIN, sisa=1.5, seg=44, baris=22, u1=1.):
    """Jas atau kardigan yang terbuka membentuk huruf V di depan."""
    u = np.linspace(.015, u1, baris)
    buka = der(np.interp(u, [0, dalam, 1], [sudut, sisa, sisa]))
    s = np.linspace(0, 1, seg)
    th = buka[:, None] + (TAU - 2 * buka[:, None]) * s[None]
    P = B.titik(th, u[:, None]) + B.normal(th, u[:, None]) * keluar
    j.kisi(P, warna, bahan, "badan", uv=np.stack([th / TAU * 6.4, np.broadcast_to(u[:, None] * B.tinggi * 1.6, th.shape)], -1))
    for k in (0, -1):  # tepi jas yang terlihat tebal
        j.tabung(P[:, k] - B.normal(th[:, k], u) * .012, .019, np.asarray(warna) * .92, bahan, "badan", sisi=6, ujung=False)


def kerah_jas(j, B, warna, lebar=.13, bawah=-.50, buka=.2, keluar=.035):
    """Lipatan kerah jas kiri dan kanan."""
    f = B.depan(keluar)
    for t in (-1, 1):
        y0 = B.yatas
        g = [(t * buka * .95, y0 - .015), (t * (buka + lebar * .62), y0 - .10), (t * (buka * .92 + lebar), y0 - .235), (t * (buka * .78 + lebar * .72), y0 - .25),
             (t * (buka * .72 + lebar * .9), y0 - .31), (t * .035, bawah), (t * .012, bawah + .03), (t * buka * .62, y0 - .22)]
        j.guntingan(g, f, .028, warna, KAIN, "badan", rapat=.045)


def gulungan(j, r, y, n, naik, tebal, warna, susut=.018, tulang="badan"):
    """Kerah gulung atau leher berulir."""
    th = np.linspace(0, TAU, 30, endpoint=False)
    for k in range(n):
        q = r - k * susut
        p = np.stack([np.sin(th) * q, np.full(30, y + k * naik), np.cos(th) * q * .92], 1)
        j.tabung(np.concatenate([p, p[:2]]), tebal, np.asarray(warna) * (1 - .03 * (k % 2)), KAIN, tulang, sisi=8, ujung=False, putaran=2)


# ---------------------------------------------------------------- Suci
def suci():
    K = Kepala(.49, .575, .45, [(-1, .92), (-.6, 1.05), (-.2, 1.08), (.25, 1.0), (.7, .94), (1, .9)], [(-1, .95), (-.3, 1.03), (.4, 1.02), (1, .95)],
               -.36, n=2.2, p=2.2, moncong=.05, lm=.26, kurva=.05, bibir=.032)
    B = Badan([(0, .15), (.08, .24), (.2, .36), (.45, .41), (1, .46)], [(0, .13), (.12, .2), (.35, .27), (1, .3)])
    b = Boneka("suci", K, B, "#c8874f", 7)
    j, rng, hitam = b.j, b.rng, rgb("#2a1a18")
    c = b.wajah(az=16.5, t=.10, r=.127, warna_kelopak=rgb("#b5713f"), pupil=.54, keluar=-.2)
    for k, v in c.items():  # bulu mata dari flanel
        s = -1 if k == "ki" else 1
        for a, l in ((14, .075), (31, .07), (49, .055)):
            p = v + np.array([s * .140 * np.cos(der(a)), -.012, .126 * np.sin(der(a))])
            d = satuan(np.array([s * np.cos(der(a)), .45, np.sin(der(a)) * .9]))
            j.tabung([p - d * .012, p + d * l * .5 + [0, .006, 0], p + d * l + [0, .02, 0]], [.012, .010, .005], hitam, FLANEL, "kelopak_" + k, sisi=5)
    hidung(j, K, -.13, .058, b.kulit * .84, keluar=.42, bentuk=(1.12, .86, 1.))
    b.alis(18, .47, .098, .024, "#2a1a18", lengkung=.2, miring=.012)
    kulit_rambut(j, K, hitam * .8, tepi((0, .63), (38, .58), (58, .30), (80, -.12), (120, -.5), (180, -.6)))
    belah = busur(kutub(-24, 47), kutub(168, 24), 60)
    for s, n in ((-1, 46), (1, 54)):
        for i in range(n):
            f = (i + rng.random() * .6) / n
            az = -(50 + 128 * f) if s < 0 else 54 + 124 * f
            d = kutub(az, 0)
            helai(j, K, belah[int(f * 44) + 1], kutub(az, -4 + rng.uniform(-3, 3)), warna_acak(rng, hitam, .22), r=.029, keluar=(.018, .062 + .02 * (i % 2), .062 + .014 * (i % 2)),
                  gantung=.27 + rng.uniform(-.02, .02), tarik=(-d[0] * .10, 0, -d[2] * .05 - .01), lentur=(0, .9))
    for i in range(27):  # poni menyamping, sedikit tidak rata
        f = i / 26
        helai(j, K, kutub(-24 + 12 * f, 62 + 10 * np.sin(f * np.pi)), kutub(-41 + 92 * f, 25.5 + 3.2 * np.sin(i * 2.3) + 7 * f**3), warna_acak(rng, hitam, .22), r=.029,
              keluar=(.03, .07, .046), n=9, lentur=(0, .35))
    P, R = b.tempat(47, 47, .075, -20)
    pita(j, P, R, rgb("#e8638f"), .155)
    b.sendi({"pita": P})
    a, e = np.array([-.44, .60, .12]), np.array([-.80, .98, .20])  # pensil terselip di atas telinga
    d = satuan(e - a)
    j.tabung([a, e], .021, rgb("#f0b429"), PLASTIK, "kepala", sisi=6, ujung=False)
    j.tabung([e, e + d * .055], [.021, .004], rgb("#e9c9a0"), PLASTIK, "kepala", sisi=6, ujung=False)
    j.tabung([e + d * .04, e + d * .06], [.008, .002], rgb("#2b2b2b"), PLASTIK, "kepala", sisi=6, ujung=False)
    B.kain(j, rgb("#efe9da"))
    merah = rgb("#8e2f3c")
    jas(j, B, merah, 42, .42)
    kerah_jas(j, B, merah * 1.08, buka=.185, bawah=-.46)
    kerah(j, B, rgb("#f3eee2"), lebar=.145, tinggi=.10, buka=.05, keluar=.05)
    kancing(j, B, [(.0, -.53), (.0, -.68)], "#3a1a1c", r=.026, keluar=.05)
    tanda_peserta(j, B, "#2c6fb5", x=.0, y=-.40, keluar=.075)
    b.lengan("#8e2f3c", manset="#efe9da", r=(.128, .112, .094, .088))
    return b


# ---------------------------------------------------------------- Bagas
def bagas():
    K = Kepala(.63, .49, .47, [(-1, 1.0), (-.4, 1.07), (.2, 1.0), (1, .90)], [(-1, 1), (0, 1.03), (1, .95)], -.16, n=2.9, p=3.1, moncong=.075, lm=.42, kurva=.11, bibir=.046, yH=.46)
    B = Badan([(0, .22), (.07, .36), (.17, .50), (.5, .56), (1, .58)], [(0, .18), (.12, .27), (.4, .35), (1, .37)])
    b = Boneka("bagas", K, B, "#d9602b", 11)
    j, rng, coklat = b.j, b.rng, rgb("#3b2015")
    b.wajah(mulut="#4a0d16", lidah="#e2596a", az=11.5, t=.56, r=.088, warna_kelopak=rgb("#b94a1d"), pupil=.50, keluar=-.05)
    hidung(j, K, .27, .098, b.kulit * .80, keluar=.45, bentuk=(1.28, .95, 1.05))
    b.alis(13.5, .86, .135, .042, "#3b2015", lengkung=.10, miring=-.035, bahan=BENANG)
    gigi(j, K, (-33, -20, -7, 6, 19, 32), tinggi=.085, lebar=.068, masuk=.06)
    P, N = K.muka(der(39), .30, .012)
    j.bola(P, .024, rgb("#6d2a12"), FLANEL, "kepala", a=7, b=10)
    kuping(j, K, 90, .22, .10, b.kulit * .95)
    kulit_rambut(j, K, coklat * .8, tepi((0, .93), (50, .90), (78, .66), (100, .35), (180, -.05)), a=8)
    for i in range(44):  # rambut klimis disisir ke belakang dengan jambul
        a = -66 + 132 * (i + .5) / 44
        tinggi = .13 * np.exp(-((a + 14) / 30) ** 2)
        helai(j, K, kutub(a, 55 + 9 * np.cos(der(a))), kutub(180 - a * .75, 8 + rng.uniform(-5, 5)), warna_acak(rng, coklat, .18), r=.036,
              keluar=(.03 + tinggi * .7, .075 + tinggi, .07 + tinggi * .3, .05, .04), n=12, lentur=(0, .12))
    B.kain(j, rgb("#f1ede2"))
    biru = rgb("#27375c")
    jas(j, B, biru, 40, .55, keluar=.03)
    kerah_jas(j, B, biru * 1.18, lebar=.17, buka=.24, bawah=-.62)
    kerah(j, B, rgb("#f6f2e8"), lebar=.19, tinggi=.11, buka=.055, keluar=.05)
    j.guntingan([(-.055, -.035), (.055, -.035), (.042, -.12), (-.042, -.12)], B.depan(.055), .05, rgb("#e7b52c"), FLANEL, "tanda", rapat=.035)
    j.guntingan([(-.04, -.115), (.04, -.115), (.098, -.58), (.012, -.70), (-.085, -.59)], B.depan(.05), .035, rgb("#e7b52c"), FLANEL, "tanda", rapat=.04)
    for k in range(5):  # garis dasi yang terlalu ramai
        y = -.19 - k * .095
        w = .046 + (-.115 - y) * .12
        j.guntingan([(-w, y - .03), (w, y + .035), (w + .004, y - .005), (-w - .004, y - .07)], B.depan(.082), .014, rgb("#c8322f"), FLANEL, "tanda", rapat=.04)
    b.lengan("#27375c", jenis=["biasa", "tunjuk"], manset="#f1ede2", bahu=(.47, -.25, .03), r=(.165, .14, .115, .108), La=.42, Lb=.38, s=1.16)
    return b


# ---------------------------------------------------------------- Rara
def rara():
    K = Kepala(.43, .56, .41, [(-1, .90), (-.5, 1.08), (0, 1.06), (.5, .94), (1, .86)], [(-1, .95), (-.2, 1.04), (1, .92)], -.46, n=2.06, p=2.05, moncong=.03, lm=.22, kurva=-.035, bibir=.026, yH=.45)
    B = Badan([(0, .19), (.1, .30), (.24, .43), (.6, .50), (1, .52)], [(0, .17), (.15, .25), (.4, .32), (1, .34)])
    b = Boneka("rara", K, B, "#7ba3c9", 5)
    j, rng, nila = b.j, b.rng, rgb("#283054")
    b.wajah(mulut="#3d1a3a", lidah="#c9678c", az=18, t=-.02, r=.112, warna_kelopak=rgb("#6488ae"), pupil=.56, keluar=-.22)
    hidung(j, K, -.24, .042, rgb("#5a80a8"), keluar=.35, bentuk=(1.1, .8, 1))
    b.alis(18, .38, .08, .018, "#283054", lengkung=.1, miring=.05)
    kulit_rambut(j, K, nila * .8, tepi((0, .70), (45, .55), (70, .1), (100, -.5), (180, -.75)))
    belah = busur(kutub(8, 52), kutub(180, 30), 60)
    for s in (-1, 1):
        for i in range(50):
            f = (i + rng.random() * .6) / 50
            az = s * (42 + 136 * f)
            d = kutub(az, 0)
            helai(j, K, belah[int(f * 44) + 1], kutub(az, -10 + rng.uniform(-3, 3)), warna_acak(rng, nila, .22), r=.026, keluar=(.016, .05 + .018 * (i % 2), .05 + .014 * (i % 2)),
                  gantung=.50 + .05 * np.sin(i * 1.9), tarik=(-d[0] * .03, 0, .05 * d[2]), m=7, lentur=(0, 1))
    for i in range(34):  # poni panjang menutupi satu mata penuh dan separuh mata lainnya
        f = i / 33
        lat = np.interp(f, [0, .45, .62, 1], [-16, -13, 9, 20]) + 3 * np.sin(i * 1.7)
        helai(j, K, kutub(8 + 6 * (f - .5), 66), kutub(-44 + 78 * f, lat), warna_acak(rng, nila, .22), r=.026, keluar=(.03, .062, .105 if f < .6 else .07),
              gantung=.05 if f < .6 else .02, n=10, m=3, lentur=(0, .7))
    krem, marun = rgb("#e9dcc0"), "#b4552f"
    B.kain(j, krem)
    for y in (-.50, -.68, -.86):
        u = (B.yatas - y) / B.tinggi
        B.kain(j, rgb(marun), u - .032, u + .032, .012, FLANEL, baris=4)
    gulungan(j, .235, .035, 3, .055, .048, krem)
    tanda_peserta(j, B, "#2c6fb5", x=.02, y=-.33, keluar=.05)
    b.lengan("#e9dcc0", jenis="kuncup", manset="#e0d1b2", r=(.145, .14, .135, .125), La=.38, Lb=.36, lebih=.06, garis=(marun, (.34, .62, .82)), s=.85)
    return b


# ---------------------------------------------------------------- Dito
def dito():
    K = Kepala(.365, .69, .38, [(-1, 1.0), (-.62, 1.12), (-.1, .99), (.4, .90), (1, .98)], [(-1, 1), (-.4, 1.06), (.4, .96), (1, 1)], -.44, n=2.3, p=2.5, moncong=.06, lm=.22, kurva=.085, bibir=.034, yH=.60)
    B = Badan([(0, .15), (.1, .25), (.22, .38), (.6, .43), (1, .46)], [(0, .14), (.15, .22), (.4, .28), (1, .3)])
    b = Boneka("dito", K, B, "#dfae35", 3)
    j, rng, ikal = b.j, b.rng, rgb("#5a3019")
    b.wajah(az=29, t=.20, r=.108, warna_kelopak=rgb("#bd8c22"), pupil=.46, keluar=-.12)
    P, N = K.muka(0, .06)  # hidung panjang menggantung
    b.hidung_pahat([telur(P + [0, .02, .02], (.05, .07, .05)), telur(P + [0, -.06, .055], (.062, .07, .062)), telur(P + [0, -.135, .082], (.082, .078, .078))])
    b.alis(29, .47, .085, .027, "#5a3019", lengkung=.28, miring=.02)
    gigi(j, K, (-9.5, 9.5), tinggi=.085, lebar=.058, masuk=.045)
    kuping(j, K, 92, -.02, .085, b.kulit * .95)
    kulit_rambut(j, K, ikal * .7, tepi((0, .76), (55, .70), (85, .30), (120, .0), (180, -.2)), a=8)
    for i in range(96):  # rambut ikal: pegas benang
        a, lat = i * 137.508 % 360 - 180, np.degrees(np.arcsin(np.interp(i / 95, [0, 1], [.99, .34])))
        if abs(a) < 62 and lat < 45:
            continue
        P, R = b.tempat(a, lat)
        q = np.linspace(0, 1, 15)
        l, w = rng.uniform(.10, .19), rng.uniform(.034, .05)
        x = np.stack([w * np.cos(q * 13 + i) * (.55 + .45 * q), w * np.sin(q * 13 + i) * (.55 + .45 * q) - .05 * q**2, q * l], 1)
        j.tabung(x @ R.T + P, .0185, warna_acak(rng, ikal, .25), BENANG, "kepala", sisi=5, lentur=q * .5)
    hijau = rgb("#2e8a80")
    B.kain(j, hijau)
    th = np.linspace(0, TAU, 34, endpoint=False)  # tudung di leher
    p = np.stack([np.sin(th) * .27, .015 - .07 * np.cos(th), np.cos(th) * .235 - .01], 1)
    j.tabung(np.concatenate([p, p[:2]]), np.interp(np.cos(np.r_[th, th[:2]]), [-1, 1], [.125, .062]), hijau * 1.06, KAIN, "badan", sisi=10, ujung=False, putaran=1.6)
    f = B.depan(.02)
    for t in (-1, 1):  # tali tudung
        q = np.array([(t * .07, -.03), (t * .085, -.16), (t * .075, -.30 - .05 * (t > 0))])
        j.tabung(f(q[:, 0], q[:, 1])[0] + [0, 0, .03], .014, rgb("#efe9da"), BENANG, "tanda", sisi=6, lentur=[0, .5, 1])
    j.guntingan([(-.22, -.62), (.22, -.62), (.27, -.95), (-.27, -.95)], B.depan(.012), .03, hijau * .9, KAIN, "badan", rapat=.06, jahit=dict(warna=rgb("#efe9da"), jarak=.075))
    th = np.linspace(der(38), der(322), 26)  # headphone melingkari leher
    j.tabung(np.stack([np.sin(th) * .335, -.02 - .10 * np.cos(th), np.cos(th) * .30 + .02], 1), .026, rgb("#e8e4da"), PLASTIK, "headphone", sisi=8)
    for t in (-1, 1):
        c, R = np.array([t * .245, -.115, .285]), rot("y", t * 30) @ rot("x", 18)
        j.bola(c, 1, rgb("#d4472f"), PLASTIK, "headphone", a=10, b=18, skala=(.098, .108, .046), putar=R)
        j.bola(c - R @ [0, 0, .035], 1, rgb("#2b2b30"), FLANEL, "headphone", a=10, b=18, skala=(.103, .113, .045), putar=R)
    b.sendi({"headphone": (0, .0, 0)}, "badan")
    b.lengan("#2e8a80", manset="#26756d", r=(.13, .118, .108, .096))
    return b


# ---------------------------------------------------------------- Vina
def vina():
    K = Kepala(.50, .56, .43, [(-1, 1.16), (-.72, 1.12), (-.25, .95), (.3, .74), (.8, .64), (1, .6)], [(-1, 1.02), (-.4, 1.04), (.3, .88), (1, .74)], -.45, n=2.25, p=2.7, moncong=.035, lm=.22, kurva=-.06, bibir=.028, yH=.47)
    B = Badan([(0, .16), (.09, .24), (.2, .35), (.5, .39), (1, .43)], [(0, .15), (.14, .2), (.35, .26), (1, .28)])
    b = Boneka("vina", K, B, "#7fa850", 9)
    j, rng, ungu = b.j, b.rng, rgb("#56306f")
    c = b.wajah(mulut="#43102a", az=19.5, t=.13, r=.098, warna_kelopak=rgb("#b26bb8"), pupil=.44, keluar=-.12)
    P, N = K.muka(0, -.10)
    b.hidung_pahat([telur(P + [0, .05, .0], (.03, .07, .035)), telur(P + [0, -.01, .045], (.036, .04, .07)), telur(P + [0, -.02, .10], (.026, .024, .04))], voxel=.011, ulang=8)
    b.alis(20, .52, .10, .021, "#56306f", lengkung=.18, miring=-.045)
    merah = rgb("#c22a68")
    for k, v in c.items():
        bingkai(j, v + [0, -.006, .10], .128, .108, .085, .0165, "#c22a68", R=rot("y", -9 if k == "ki" else 9))
    a, e = c["ki"] + [.118, .01, .105], c["ka"] + [-.118, .01, .105]
    j.tabung([a, (a + e) / 2 + [0, .028, .02], e], .0145, merah, PLASTIK, "kacamata", sisi=8)
    for s, v in ((-1, c["ki"]), (1, c["ka"])):
        j.tabung([v + [s * .165, .075, .06], v + [s * .20, .07, -.12], v + [s * .16, .05, -.40]], .0125, merah, PLASTIK, "kacamata", sisi=6)
    b.sendi({"kacamata": (c["ki"] + c["ka"]) / 2})
    kulit_rambut(j, K, ungu * .8, tepi((0, .68), (45, .60), (70, .25), (95, -.2), (180, -.5)))
    puncak = kutub(170, 72)
    for i in range(86):  # rambut ditarik ketat ke cepol
        a = -180 + 360 * i / 86
        t0 = np.interp(abs(a), [0, 45, 70, 95, 180], [46, 40, 16, -10, -28])
        helai(j, K, kutub(a, t0 + rng.uniform(-1.5, 1.5)), puncak, warna_acak(rng, ungu, .2), r=.024, keluar=(.014, .034, .06), n=9, tirus=1)
    P, N = arah(K, puncak, .13)
    for i in range(16):  # cepol: gulungan benang
        R = rot("y", i * 23) @ rot("x", i * 37) @ rot("z", i * 61)
        th = np.linspace(0, TAU, 15)
        q = np.stack([np.cos(th) * .135, np.sin(th) * .135, .035 * np.sin(th * 2 + i)], 1) * (1 - .015 * (i % 5))
        j.tabung(q @ R.T * [1.06, .9, 1.06] + P, .031, warna_acak(rng, ungu, .2), BENANG, "jambul", sisi=6, ujung=False)
    j.bola(P, .115, ungu * .5, FLANEL, "jambul", a=8, b=12)
    d = satuan(np.array([.9, .42, .25]))
    j.tabung([P - d * .24, P + d * .25], .0135, rgb("#e2b33a"), PLASTIK, "jambul", sisi=6)
    b.sendi({"jambul": P - [0, .10, 0]})
    for i in range(6):  # poni tipis yang tajam
        helai(j, K, kutub(20 - i * 2, 47), kutub(37 + i * 2.6, -1 - i * 3), warna_acak(rng, ungu, .2), r=.023, keluar=(.03, .062, .05), gantung=.07, m=3, lentur=(0, .8))
    hitam = rgb("#2c2b33")
    B.kain(j, hitam)
    gulungan(j, .20, .03, 3, .05, .036, hitam * 1.2, .012)
    for s in (-1, 1):  # anting segitiga
        P, _ = K.muka(der(s * 86), -.34, .03)
        n = "anting_" + ("ki" if s < 0 else "ka")

        def f(x, y, P=P, s=s):
            return np.stack([P[0] + s * .012 + x * .75, P[1] + y, P[2] + .03 - s * x * .5], -1), np.broadcast_to(satuan(np.array([s * .45, 0, .9])), np.shape(x) + (3,))
        j.tabung([P, P + [s * .012, -.05, .03]], .007, rgb("#d9b23c"), PLASTIK, n, sisi=5)
        j.guntingan([(0, -.045), (.075, -.185), (-.075, -.185)], f, .022, rgb("#e2b33a"), FLANEL, n, rapat=.04)
        b.sendi({n: P})
    tanda_peserta(j, B, "#2c6fb5", x=-.02, y=-.42, keluar=.03)
    b.lengan("#2c2b33", manset="#3b3a44", r=(.118, .10, .085, .078), jenis=["biasa", "tunjuk"], s=.94)
    return b


# ---------------------------------------------------------------- Nanda
def nanda():
    K = Kepala(.50, .475, .46, [(-1, .95), (-.2, 1.04), (.3, 1.0), (1, .95)], [(-1, 1), (1, 1)], -.20, n=2.02, p=2.0, moncong=.04, lm=.3, kurva=.12, bibir=.034, yH=.60)
    B = Badan([(0, .09), (.07, .13), (.13, .30), (.3, .37), (1, .42)], [(0, .09), (.08, .12), (.2, .22), (1, .28)], yatas=.22, tinggi=1.47)
    b = Boneka("nanda", K, B, "#dd8290", 13)
    j, rng, coklat = b.j, b.rng, rgb("#6f3f1f")
    b.wajah(mulut="#571020", az=20, t=.36, r=.092, warna_kelopak=rgb("#c2626f"), pupil=.60, keluar=-.1)
    hidung(j, K, .10, .064, b.kulit * .82, keluar=.5, bentuk=(.95, .95, 1.1))
    b.alis(21, .70, .075, .021, "#6f3f1f", lengkung=.45, miring=0)
    gigi(j, K, tuple(np.linspace(-36, 36, 8)), tinggi=.066, lebar=.044, masuk=.045)
    kuping(j, K, 88, .12, .155, b.kulit * .97, bentuk=(.36, 1, .8))
    kulit_rambut(j, K, coklat * .8, tepi((0, .82), (45, .74), (75, .42), (100, .18), (180, -.35)), a=9)
    belah = busur(kutub(34, 52), kutub(160, 40), 40)
    for s, n in ((-1, 60), (1, 26)):
        for i in range(n):
            f = (i + rng.random() * .5) / n
            az = (-64 - 112 * f) if s < 0 else (62 + 112 * f)
            lat = np.interp(abs(az), [62, 90, 180], [25, 12, -22]) + rng.uniform(-2, 2)
            helai(j, K, belah[int(f * 36) + 1], kutub(az, lat), warna_acak(rng, coklat, .2), r=.025, keluar=(.016, .052, .034), n=10, lentur=(0, .1))
    for i in range(18):
        f = i / 17
        helai(j, K, kutub(33 - 4 * f, 55 + 4 * f), kutub(-18 - 46 * f, 46 - 18 * f**2), warna_acak(rng, coklat, .2), r=.025, keluar=(.03, .075, .045), n=9, lentur=(0, .15))
    P, _ = arah(K, kutub(160, 70), .02)
    for i in range(6):  # jambul yang selalu berdiri
        a, q = i * 1.05, np.linspace(0, 1, 7)[:, None]
        j.tabung(P + np.array([np.cos(a) * .035, 0, np.sin(a) * .03]) * (1 + q * 1.5) + np.array([.02, .20, .03]) * q + np.array([.09, -.05, .02]) * q**3,
                 .019, warna_acak(rng, coklat, .2), BENANG, "jambul", sisi=5, lentur=(q * .9)[:, 0])
    b.sendi({"jambul": P})
    gulungan(j, .115, .13, 5, .035, .022, b.kulit * .88, 0, "kepala")  # leher pegas
    biru, tua = rgb("#8fb7d4"), rgb("#3f6f97")
    B.kain(j, biru)
    for t in np.linspace(-.8, .8, 6):  # motif kotak-kotak dari pita flanel
        y = np.linspace(.0, -1.2, 16)
        P, _ = B.depan(.006)(np.interp(y, [-1.2, -.2, 0], [1, .86, .5]) * t * .40, y)
        j.tabung(P, .011, tua, FLANEL, "badan", sisi=4, ujung=False, gepeng=.5)
    for y in (-.22, -.40, -.58, -.76, -.94):
        u = (B.yatas - y) / B.tinggi
        B.kain(j, tua, u - .0075, u + .0075, .010, FLANEL, baris=3)
    kerah(j, B, biru * 1.12, lebar=.125, tinggi=.06, buka=.05, keluar=.035)
    P, _ = B.depan(.06)(np.array([0.]), np.array([.02]))
    pita(j, P[0] + [0, 0, .02], np.eye(3), rgb("#cf3d2e"), .115, "dasi")
    b.sendi({"dasi": P[0]}, "badan")
    tanda_peserta(j, B, "#2c6fb5", x=.0, y=-.42, keluar=.03)
    b.lengan("#8fb7d4", manset="#a9cbe2", bahu=(.31, -.16, .02), r=(.112, .10, .09, .085))
    return b


# ---------------------------------------------------------------- Pak Zainul
def zainul():
    K = Kepala(.415, .645, .42, [(-1, .88), (-.62, 1.06), (-.15, 1.02), (.4, .98), (1, .92)], [(-1, 1), (-.5, 1.06), (.3, 1.0), (1, .95)], -.42, n=2.35, p=2.5, moncong=.055, lm=.24, kurva=.02, bibir=.032, yH=.56)
    B = Badan([(0, .17), (.09, .28), (.2, .42), (.5, .47), (1, .50)], [(0, .15), (.14, .23), (.4, .30), (1, .33)])
    b = Boneka("zainul", K, B, "#a9673a", 21)
    j, rng, hitam = b.j, b.rng, rgb("#1f1b1c")
    b.wajah(az=18.5, t=.17, r=.102, warna_kelopak=rgb("#8e5029"), pupil=.50, keluar=-.2)
    P, N = K.muka(0, -.04)
    b.hidung_pahat([telur(P + [0, .09, -.01], (.036, .12, .045)), telur(P + [0, -.02, .035], (.07, .062, .075)), telur(P + [-.06, -.035, .012], (.045, .04, .05)), telur(P + [.06, -.035, .012], (.045, .04, .05))], gelap=.88)
    for s, n in ((-1, "ki"), (1, "ka")):  # alis tebal berserabut
        c, _ = K.muka(der(s * 19), .47, .045)
        for i in range(15):
            u = (i / 14 - .5) * 2
            P, N = K.muka(der(s * 19 + u * 13), .45 + .045 * (1 - u * u) + rng.uniform(-.01, .01), .03)
            d = satuan(np.array([s * (.75 + .3 * rng.random()), .5 - .2 * u * s, .55]))
            j.tabung([P - d * .02, P + d * .045, P + d * .085 + [0, -.012, 0]], [.019, .018, .009], warna_acak(rng, hitam, .3), BENANG, "alis_" + n, sisi=5)
        b.sendi({"alis_" + n: c})
    kuping(j, K, 90, .02, .105, b.kulit * .95)
    kulit_rambut(j, K, hitam * .9, tepi((0, .72), (50, .66), (72, .36), (95, .12), (180, -.3)), a=10)
    for i in range(170):  # rambut pendek acak-acakan
        a, lat = i * 137.508 % 360 - 180, np.degrees(np.arcsin(np.interp(i / 169, [0, 1], [.995, -.1])))
        if lat < np.interp(abs(a), [0, 50, 72, 95, 180], [44, 39, 20, 7, -8]):
            continue
        P, R = b.tempat(a, lat)
        l, q = rng.uniform(.10, .17), np.linspace(0, 1, 6)[:, None]
        g = R @ np.array([rng.uniform(-.8, .8), rng.uniform(-.2, .9), 0])
        j.tabung(P + R[:, 2] * q * l * .75 + g * q**1.5 * l * .9 + np.array([0, -.02, 0]) * q**2, .024 * np.array([1, 1.05, 1, .9, .75, .5]), warna_acak(rng, hitam, .35), BENANG, "kepala", sisi=5, lentur=(q * .25)[:, 0])
    P, _ = arah(K, kutub(-150, 74), .02)
    for i in range(5):
        q = np.linspace(0, 1, 7)[:, None]
        j.tabung(P + np.array([np.cos(i) * .03, 0, np.sin(i) * .03]) + np.array([-.03, .22, 0]) * q + np.array([-.10, -.03, .04]) * q**3, .02, warna_acak(rng, hitam, .3), BENANG, "jambul", sisi=5, lentur=(q * .8)[:, 0])
    b.sendi({"jambul": P})
    kumis(j, K, rng, rgb("#3a2a22"), 34, .024, 34, .15)
    P, _ = K.muka(0, K.tm + .16, .05)
    b.sendi({"kumis": P})
    batik = rgb("#6b3f22")
    B.kain(j, batik, bahan=MOTIF, uvs=2.2)
    jas(j, B, batik, 24, .2, keluar=.012, bahan=MOTIF, sisa=.6)
    kerah(j, B, rgb("#7a4a2a"), lebar=.16, tinggi=.10, buka=.05, keluar=.035)
    kancing(j, B, [(0, -.26), (0, -.42), (0, -.58), (0, -.74)], "#e8d9b0", r=.021, keluar=.03)
    j.guntingan([(.13, -.36), (.31, -.36), (.31, -.53), (.22, -.58), (.13, -.53)], B.depan(.02), .022, batik * 1.1, MOTIF, "badan", rapat=.05, uvskala=1.6)
    j.tabung([B.depan(.05)(np.array([.19]), np.array([-.40]))[0][0], B.depan(.07)(np.array([.185]), np.array([-.29]))[0][0]], .014, rgb("#2a4f9a"), PLASTIK, "badan", sisi=6)
    tanda_peserta(j, B, "#b03a2e", x=-.06, y=-.44, keluar=.05)
    b.lengan("#6b3f22", manset="#5a341c", bahu=(.39, -.27, .03), bahan=MOTIF, putaran=1.1)
    return b


SEMUA = dict(suci=suci, bagas=bagas, rara=rara, dito=dito, vina=vina, nanda=nanda, zainul=zainul)
