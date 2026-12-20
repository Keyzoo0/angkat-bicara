"""Rambut benang, tangan, lengan, dan perlengkapan para boneka.
Author : Zainul - Engineer PT. Elmecon Multikencana"""
import bpy
import numpy as np
from jaring import BENANG, FLANEL, KAIN, MULUT, PLASTIK, rgb, rot, satuan
from tokoh import TAU, der


# ---------- memahat: beberapa bentuk disatukan jadi satu permukaan mulus ----------
def pahat(bentuk, voxel=.02, ulang=12, sisa=.5):
    """bentuk: daftar (titik, segitiga). Disatukan dengan voxel remesh lalu dihaluskan di Blender."""
    v, f, o = [], [], 0
    for a, b in bentuk:
        v.append(a)
        f.append(np.asarray(b) + o)
        o += len(a)
    me = bpy.data.meshes.new("pahat")
    me.from_pydata(np.concatenate(v).tolist(), [], np.concatenate(f).tolist())
    ob = bpy.data.objects.new("pahat", me)
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new("satu", "REMESH")
    m.mode, m.voxel_size = "VOXEL", voxel
    m = ob.modifiers.new("halus", "SMOOTH")
    m.factor, m.iterations = .5, ulang
    m = ob.modifiers.new("ringan", "DECIMATE")
    m.ratio = sisa
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    q = e.to_mesh()
    q.calc_loop_triangles()
    V = np.empty(len(q.vertices) * 3, np.float32)
    q.vertices.foreach_get("co", V)
    F = np.empty(len(q.loop_triangles) * 3, np.int32)
    q.loop_triangles.foreach_get("vertices", F)
    V, F = V.reshape(-1, 3).astype(float), F.reshape(-1, 3)
    e.to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return V, F


def normal(V, F):
    n = np.zeros_like(V)
    c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3):
        np.add.at(n, F[:, k], c)
    return satuan(n)


def telur(c, r, a=10, b=14, putar=None):
    """Elipsoid sebagai (titik, segitiga) untuk dipahat."""
    ph, th = np.linspace(0, np.pi, a), np.linspace(0, TAU, b, endpoint=False)
    P = np.stack([np.sin(ph)[:, None] * np.cos(th), np.cos(ph)[:, None] * np.ones_like(th), np.sin(ph)[:, None] * np.sin(th)], -1) * np.asarray(r, float)
    if putar is not None:
        P = P @ np.asarray(putar).T
    i = np.arange(a * b).reshape(a, b)
    j = np.roll(i, -1, 1)
    f = np.concatenate([np.stack([i[:-1], j[:-1], j[1:]], -1).reshape(-1, 3), np.stack([i[:-1], j[1:], i[1:]], -1).reshape(-1, 3)])
    return P.reshape(-1, 3) + np.asarray(c, float), f


def ruas(titik, r, b=12):
    """Rangkaian bola rapat di sepanjang garis: jari yang siap dipahat."""
    p = np.asarray(titik, float)
    r = np.broadcast_to(np.asarray(r, float), (len(p),))
    u = np.linspace(0, len(p) - 1, 4 * (len(p) - 1) + 1)
    q = np.stack([np.interp(u, np.arange(len(p)), p[:, k]) for k in range(3)], 1)
    return [telur(c, (s, s, s), 8, b) for c, s in zip(q, np.interp(u, np.arange(len(p)), r))]


BENTUK_TANGAN = {
    # arah jari terhadap lengan: (miring, panjang, tekuk); jempol terakhir
    "biasa": [(-20, .17, .02), (1, .19, .03), (22, .165, .02), (-74, .13, .03)],
    "tunjuk": [(-4, .24, .0), (12, .08, .07), (28, .075, .07), (-62, .10, .05)],
    "kuncup": [(-9, .13, .05), (4, .14, .06), (16, .12, .05), (-50, .11, .05)],
}


