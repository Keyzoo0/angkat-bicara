"""Alat bentuk: permukaan, tabung benang, guntingan flanel. Koordinat: x kanan, y atas, z ke arah penonton.
Author : Zainul - Engineer PT. Elmecon Multikencana"""
import numpy as np

# jenis bahan, dibaca lagi oleh shader di game
FLANEL, KAIN, BENANG, MATA, MULUT, PLASTIK, MOTIF = range(7)


def rgb(h):
    """'#rrggbb' ke warna linear."""
    h = h.lstrip("#")
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def halus(titik, t):
    """Kurva mulus (Catmull-Rom) lewat titik kendali [(t, nilai...)], dipakai untuk siluet."""
    p = np.array(titik, float)
    x, y = p[:, 0], p[:, 1:]
    t = np.clip(np.asarray(t, float), x[0], x[-1])
    i = np.clip(np.searchsorted(x, t, side="right") - 1, 0, len(x) - 2)
    m = np.gradient(y, x, axis=0)
    h = (x[i + 1] - x[i])
    u = (t - x[i]) / h
    h00, h10, h01, h11 = 2 * u**3 - 3 * u**2 + 1, u**3 - 2 * u**2 + u, -2 * u**3 + 3 * u**2, u**3 - u**2
    e = [..., None]
    return (h00[..., None] * y[i] + (h10 * h)[..., None] * m[i] + h01[..., None] * y[i + 1] + (h11 * h)[..., None] * m[i + 1]).squeeze(-1) if y.shape[1] == 1 else \
        h00[..., None] * y[i] + (h10 * h)[..., None] * m[i] + h01[..., None] * y[i + 1] + (h11 * h)[..., None] * m[i + 1]


