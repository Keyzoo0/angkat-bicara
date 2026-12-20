"""Para boneka tangan: bentuk kepala, mulut berengsel, mata, rambut benang, dan pakaian.
Author : Zainul - Engineer PT. Elmecon Multikencana"""
import numpy as np
from jaring import BENANG, FLANEL, KAIN, MATA, MOTIF, MULUT, PLASTIK, Jaring, halus, rgb, rot, satuan

TAU = 2 * np.pi
der = np.radians


class Kepala:
    """Busa berlapis flanel: siluetnya diatur titik kendali (t dari -1 dagu sampai 1 ubun-ubun)."""

    def __init__(s, W, H, D, lebar, tebal, mulut, n=2.3, p=2.2, moncong=0., lm=.3, kurva=0., bibir=.04, yH=None, ayun=None):
        s.W, s.H, s.D, s.lebar, s.tebal, s.tm, s.n, s.p = W, H, D, lebar, tebal, mulut, n, p
        s.moncong, s.lm, s.kurva, s.bibir = moncong, lm, kurva, bibir
        s.y0 = H * .9 if yH is None else yH
        s.ayun = ayun or [(-1, 0), (1, 0)]  # geser maju-mundur per ketinggian

    def titik(s, th, t):
        th, t = np.broadcast_arrays(np.asarray(th, float), np.asarray(t, float))
        r = np.maximum(1 - np.abs(t) ** s.p, 0) ** (1 / s.p)
        a, b = np.sin(th), np.cos(th)
        sx, sz = np.sign(a) * np.abs(a) ** (2 / s.n), np.sign(b) * np.abs(b) ** (2 / s.n)
        x = s.W * r * halus(s.lebar, t) * sx
        z = s.D * r * halus(s.tebal, t) * sz + halus(s.ayun, t) * s.D
        y = s.H * t
        z = z + s.moncong * np.exp(-((t - s.tm) / s.lm) ** 2) * np.clip(b, 0, 1) ** 1.5
        return s.lengkung(np.stack([x, y + s.y0, z], -1))

    def lengkung(s, P):
        """Garis mulut yang melengkung (senyum atau cemberut) tanpa merusak sisa kepala."""
        ym = s.y0 + s.H * s.tm
        d = s.kurva * (P[..., 0] / s.W) ** 2 * np.clip(P[..., 2] / s.D * 1.6 + .5, 0, 1) * np.exp(-((P[..., 1] - ym) / (.42 * s.H)) ** 2)
        P = P.copy()
        P[..., 1] += d
        return P

    def muka(s, th, t, keluar=0.):
        """Titik dan normal permukaan kepala."""
        e = 1e-3
        th, t = np.broadcast_arrays(np.asarray(th, float), np.asarray(t, float))
        P = s.titik(th, t)
        a = s.titik(th + e, t) - s.titik(th - e, t)
        b = s.titik(th, np.minimum(t + e, .9995)) - s.titik(th, np.maximum(t - e, -.9995))
        N = satuan(np.cross(a, b))
        return P + N * np.asarray(keluar)[..., None], N

    @property
    def ymulut(s):
        return s.y0 + s.H * s.tm

    def bangun(s, j, warna, warna_mulut, warna_lidah, seg=52):
        th = np.linspace(0, TAU, seg, endpoint=False)
        l, dt = s.bibir, s.bibir / s.H
        warna = np.asarray(warna)
        kx, kz = np.sin(th), np.cos(th)
        for atas in (True, False):
            tl = "kepala" if atas else "rahang"
            arah = 1 if atas else -1
            tepi = s.tm + arah * dt
            u = np.linspace(0, 1, 26 if atas else 14)
            tt = (1 - (1 - tepi) * u ** 1.0 * 1) if atas else (-1 + (tepi + 1) * u)
            tt = np.array([1 - (1 - tepi) * (1 - (1 - q) ** 1.6) for q in u]) if atas else np.array([-1 + (tepi + 1) * (1 - (1 - q) ** 1.6) for q in u])
            luar = s.titik(th[None], tt[:, None])
            if not atas:  # bagian belakang rahang terselip ke dalam supaya lipatannya tidak menganga
                k = 1 - .07 * np.clip((-np.cos(th) - .05) * 3, 0, 1)
                luar[..., 0] *= k
                luar[..., 2] *= k
            akhir = luar[-1]
            E = satuan(np.stack([kx / s.W, 0 * kx, kz / s.D], -1))
            bib = [akhir - E * l * (1 - np.cos(a)) - np.array([0, 1, 0]) * arah * l * np.sin(a) for a in np.linspace(0, np.pi / 2, 6)[1:]]
            P = np.concatenate([luar, np.array(bib)])
            uv = np.stack(np.broadcast_arrays(th[None] / TAU * 5, np.linspace(0, 2.2, len(P))[:, None]), -1)
            grad = np.linspace(1.03, .96, len(P))[:, None, None] if atas else np.linspace(.93, .98, len(P))[:, None, None]
            j.kisi(P, np.broadcast_to(warna * grad, P.shape), FLANEL, tl, uv=uv, tutup=True, balik=not atas)
            # langit-langit atau dasar mulut
            pusat = np.array([0, s.ymulut, -.1 * s.D])
            dalam = .16 * s.H if atas else .1 * s.H
            ring = []
            dasar = P[-1]
            for q in np.linspace(0, 1, 9):
                R = dasar + (pusat - dasar) * q
                R = R.copy()
                R[:, 1] += arah * dalam * (1 - (1 - q) ** 2)
                ring.append(R)
            ring = np.array(ring)
            gelap = np.clip(.30 + .70 * (ring[..., 2] - (-.5 * s.D)) / (1.35 * s.D), .12, 1)[..., None]
            j.kisi(ring, np.asarray(warna_mulut) * gelap, MULUT, tl, tutup=True, balik=not atas)
        # tengkuk: menutup celah rahang dari belakang
        tb = np.linspace(der(98), TAU - der(98), 26)
        P = s.titik(tb[None], np.linspace(-.97, s.tm + dt * 1.2, 10)[:, None])
        j.kisi(P, warna * .95, FLANEL, "kepala", balik=True, uv=np.stack(np.broadcast_arrays(tb[None] / TAU * 5, np.linspace(0, 1, 10)[:, None]), -1))
        # lidah flanel
        lw, lz = s.W * .42, s.D * .62
        g = np.linspace(-1, 1, 11)
        ph = np.linspace(0, np.pi, 7)
        L = []
        for q in np.linspace(0, 1, 9):
            rr = np.sqrt(max(1 - max(0, (q - .55) / .45) ** 2, 0)) if q > .55 else 1
            L.append([[lw * rr * np.cos(a), .035 * np.sin(a) * rr + .03 * q * 0, 0] for a in np.linspace(0, np.pi, 11)])
        L = np.array(L)
        q = np.linspace(0, 1, 9)[:, None]
        L[..., 2] = -s.D * .25 + q * lz * 1.35
        L[..., 1] += s.ymulut - .075 * s.H + .02 * np.sin(q * 3)
        L[..., 1] -= .02 * np.exp(-(L[..., 0] / .02) ** 2)
        gl = np.clip(.45 + q * .6, 0, 1)[..., None]
        j.kisi(L, np.asarray(warna_lidah) * gl, MULUT, "rahang", balik=True)