def tangan(j, pangkal, arah, sisi, warna, tulang, jenis="biasa", s=1., hadap=(0, 0, 1)):
    """Tangan empat jari. arah: ke ujung jari. sisi: -1 kiri, 1 kanan (jempol selalu ke tengah badan)."""
    y = satuan(np.asarray(arah, float))
    z = satuan(np.asarray(hadap, float) - y * np.dot(hadap, y))
    x = np.cross(y, z) * -sisi  # x positif menjauhi badan
    M = np.stack([x, y, z], 1)
    b = [telur((0, .085, 0), (.098, .115, .062)), telur((0, .0, 0), (.066, .07, .055))]
    for i, (m, l, t) in enumerate(BENTUK_TANGAN[jenis]):
        a = der(m)
        d = np.array([np.sin(a), np.cos(a), 0])
        o = np.array([np.sin(a) * .075, .10 + .035 * np.cos(a), 0]) if i < 3 else np.array([-.05, .055, .012])
        rr = (.041, .041, .038) if i < 3 else (.041, .043, .038)
        b += ruas([o, o + d * l * .55 + [0, 0, t * .35], o + d * l + [0, 0, t]], rr)
    V, F = pahat(b, .0135, 9, .42)
    V = V * s @ M.T + np.asarray(pangkal, float)
    N = normal(V, F)
    if np.linalg.det(M) < 0:
        F, N = F[:, ::-1], normal(V, F[:, ::-1])
    L = (V - pangkal) @ M
    j.tambah(V, N, np.stack([L[:, 0] * 1.8, L[:, 1] * 1.8 + L[:, 2]], 1), F, warna, FLANEL, tulang)


def lengan(j, sisi, warna, warna_kulit, bahu=(.37, -.27, .03), La=.40, Lb=.36, r=(.135, .118, .098, .1), jenis="biasa", manset=None, lebih=0., garis=None, s=1., bahan=KAIN, putaran=1.6):
    """Lengan baju dari bahu ke pergelangan dengan dua sendi, tangan, dan tongkat dalang. Mengembalikan letak sendi."""
    n = "ki" if sisi < 0 else "ka"
    A = np.array([sisi * bahu[0], bahu[1], bahu[2]])
    d1, d2 = satuan(np.array([sisi * .62, -.74, .26])), satuan(np.array([sisi * .36, -.80, .48]))
    S, W = A + d1 * La, A + d1 * La + d2 * Lb
    u = np.linspace(-.22, 1, 19)
    L = La + Lb
    P, T, R, warnaP = [], ([], [], []), [], []
    for k, q in enumerate(u):
        l = q * L
        p = A + d1 * l if l < La else S + d2 * (l - La)
        # sendi dibulatkan
        w = np.clip((l - La) / .16 + .5, 0, 1)
        w = w * w * (3 - 2 * w)
        if abs(l - La) < .08:
            p = A + d1 * min(l, La) + d2 * max(l - La, 0) - (d1 - d2) * .02 * (1 - abs(l - La) / .08)
        P.append(p)
        if l < La * .45:
            v = np.clip(l / (La * .45) * .9 + .12, 0, 1)
            T[0].append("badan"), T[1].append("lengan_" + n), T[2].append(v)
        else:
            T[0].append("lengan_" + n), T[1].append("siku_" + n), T[2].append(w)
        kerut = 1 + .035 * np.sin(q * 34) * np.exp(-((l - La) / .16) ** 2) + .02 * np.sin(q * 21)
        R.append(np.interp(q, [-.22, 0, .5, 1], r) * kerut)
    j.tabung(P, R, warna, bahan, T, sisi=14, ujung=False, putaran=putaran)
    if garis is not None:  # strip flanel melingkari lengan
        for q in garis[1]:
            l = q * L
            p = A + d1 * l if l < La else S + d2 * (l - La)
            d = d1 if l < La else d2
            rr = np.interp(q, [-.22, 0, .5, 1], r) * 1.03
            j.tabung([p - d * .022, p, p + d * .022], [rr, rr * 1.015, rr], rgb(garis[0]), FLANEL, ("lengan_" + n if l < La else "siku_" + n), sisi=14, ujung=False)
    ujung = W + d2 * lebih
    m = rgb(manset) if manset else np.asarray(warna) * .9
    j.tabung([W - d2 * .045, W - d2 * .02, ujung + d2 * .02, ujung + d2 * .04, ujung + d2 * .015], [r[3] * 1.0, r[3] * 1.1, r[3] * 1.12, r[3] * 1.0, r[3] * .7], m, KAIN, "siku_" + n, sisi=14, ujung=False, putaran=1.6)
    tangan(j, ujung + d2 * .0, d2, sisi, warna_kulit, "tangan_" + n, jenis, s, hadap=(sisi * -.15, .45, 1))
    # tongkat dalang yang biasa dipakai menggerakkan tangan boneka
    g = ujung + d2 * .07
    j.tabung([g, g + [0, -.7, -.03], g + [0, -1.5, -.06]], .011, rgb("#23211f"), PLASTIK, "tongkat_" + n, sisi=6, ujung=False)
    return {"lengan_" + n: A, "siku_" + n: S, "tangan_" + n: ujung, "tongkat_" + n: g}


