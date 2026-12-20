"""Mengekspor boneka ke game: bayangan lembut dihitung Cycles, lalu semuanya dikemas ke berkas biner kecil.
Pakai: python ekspor.py folder_keluaran nama...
Author : Zainul - Engineer PT. Elmecon Multikencana"""
import gzip
import json
import os
import sys
import time

import bpy
import numpy as np
from jaring import FLANEL, KAIN, MOTIF, MULUT, rot
from para import SEMUA
from potret import jadi_mesh


def matriks(tulang, putar, geser=None):
    """Matriks tiap tulang dari putaran lokal di sendinya."""
    M = {}
    for n, (induk, p) in tulang.items():
        p = np.asarray(p, float)
        R = putar.get(n, np.eye(3))
        L = np.eye(4)
        L[:3, :3], L[:3, 3] = R, p - R @ p + np.asarray((geser or {}).get(n, (0, 0, 0)), float)
        M[n] = M[induk] @ L if induk else L
    return M


def berpose(g, tulang, putar, geser=None):
    M = matriks(tulang, putar, geser)
    nama = {n: i for i, n in enumerate(tulang)}
    T = np.stack([M[n] for n in tulang])
    A, B = (np.array([nama[x] for x in g[k]]) for k in "AB")
    H = np.concatenate([g["v"], np.ones((len(g["v"]), 1))], 1)
    va, vb = np.einsum("nij,nj->ni", T[A], H)[:, :3], np.einsum("nij,nj->ni", T[B], H)[:, :3]
    return va * (1 - g["q"][:, None]) + vb * g["q"][:, None]


def rapikan(a, f, ulang=4):
    """Meratakan bayangan antartitik bertetangga supaya tidak bergerigi."""
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    n = np.maximum(np.bincount(e[:, 0], minlength=len(a)), 1)
    for _ in range(ulang):
        a = a * .4 + .6 * np.bincount(e[:, 0], a[e[:, 1]], minlength=len(a)) / n
    return a


def bayangan(g, tulang, sampel=64):
    """Cahaya langit yang sampai ke tiap titik. Dua pose digabung: duduk biasa, lalu kepala terangkat dengan mulut terbuka."""
    buka = {"kelopak_ki": rot("x", -62), "kelopak_ka": rot("x", -62), "lengan_ki": rot("z", -38) @ rot("x", -12), "lengan_ka": rot("z", 38) @ rot("x", -12)}
    biasa = panggang(g, berpose(g, tulang, buka), sampel)
    naik = panggang(g, berpose(g, tulang, buka | {"rahang": rot("x", 24)}, {"kepala": (0, .34, .04)}), sampel)
    kepala = turunan(tulang, "kepala")
    di = np.array([x in kepala for x in g["A"]])
    a = np.where(di, naik * .80 + biasa * .20, biasa)
    a = np.where(g["b"] == MULUT, naik, a)
    a = np.clip(rapikan(a, g["f"]), 0, 1)
    # kelopak dipanggang saat terbuka (tersembunyi di dalam kepala), jadi bayangannya tidak dipakai
    return np.where([x.startswith("kelopak") for x in g["A"]], np.maximum(a, .86), a)


def turunan(tulang, akar):
    k = {akar}
    for n, (induk, _) in tulang.items():
        if induk in k:
            k.add(n)
    return k


def panggang(g, v, sampel):
    h = dict(g, v=v, w=np.ones_like(g["w"]))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.max_bounces, s.cycles.diffuse_bounces = sampel, 3, 3
    s.world = bpy.data.worlds.new("langit")
    s.world.use_nodes = True
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
    ob = jadi_mesh(h, "a")
    ob.data.materials.clear()
    m = bpy.data.materials.new("putih")
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value, p.inputs["Roughness"].default_value, p.inputs["Specular IOR Level"].default_value = (.62, .62, .62, 1), 1, 0
    ob.data.materials.append(m)
    c = ob.data.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
    ob.data.color_attributes.active_color = c
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS")
    a = np.empty(len(g["v"]) * 4, np.float32)
    ob.data.color_attributes["ao"].data.foreach_get("color", a)
    return a.reshape(-1, 4)[:, 0]


def kemas(b, folder, sampel=64):
    g = b.j.gabung()
    ao = bayangan(g, b.tulang, sampel)
    nama = list(b.tulang)
    idx = {n: i for i, n in enumerate(nama)}
    v, n = g["v"], g["n"]
    skala = float(np.abs(v).max() * 1.001)
    nv = len(v)
    assert nv < 65536, (b.nama, nv)
    flanel = np.isin(g["b"][g["f"][:, 0]], (FLANEL, KAIN, MOTIF))
    f = np.concatenate([g["f"][flanel], g["f"][~flanel]]).astype(np.uint16)
    pos = np.zeros((nv, 4), np.int16)
    pos[:, :3] = np.round(v / skala * 32767)
    pos[:, 3] = np.round(np.clip(g["l"], 0, 1) * 32767)
    nor = np.zeros((nv, 4), np.int8)
    nor[:, :3] = np.round(n * 127)
    nor[:, 3] = g["b"]
    war = np.zeros((nv, 4), np.uint8)
    war[:, :3] = np.round(np.sqrt(np.clip(g["w"], 0, 1)) * 255)
    war[:, 3] = np.round(ao * 255)
    uv = np.clip(np.round(g["uv"] * 2048), -32768, 32767).astype(np.int16)
    tul = np.zeros((nv, 4), np.uint8)
    tul[:, 0] = [idx[x] for x in g["A"]]
    tul[:, 1] = [idx[x] for x in g["B"]]
    tul[:, 2] = np.round(np.clip(g["q"], 0, 1) * 255)
    kepala = json.dumps(dict(nama=b.nama, nv=nv, ni=int(f.size), nf=int(flanel.sum() * 3), skala=skala, K=dict(W=b.K.W, H=b.K.H, D=b.K.D, y0=b.K.y0, ym=b.K.ymulut),
                             tulang=[[n, idx[i] if i else -1, *[round(float(x), 5) for x in p]] for n, (i, p) in b.tulang.items()])).encode()
    kepala += b" " * (-(len(kepala) + 4) % 4)
    isi = np.uint32(len(kepala)).tobytes() + kepala + b"".join(a.tobytes() for a in (pos, nor, war, uv, tul, f))
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, b.nama + ".bin"), "wb") as o:
        o.write(gzip.compress(isi, 9, mtime=0))
    return nv, len(f), len(gzip.compress(isi, 9))


if __name__ == "__main__":
    folder = sys.argv[1]
    for q in sys.argv[2:]:
        t = time.time()
        nv, nf, kb = kemas(SEMUA[q](), folder)
        print(f"{q}: {nv} titik, {nf} segitiga, {kb / 1024:.0f} KB, {time.time() - t:.1f} dtk", flush=True)