def mata(j, K, az, t, r, warna_kelopak, pupil=.52, warna_pupil="#15100f", keluar=-.25, putih="#fbf6ea", tinggi=1., tulang=None, dekat=0.):
    """Mata bola pingpong dengan pupil flanel dan kelopak yang bisa menutup. Mengembalikan pusat bola mata."""
    pusat = {}
    for sisi, tanda in (("ki", -1), ("ka", 1)):
        P, N = K.muka(der(tanda * az), t)
        c = P + N * r * keluar
        c[0] -= tanda * dekat
        c = np.array(c)
        pusat[sisi] = c
        sk = (1, tinggi, .86)
        j.bola(c, r, rgb(putih), MATA, "mata_" + sisi, a=12, b=22, sampai=np.pi * .62, skala=sk)
        j.bola(c, r * 1.012, rgb(warna_pupil), MATA, "mata_" + sisi, a=6, b=18, sampai=np.arcsin(min(pupil, .99)), skala=sk)
        # kilap kecil yang tetap menghadap lampu
        R = rot("x", -24) @ rot("y", 17)
        j.bola(c, r * 1.03, (1.6, 1.6, 1.6), MATA, "kepala", a=4, b=10, sampai=.15, putar=np.linalg.inv(R), skala=(1, 1, 1))
        # kelopak: setengah bola, terbuka = diputar ke belakang
        th = np.linspace(0, np.pi, 12)
        q = np.linspace(-np.pi / 2, np.pi / 2, 18)
        rk = r * 1.1
        Q = np.stack([rk * np.cos(th)[:, None] * np.ones_like(q)[None] * 1.0, rk * tinggi * np.sin(th)[:, None] * np.cos(q)[None], rk * .9 * np.sin(th)[:, None] * np.sin(q)[None]], -1)
        # hanya setengah atas-depan: sudut q dari 0 (depan) ke 90 (atas)
        q = np.linspace(der(-8), der(112), 12)
        Q = np.stack([rk * np.cos(th)[:, None] * np.ones_like(q)[None], rk * tinggi * np.sin(th)[:, None] * np.sin(q)[None], rk * .9 * np.sin(th)[:, None] * np.cos(q)[None]], -1)
        j.kisi(Q + c, np.asarray(warna_kelopak) * .93, FLANEL, "kelopak_" + sisi, balik=True)
        T = np.stack([rk * 1.005 * np.cos(th), rk * tinggi * np.sin(th) * np.sin(q[0]), rk * .905 * np.sin(th) * np.cos(q[0])], -1)
        j.tabung(T + c, r * .055, np.asarray(warna_kelopak) * .62, FLANEL, "kelopak_" + sisi, sisi=5, ujung=False)
    return pusat