# ---------- rambut dari helaian benang ----------
def arah(K, d, keluar=0.):
    """Titik di permukaan kepala ke arah d (bola satuan)."""
    d = satuan(np.asarray(d, float))
    return K.muka(np.arctan2(d[..., 0], d[..., 2]), np.clip(d[..., 1], -.993, .993), keluar)


def busur(a, b, n):
    a, b = satuan(np.asarray(a, float)), satuan(np.asarray(b, float))
    w = np.arccos(np.clip(np.dot(a, b), -1, 1))
    u = np.linspace(0, 1, n)[:, None]
    return (np.sin((1 - u) * w) * a + np.sin(u * w) * b) / max(np.sin(w), 1e-6)


def kutub(az, lat):
    """Arah dari sudut datar (0 depan, 90 kanan) dan ketinggian (derajat)."""
    a, l = der(az), der(lat)
    return np.array([np.sin(a) * np.cos(l), np.sin(l), np.cos(a) * np.cos(l)])


def helai(j, K, akar, ujung, warna, r=.027, keluar=(.02, .06, .05), gantung=0., tarik=(0, 0, 0), n=8, m=5, sisi=5, lentur=(.0, 1.), tulang="kepala", tirus=.75):
    """Satu benang: menempel mengikuti kepala dari akar ke ujung, lalu menggantung bebas."""
    u = np.linspace(0, 1, n)
    P, N = arah(K, busur(akar, ujung, n), np.interp(u, np.linspace(0, 1, len(keluar)), keluar))
    if gantung > 0:
        q = np.linspace(0, 1, m + 1)[1:, None]
        d = satuan(P[-1] - P[-2])
        jatuh = np.array([0, -1., 0])
        e = P[-1] + gantung * (q * jatuh + (d - jatuh) * (q - q**2 * .55) * .45) + np.asarray(tarik) * q**1.6
        P = np.concatenate([P, e])
    R = r * np.interp(np.linspace(0, 1, len(P)), [0, .15, .75, 1], [.8, 1, 1, tirus])
    L = np.linspace(0, 1, len(P))
    j.tabung(P, R, warna, BENANG, tulang, sisi=sisi, ujung=True, putaran=1., lentur=lentur[0] + (lentur[1] - lentur[0]) * L**1.7)


def kulit_rambut(j, K, warna, batas, keluar=.012, a=14, b=44):
    """Lapisan flanel di bawah benang supaya kulit kepala tidak terlihat. batas(az) = tepi bawah (t)."""
    az = np.linspace(-180, 180, b, endpoint=False)
    t0 = np.array([batas(q) for q in az])
    u = np.linspace(0, 1, a)[:, None] ** .8
    t = .995 - u * (.995 - t0[None])
    P, _ = K.muka(der(az)[None] * np.ones_like(u), t, keluar * np.minimum(1, (1 - u) * 6 + .15) * np.ones_like(t))
    j.kisi(P, warna, FLANEL, "kepala", tutup=True, uv=np.stack([np.broadcast_to(az / 70, t.shape), t * 1.2], -1))


def warna_acak(rng, warna, beda=.14):
    return np.asarray(warna) * (1 + (rng.random() - .5) * 2 * beda)