def satuan(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Jaring:
    """Kumpulan segitiga dengan warna, bahan, uv, dan tulang per titik."""

    def __init__(s):
        s.bagian = []

    def tambah(s, v, n, uv, f, warna, bahan, tulang, lentur=0.):
        """tulang: satu nama, atau (nama A, nama B, bobot B per titik). lentur: 0 kaku sampai 1 ikut berayun."""
        v = np.asarray(v, float).reshape(-1, 3)
        k = len(v)
        w = np.broadcast_to(np.asarray(warna, float), (k, 3)).copy()
        A, B, q = (tulang, tulang, 0.) if isinstance(tulang, str) else tulang
        luas = lambda x: np.array([x] * k if isinstance(x, str) else list(x), object)
        s.bagian.append(dict(v=v, n=satuan(np.asarray(n, float).reshape(-1, 3)), uv=np.asarray(uv, float).reshape(-1, 2), f=np.asarray(f, int).reshape(-1, 3),
                             w=w, b=np.full(k, bahan, float), A=luas(A), B=luas(B), q=np.broadcast_to(np.asarray(q, float).ravel(), (k,)).copy(),
                             l=np.broadcast_to(np.asarray(lentur, float).ravel(), (k,)).copy()))

    def kisi(s, P, warna, bahan, tulang, uv=None, tutup=False, balik=False, lentur=0.):
        """Kisi A x B x 3. tutup=True: kolom terakhir bertemu kolom pertama."""
        P = np.asarray(P, float)
        A, B = P.shape[:2]
        if tutup:
            P = np.concatenate([P, P[:, :1]], 1)
            B += 1
        i = np.arange(A * B).reshape(A, B)
        a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
        f = np.concatenate([np.stack([a, d, c], 1), np.stack([a, c, b], 1)])
        if balik:
            f = f[:, ::-1]
        v = P.reshape(-1, 3)
        nf = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        n = np.zeros_like(v)
        for k in range(3):
            np.add.at(n, f[:, k], nf)
        N = n.reshape(A, B, 3)
        if tutup:
            N[:, 0] = N[:, -1] = N[:, 0] + N[:, -1]
        for r in (0, A - 1):  # ujung yang menguncup menjadi satu titik
            if np.ptp(P[r], axis=0).max() < 1e-6:
                N[r] = N[r].sum(0)
        luas = np.linalg.norm(nf, axis=1) > 1e-12
        if uv is None:
            u, w = np.meshgrid(np.linspace(0, 1, B), np.linspace(0, 1, A))
            uv = np.stack([u, w], -1)
        elif tutup and np.asarray(uv).shape[1] == B - 1:
            uv = np.concatenate([uv, uv[:, :1]], 1)
        warna = np.asarray(warna, float)
        if warna.ndim == 3 and tutup and warna.shape[1] == B - 1:
            warna = np.concatenate([warna, warna[:, :1]], 1)
        if warna.ndim == 3:
            warna = np.broadcast_to(warna, (A, B, 3))
        if not isinstance(tulang, str):  # satu keterangan tulang per baris
            tulang = (np.repeat(np.array(tulang[0], object), B), np.repeat(np.array(tulang[1], object), B), np.repeat(np.asarray(tulang[2], float), B))
        lentur = np.repeat(np.asarray(lentur, float), B) if np.ndim(lentur) else lentur
        s.tambah(v, N, uv, f[luas], warna.reshape(-1, 3) if warna.ndim == 3 else warna, bahan, tulang, lentur)

    def bola(s, c, r, warna, bahan, tulang, a=14, b=20, dari=0., sampai=np.pi, putar=None, skala=(1, 1, 1)):
        """Bola atau tempurung bola; kutubnya menghadap penonton (+z) supaya pupil dan kelopak rapi."""
        ph = np.linspace(dari, sampai, a)[:, None]
        th = np.linspace(0, 2 * np.pi, b, endpoint=False)[None]
        P = np.stack([np.sin(ph) * np.cos(th), np.sin(ph) * np.sin(th), np.cos(ph) * np.ones_like(th)], -1) * np.asarray(skala) * r
        if putar is not None:
            P = P @ np.asarray(putar).T
        uv = np.stack([np.broadcast_to(th / (2 * np.pi) * 4, P.shape[:2]), np.broadcast_to(ph / np.pi * 2, P.shape[:2])], -1)
        s.kisi(P + np.asarray(c, float), warna, bahan, tulang, uv=uv, tutup=True)

    def tabung(s, titik, r, warna, bahan, tulang, sisi=7, ujung=True, gepeng=1., putaran=1., lentur=0.):
        """Tabung di sepanjang titik-titik; r boleh satu angka atau daftar per titik."""
        p = np.asarray(titik, float)
        n = len(p)
        r = np.broadcast_to(np.asarray(r, float), (n,)).copy()
        lentur = np.broadcast_to(np.asarray(lentur, float), (n,))
        T = satuan(np.gradient(p, axis=0))
        acu = np.array([0, 1, 0.]) if abs(T[0][1]) < .9 else np.array([1., 0, 0])
        N = [satuan(np.cross(acu, T[0]))]
        for i in range(1, n):  # rangka yang tidak terpuntir
            v = N[-1] - T[i] * np.dot(N[-1], T[i])
            N.append(satuan(v))
        N = np.array(N)
        B = np.cross(T, N)
        if ujung:  # ujung membulat
            e = r[0] * .75, r[-1] * .75
            p = np.concatenate([[p[0] - T[0] * e[0], p[0] - T[0] * e[0] * .55], p, [p[-1] + T[-1] * e[1] * .55, p[-1] + T[-1] * e[1]]])
            r = np.concatenate([[1e-7, r[0] * .68], r, [r[-1] * .68, 1e-7]])
            ulang = lambda q: np.concatenate([q[:1], q[:1], q, q[-1:], q[-1:]])
            N, B, lentur = ulang(N), ulang(B), ulang(lentur)
            if not isinstance(tulang, str):
                tulang = tuple(ulang(np.array(q, object)) for q in tulang)
        th = np.linspace(0, 2 * np.pi, sisi, endpoint=False)
        P = p[:, None] + r[:, None, None] * (np.cos(th)[None, :, None] * N[:, None] + gepeng * np.sin(th)[None, :, None] * B[:, None])
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        uv = np.stack(np.broadcast_arrays(th[None] / (2 * np.pi), (L * putaran)[:, None]), -1)
        s.kisi(P, warna, bahan, tulang, uv=uv, tutup=True, balik=True, lentur=lentur)

    # ---------- guntingan flanel yang ditempel di badan ----------
    def guntingan(s, garis, muka, tebal, warna, bahan, tulang, rapat=.05, jahit=None, uvskala=1.):
        """garis: poligon 2D (x, y) searah apa saja. muka(x, y) -> (titik, normal) permukaan tempat menempel."""
        g = np.asarray(garis, float)
        if np.sum(g[:, 0] * np.roll(g[:, 1], -1) - np.roll(g[:, 0], -1) * g[:, 1]) < 0:
            g = g[::-1]
        tepi = []
        for a, b in zip(g, np.roll(g, -1, 0)):
            k = max(1, int(np.ceil(np.linalg.norm(b - a) / rapat)))
            tepi += [a + (b - a) * i / k for i in range(k)]
        tepi = np.array(tepi)
        lo, hi = g.min(0), g.max(0)
        xs, ys = np.arange(lo[0] + rapat / 2, hi[0], rapat), np.arange(lo[1] + rapat / 2, hi[1], rapat)
        isi = np.array([(x, y) for y in ys for x in xs]).reshape(-1, 2)
        if len(isi):
            isi = isi[_dalam(isi, g) & (np.min(np.linalg.norm(isi[:, None] - tepi[None], axis=-1), 1) > rapat * .45)]
        p2 = np.concatenate([tepi, isi]) if len(isi) else tepi
        f = _delaunay(p2)
        f = f[_dalam(p2[f].mean(1), g)]
        T, N = muka(p2[:, 0], p2[:, 1])
        atas = T + N * tebal
        k = len(tepi)
        s.tambah(atas, N, p2 * uvskala, f, warna, bahan, tulang)
        # dinding tepi yang agak melengkung supaya terlihat tebal
        i = np.arange(k)
        j = (i + 1) % k
        d = tepi[j] - tepi[i - 1]
        luar2 = satuan(np.stack([d[:, 1], -d[:, 0]], 1))
        eps = 1e-3
        Tx, _ = muka(tepi[:, 0] + luar2[:, 0] * eps, tepi[:, 1] + luar2[:, 1] * eps)
        L = satuan(Tx - T[:k])
        tengah = T[:k] + N[:k] * tebal * .45 + L * tebal * .35
        bawah = T[:k] - N[:k] * tebal * .2 + L * tebal * .2
        P = np.stack([atas[:k], tengah, bawah])
        uv = np.stack([np.concatenate([tepi] * 3).reshape(3, k, 2)[..., 0], np.concatenate([tepi] * 3).reshape(3, k, 2)[..., 1]], -1) * uvskala
        s.kisi(P, np.asarray(warna) * .92, bahan, tulang, uv=uv, tutup=True, balik=False)
        if jahit is not None:  # jahitan jelujur di sepanjang tepi
            s.jelujur(tepi - luar2 * jahit.get("masuk", .028), muka, tebal, jahit["warna"], tulang, jahit.get("r", .006), jahit.get("jarak", .07))

    def jelujur(s, garis, muka, tebal, warna, tulang, r=.006, jarak=.07, tutup=True):
        g = np.asarray(garis, float)
        if tutup:
            g = np.concatenate([g, g[:1]])
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=1))])
        n = max(1, int(L[-1] / jarak))
        for a in (np.arange(n) + .2) * L[-1] / n:
            q = np.array([[np.interp(a + e * jarak * .55, L, g[:, 0]), np.interp(a + e * jarak * .55, L, g[:, 1])] for e in (0, .5, 1)])
            T, N = muka(q[:, 0], q[:, 1])
            s.tabung(T + N * (tebal + r * np.array([-.4, .7, -.4])[:, None]), r, warna, BENANG, tulang, sisi=4, ujung=False)

    def gabung(s):
        v = np.concatenate([b["v"] for b in s.bagian])
        o = np.cumsum([0] + [len(b["v"]) for b in s.bagian[:-1]])
        return dict(v=v, n=np.concatenate([b["n"] for b in s.bagian]), uv=np.concatenate([b["uv"] for b in s.bagian]), w=np.concatenate([b["w"] for b in s.bagian]),
                    b=np.concatenate([b["b"] for b in s.bagian]), f=np.concatenate([b["f"] + k for b, k in zip(s.bagian, o)]),
                    A=np.concatenate([b["A"] for b in s.bagian]), B=np.concatenate([b["B"] for b in s.bagian]),
                    q=np.concatenate([b["q"] for b in s.bagian]).astype(float), l=np.concatenate([b["l"] for b in s.bagian]))