def alis(j, K, az, t, panjang, tebal, warna, keluar=.05, lengkung=.12, miring=0., gepeng=.7, bahan=FLANEL):
    pusat = {}
    for sisi, tanda in (("ki", -1), ("ka", 1)):
        P, N = K.muka(der(tanda * az), t, keluar)
        u = np.linspace(-1, 1, 9)
        arah = np.array([1, 0, 0.]) - N * N[0]
        arah = satuan(arah)
        naik = np.cross(N, arah)
        q = P + arah * (u * panjang)[:, None] + naik * ((1 - u**2) * lengkung * panjang + tanda * u * miring)[:, None] - N * (u**2 * panjang * .18)[:, None]
        j.tabung(q, tebal * (1 - .45 * np.abs(u) ** 2.5), rgb(warna), bahan, "alis_" + sisi, sisi=8, gepeng=gepeng)
        pusat[sisi] = P
    return pusat


def hidung(j, K, t, ukuran, warna, keluar=.4, bentuk=(1, 1, 1), az=0., bahan=FLANEL):
    P, N = K.muka(der(az), t)
    c = P + N * ukuran * keluar
    j.bola(c, ukuran, warna, bahan, "kepala", a=12, b=16, skala=bentuk)
    return c


def kuping(j, K, az, t, ukuran, warna, bentuk=(.45, 1, .75)):
    for tanda in (-1, 1):
        P, N = K.muka(der(tanda * az), t)
        j.bola(P + N * ukuran * .25, ukuran, warna, FLANEL, "kepala", a=10, b=14, skala=bentuk)
        j.bola(P + N * ukuran * .3 + np.array([tanda * ukuran * .1, 0, ukuran * .34]), ukuran * .6, np.asarray(warna) * .8, FLANEL, "kepala", a=8, b=12, skala=bentuk)


def helai(K, az, t, keluar, n=11):
    """Jalur benang di permukaan kepala lewat titik kendali sudut, ketinggian, dan jarak keluar."""
    u = np.linspace(0, 1, n)
    k = np.linspace(0, 1, len(az))
    a, b, c = (halus(np.stack([k, np.asarray(q, float)], 1), u) if len(az) > 2 else np.interp(u, k, q) for q in (az, t, keluar))
    return K.muka(der(a), np.clip(b, -.995, .995), c)[0]