# ---------- perlengkapan ----------
def pita(j, pusat, R, warna, ukuran=.17, tulang="pita"):
    """Pita kain: dua simpul dan ikatan tengah."""
    b = []
    for t in (-1, 1):
        b += [telur((t * ukuran * .72, 0, 0), (ukuran * .62, ukuran * .56, ukuran * .24), 10, 16, rot("z", t * 12)),
              telur((t * ukuran * 1.05, 0, .0), (ukuran * .34, ukuran * .66, ukuran * .22), 10, 14, rot("z", t * 8))]
    V, F = pahat(b, ukuran * .07, 5, .5)
    # lekuk kain menuju ikatan
    k = np.abs(V[:, 0]) / ukuran
    V[:, 2] += .12 * ukuran * np.sin(V[:, 1] / ukuran * 9) * np.exp(-((k - .55) / .4) ** 2)
    V[:, 1] *= np.interp(k, [0, .35, .9, 1.6], [.34, .62, 1.0, 1.0])
    V = V @ R.T + pusat
    j.tambah(V, normal(V, F), V[:, :2] * 1.9, F, warna, FLANEL, tulang)
    V, F = pahat([telur((0, 0, 0), (ukuran * .24, ukuran * .34, ukuran * .27))], ukuran * .06, 3, .7)
    V = V @ R.T + pusat
    j.tambah(V, normal(V, F), V[:, :2] * 1.9, F, np.asarray(warna) * .86, FLANEL, tulang)


def bingkai(j, pusat, rx, ry, runcing, r, warna, tulang="kacamata", R=None):
    """Satu lensa kacamata dengan sudut atas luar yang bisa diruncingkan."""
    th = np.linspace(0, TAU, 25)
    s = 1 if pusat[0] >= 0 else -1
    x, y = rx * np.sign(np.cos(th)) * np.abs(np.cos(th)) ** .8, ry * np.sign(np.sin(th)) * np.abs(np.sin(th)) ** .8
    k = np.clip(np.cos(th - (der(38) if s > 0 else der(142))), 0, 1) ** 5
    P = np.stack([x + s * k * runcing, y + k * runcing * .8, -np.abs(x) * .12 - k * runcing * .3], -1)
    if R is not None:
        P = P @ np.asarray(R).T
    j.tabung(P + pusat, r, rgb(warna), PLASTIK, tulang, sisi=8, ujung=False)
    return P + pusat


def gigi(j, K, sudut, warna="#f4ecd8", tinggi=.06, lebar=.05, masuk=.045, atas=True, bahan=FLANEL):
    """Gigi flanel di balik bibir."""
    for a in sudut:
        P, N = K.muka(der(a), K.tm + (.5 if atas else -.5) * K.bibir / K.H, -masuk)
        c = P + np.array([0, (-.25 if atas else .25) * tinggi, 0])
        j.bola(c, 1, rgb(warna), bahan, "kepala" if atas else "rahang", a=8, b=12, skala=(lebar, tinggi, .022), putar=rot("y", a))


def kumis(j, K, rng, warna, n=26, r=.02, lebar=26, turun=.12, tulang="kumis", t=None, naik=0.):
    """Kumis tebal dari benang, tumbuh dari bawah hidung ke samping."""
    t = K.tm + .16 if t is None else t
    for i in range(n):
        s = -1 if i % 2 else 1
        u = (i // 2) / max(n // 2 - 1, 1)
        a0, a1 = s * (1.5 + 7 * u), s * (lebar * (.55 + .45 * u) + rng.uniform(-2, 2))
        P0, N0 = K.muka(der(a0), t + .02 * (1 - u), .045)
        P1, N1 = K.muka(der(a1), t - turun * (.5 + .5 * u) + naik * u + rng.uniform(-.02, .02), .05)
        q = np.linspace(0, 1, 7)[:, None]
        P = P0 * (1 - q) + P1 * q + (N0 + N1) * .5 * np.sin(q * np.pi) * .045
        j.tabung(P, r * np.interp(q[:, 0], [0, .3, 1], [.9, 1.1, .45]), warna_acak(rng, warna), BENANG, tulang, sisi=5)
