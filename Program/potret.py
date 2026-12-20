"""Memotret boneka dengan Cycles untuk memeriksa rancangan.
Pakai: python potret.py keluaran.png lebar sampel nama[@sudut]...
Author : Zainul - Engineer PT. Elmecon Multikencana"""
import sys
import time

import bpy
import numpy as np
from jaring import BENANG, FLANEL, KAIN, MATA, MOTIF, PLASTIK, rot
from mathutils import Vector
from para import SEMUA


def bz(v):
    """Sumbu y ke atas (boneka) menjadi z ke atas (Blender)."""
    return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)


def bahan(nama, jenis):
    m = bpy.data.materials.new(nama)
    m.use_nodes = True
    t = m.node_tree
    p = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")
    w = t.nodes.new("ShaderNodeVertexColor")
    w.layer_name = "warna"
    t.links.new(w.outputs[0], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = {MATA: .12, PLASTIK: .35}.get(jenis, .95)
    p.inputs["Specular IOR Level"].default_value = {MATA: .5, PLASTIK: .5}.get(jenis, .12)
    if jenis in (FLANEL, KAIN, BENANG, MOTIF):
        p.inputs["Sheen Weight"].default_value = .35
        n = t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 90 if jenis != BENANG else 160
        n.inputs["Detail"].default_value = 4
        b = t.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = .35
        b.inputs["Distance"].default_value = .012
        t.links.new(n.outputs[0], b.inputs["Height"])
        t.links.new(b.outputs[0], p.inputs["Normal"])
    return m


def bulu(g, rng, n, panjang=.026, hanya=(FLANEL, KAIN, MOTIF)):
    """Serat halus di permukaan flanel supaya tepinya lembut seperti kain sungguhan."""
    f = g["f"][np.isin(g["b"][g["f"][:, 0]], hanya)]
    a, b, c = (g["v"][f[:, k]] for k in range(3))
    luas = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    i = rng.choice(len(f), n, p=luas / luas.sum())
    u, v = rng.random(n), rng.random(n)
    s = u + v > 1
    u[s], v[s] = 1 - u[s], 1 - v[s]
    bar = np.stack([1 - u - v, u, v], 1)[..., None]
    P, N, W = (np.sum(g[q][f[i]] * bar, 1) for q in ("v", "n", "w"))
    d = N + rng.normal(0, .75, N.shape)
    L = panjang * rng.uniform(.3, 1, n)[:, None]
    return np.stack([P, P + d * L * .5, P + d * L + rng.normal(0, .3, N.shape) * L], 1), W


def jadi_mesh(g, nama):
    """Jaring gabungan menjadi objek Blender dengan warna per titik."""
    me = bpy.data.meshes.new(nama)
    me.from_pydata(bz(g["v"]).tolist(), [], g["f"].tolist())
    w = me.color_attributes.new("warna", "FLOAT_COLOR", "POINT")
    w.data.foreach_set("color", np.concatenate([g["w"], np.ones((len(g["w"]), 1))], 1).ravel().astype(np.float32))
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    for k in range(7):
        me.materials.append(bpy.data.materials.get(f"b{k}") or bahan(f"b{k}", k))
    me.polygons.foreach_set("material_index", g["b"][g["f"][:, 0]].astype(np.int32))
    me.update()
    ob = bpy.data.objects.new(nama, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def pasang(b, geser=(0, 0, 0), serat=60000, putar=None):
    g = b.j.gabung()
    R = np.eye(3) if putar is None else putar
    g["v"], g["n"] = g["v"] @ R.T + geser, g["n"] @ R.T
    jadi_mesh(g, b.nama)
    if serat:
        S, W = bulu(g, np.random.default_rng(1), serat)
        h = bpy.data.hair_curves.new("serat")
        h.add_curves([3] * len(S))
        h.position_data.foreach_set("vector", bz(S).reshape(-1).astype(np.float32))
        h.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", np.tile([.0016, .0012, .0005], len(S)).astype(np.float32))
        W = np.repeat(np.concatenate([np.clip(W * 1.12 + .01, 0, 1), np.ones((len(W), 1))], 1), 3, 0)
        h.attributes.new("warna", "FLOAT_COLOR", "POINT").data.foreach_set("color", W.ravel().astype(np.float32))
        h.materials.append(bpy.data.materials.get("serat") or bahan("serat", 9))
        bpy.context.scene.collection.objects.link(bpy.data.objects.new("serat", h))
    return g


def lampu(nama, letak, arah, kuat, ukuran, warna):
    l = bpy.data.lights.new(nama, "AREA")
    l.energy, l.size, l.color = kuat, ukuran, warna
    o = bpy.data.objects.new(nama, l)
    o.location = letak
    o.rotation_euler = (Vector(arah) - Vector(letak)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def studio(lebar, tinggi, sampel, jarak, pandang, sasaran=(0, 0, .35), naik=.25):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_denoising, s.cycles.use_adaptive_sampling = sampel, True, True
    s.render.resolution_x, s.render.resolution_y = lebar, tinggi
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.world = bpy.data.worlds.new("d")
    s.world.use_nodes = True
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (.16, .19, .24, 1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = .8
    c = bpy.data.cameras.new("k")
    c.sensor_width, c.lens = 36, pandang
    o = bpy.data.objects.new("k", c)
    o.location = (sasaran[0], -jarak, sasaran[2] + naik)
    o.rotation_euler = (Vector(sasaran) - o.location).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(o)
    s.camera = o
    lampu("utama", (-3.2, -4.2, 4.6), (0, 0, .3), 520, 1.8, (1, .93, .82))
    lampu("isi", (4.5, -3.5, 1.4), (0, 0, .2), 120, 3, (.75, .86, 1))
    lampu("tepi", (1.6, 3.4, 3.6), (0, 0, .5), 420, 1.6, (1, .9, .78))


if __name__ == "__main__":
    keluar, lebar, sampel, nama = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
    t = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    n = len(nama)
    for i, q in enumerate(nama):
        q, _, y = q.partition("@")
        g = pasang(SEMUA[q](), ((i - (n - 1) / 2) * 1.75, 0, 0), putar=rot("y", float(y or 0)))
        print(q, len(g["v"]), "titik", len(g["f"]), "segitiga", f"{time.time() - t:.1f} dtk", flush=True)
    studio(lebar, int(lebar * 2.35 / (1.75 * n + .25)), sampel, 12, 36 * 12 / (1.75 * n + .25), (0, 0, .18))
    bpy.context.scene.render.filepath = keluar
    bpy.ops.render.render(write_still=True)
    print(f"selesai {time.time() - t:.1f} dtk")