class Badan:
    """Badan kain dari leher sampai bawah meja."""

    def __init__(s, lebar, tebal, tinggi=1.35, n=2.5, yatas=.1):
        s.lebar, s.tebal, s.tinggi, s.n, s.yatas = lebar, tebal, tinggi, n, yatas

    def titik(s, th, u):
        th, u = np.broadcast_arrays(np.asarray(th, float), np.asarray(u, float))
        a, b = np.sin(th), np.cos(th)
        return np.stack([halus(s.lebar, u) * np.sign(a) * np.abs(a) ** (2 / s.n), s.yatas - u * s.tinggi, halus(s.tebal, u) * np.sign(b) * np.abs(b) ** (2 / s.n)], -1)

    def kain(s, j, warna, u0=0., u1=1., keluar=0., bahan=KAIN, seg=40, baris=18, th0=0., th1=TAU, uvs=1.6, tulang="badan"):
        tutup = abs(th1 - th0 - TAU) < 1e-6
        th = np.linspace(th0, th1, seg, endpoint=not tutup)
        u = np.linspace(u0, u1, baris)
        P = s.titik(th[None], u[:, None])
        if keluar:
            P = P + s.normal(th[None], u[:, None]) * keluar
        uv = np.stack(np.broadcast_arrays(th[None] / TAU * 4 * uvs, (u * s.tinggi)[:, None] * uvs), -1)
        j.kisi(P, warna, bahan, tulang, uv=uv, tutup=tutup, balik=False)

    def normal(s, th, u):
        e = 2e-3
        a = s.titik(th + e, u) - s.titik(th - e, u)
        b = s.titik(th, u + e) - s.titik(th, u - e)
        return satuan(np.cross(b, a))

    def depan(s, keluar=0.):
        """Fungsi tempel: koordinat (x, y) di dada ke permukaan badan."""
        def f(x, y):
            x, y = np.asarray(x, float), np.asarray(y, float)
            u = (s.yatas - y) / s.tinggi
            w, d = halus(s.lebar, u), halus(s.tebal, u)
            k = np.clip(np.abs(x) / np.maximum(w, 1e-6), 0, .985)
            z = d * (1 - k ** s.n) ** (1 / s.n)
            P = np.stack([x, y, z], -1)
            e = 1e-3
            def g(x, y):
                u = (s.yatas - y) / s.tinggi
                w, d = halus(s.lebar, u), halus(s.tebal, u)
                k = np.clip(np.abs(x) / np.maximum(w, 1e-6), 0, .985)
                return d * (1 - k ** s.n) ** (1 / s.n)
            N = satuan(np.stack([-(g(x + e, y) - g(x - e, y)) / (2 * e), -(g(x, y + e) - g(x, y - e)) / (2 * e), np.ones_like(z)], -1))
            return P + N * keluar, N
        return f


def kerah(j, B, warna, lebar=.2, tinggi=.15, buka=.1, keluar=.02, tulang="badan"):
    """Kerah kemeja dari dua potong flanel."""
    f = B.depan(keluar)
    y = B.yatas - .02
    for t in (-1, 1):
        g = [(t * .01, y - .04), (t * lebar, y + .03), (t * (lebar + .06), y - .08), (t * buka, y - tinggi - .07)]
        j.guntingan(g, f, .03, warna, KAIN, tulang, rapat=.04)


def kancing(j, B, titik, warna, r=.022, keluar=.03, tulang="badan"):
    f = B.depan(keluar)
    for x, y in titik:
        P, N = f(np.array([x]), np.array([y]))
        j.bola(P[0], r, rgb(warna), PLASTIK, tulang, a=7, b=12, skala=(1, 1, .45))


def tanda_peserta(j, B, nomor_warna="#1f5fae", x=.02, y=-.62, keluar=.06, tulang="tanda"):
    """Tali dan kartu nama peserta."""
    f = B.depan(keluar)
    for t in (-1, 1):
        q = np.array([(t * .2, B.yatas - .03), (t * .15, B.yatas - .2), (t * .07 + x * .6, y + .22), (x, y + .12)])
        P, N = f(q[:, 0], q[:, 1])
        u = np.linspace(0, 1, 12)
        P = np.stack([np.interp(u, np.linspace(0, 1, 4), P[:, i]) for i in range(3)], 1)
        j.tabung(P, .02, rgb(nomor_warna), KAIN, tulang, sisi=6, gepeng=.35)
    P, N = f(np.array([x]), np.array([y]))
    c = P[0] + np.array([0, 0, .015])
    w, h = .115, .085
    for dz, ww, hh, wr in ((0, w, h, "#f7f3e6"), (.004, w, .022, nomor_warna)):
        dy = 0 if dz == 0 else h - .022
        Q = np.array([[[-ww, hh + dy, dz], [ww, hh + dy, dz]], [[-ww, -hh + dy, dz], [ww, -hh + dy, dz]]]) + c
        j.kisi(Q, rgb(wr), PLASTIK, tulang, balik=False)
    for k in range(2):
        Q = np.array([[[-.075, .004, .006], [.075 - k * .04, .004, .006]], [[-.075, -.006, .006], [.075 - k * .04, -.006, .006]]]) + c + np.array([0, .012 - k * .035, 0])
        j.kisi(Q, rgb("#6a6a72"), PLASTIK, tulang, balik=False)