def _dalam(p, g):
    """Titik di dalam poligon (aturan genap-ganjil)."""
    x, y = p[:, 0][:, None], p[:, 1][:, None]
    a, b = g[None], np.roll(g, -1, 0)[None]
    silang = (a[..., 1] > y) != (b[..., 1] > y)
    with np.errstate(divide="ignore", invalid="ignore"):
        xi = (b[..., 0] - a[..., 0]) * (y - a[..., 1]) / (b[..., 1] - a[..., 1]) + a[..., 0]
    return (np.sum(silang & (x < xi), 1) % 2) == 1


def _delaunay(p):
    from mathutils.geometry import delaunay_2d_cdt
    from mathutils import Vector
    _, _, f, *_ = delaunay_2d_cdt([Vector((float(x), float(y))) for x, y in p], [], [], 0, 1e-9)
    f = np.array([t for t in f if len(t) == 3], int)
    a = p[f]
    luas = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 2, 0] - a[:, 0, 0]) * (a[:, 1, 1] - a[:, 0, 1])
    f[luas < 0] = f[luas < 0][:, ::-1]
    return f


def rot(sumbu, sudut):
    """Matriks putar; sumbu 'x', 'y', atau 'z', sudut dalam derajat."""
    a = np.radians(sudut)
    c, k = np.cos(a), np.sin(a)
    return np.array({"x": [[1, 0, 0], [0, c, -k], [0, k, c]], "y": [[c, 0, k], [0, 1, 0], [-k, 0, c]], "z": [[c, -k, 0], [k, c, 0], [0, 0, 1]]}[sumbu])
