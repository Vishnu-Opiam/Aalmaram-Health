"""
Shared rig, shaders and plants for the Aal Care landing islands (Blender 5.1, Cycles, no downloads).
Everything is modelled here from code so all layers share one sun, one lens and one model-maker.
Units are metres. x = right, y = away from the camera, z = up, water at z = 0.
"""
import json
import math
import os
import time

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

RNG = np.random.default_rng(7)
TAU = math.tau


def seed(n):
    global RNG
    RNG = np.random.default_rng(n)


def u(a=0.0, b=1.0, n=None):
    return RNG.uniform(a, b, n)


def hexc(h, k=1.0):
    """sRGB hex to linear RGBA."""
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(k * (x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


# ---------------------------------------------------------------- noise
_perm = np.random.default_rng(1).permutation(256)
_perm = np.concatenate([_perm, _perm, _perm])
_grad = np.random.default_rng(2).normal(size=(256, 3))
_grad /= np.linalg.norm(_grad, axis=1)[:, None]


def perlin(p):
    p = np.atleast_2d(np.asarray(p, float))
    i = np.floor(p).astype(int)
    f = p - i
    i &= 255
    w = f * f * f * (f * (f * 6 - 15) + 10)
    out = np.zeros(len(p))
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = _perm[_perm[_perm[(i[:, 0] + dx) & 255] + ((i[:, 1] + dy) & 255)] + ((i[:, 2] + dz) & 255)]
                d = f - (dx, dy, dz)
                k = (w[:, 0] if dx else 1 - w[:, 0]) * (w[:, 1] if dy else 1 - w[:, 1]) * (w[:, 2] if dz else 1 - w[:, 2])
                out += k * np.einsum("ij,ij->i", _grad[h], d)
    return out * 1.6


def fbm(p, octaves=4, gain=0.5, off=0.0):
    p = np.atleast_2d(np.asarray(p, float)) + off
    a, s, t = 1.0, 0.0, 0.0
    for _ in range(octaves):
        s = s + a * perlin(p)
        t += a
        a *= gain
        p = p * 2.03 + 17.3
    return s / t


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- meshes
class Geo:
    """Collects parts, builds one mesh. Point attributes: uvm (vector), val (float),
    flow (noise coordinates squeezed along the grain, continuous along every branch)."""

    def __init__(self):
        self.v, self.q, self.t, self.uv, self.val, self.flow, self.mq, self.mt = [], [], [], [], [], [], [], []
        self.n = 0

    def add(self, v, faces, uv=None, val=0.5, flow=None, mat=0):
        v = np.asarray(v, float)
        k = len(v)
        f = np.asarray(faces, int)
        if len(f):
            (self.q if f.shape[1] == 4 else self.t).append(f + self.n)
            (self.mq if f.shape[1] == 4 else self.mt).append(np.full(len(f), mat))
        self.v.append(v)
        self.uv.append(np.zeros((k, 3)) if uv is None else np.asarray(uv, float))
        self.val.append(np.full(k, val, float) if np.isscalar(val) else np.asarray(val, float))
        self.flow.append(v if flow is None else np.asarray(flow, float))
        self.n += k
        return self

    def more(self, faces, mat=0):
        """Extra faces on the part added last."""
        f = np.asarray(faces, int) + self.n - len(self.v[-1])
        (self.q if f.shape[1] == 4 else self.t).append(f)
        (self.mq if f.shape[1] == 4 else self.mt).append(np.full(len(f), mat))

    def build(self, name, mats, shade=True, link=True):
        me = bpy.data.meshes.new(name)
        v = np.concatenate(self.v)
        q = np.concatenate(self.q) if self.q else np.zeros((0, 4), int)
        t = np.concatenate(self.t) if self.t else np.zeros((0, 3), int)
        me.vertices.add(len(v))
        me.vertices.foreach_set("co", v.astype(np.float32).ravel())
        me.loops.add(q.size + t.size)
        me.loops.foreach_set("vertex_index", np.concatenate([q.ravel(), t.ravel()]).astype(np.int32))
        me.polygons.add(len(q) + len(t))
        starts = np.concatenate([np.arange(len(q)) * 4, q.size + np.arange(len(t)) * 3])
        me.polygons.foreach_set("loop_start", starts.astype(np.int32))
        mi = np.concatenate([np.concatenate(self.mq) if self.mq else [], np.concatenate(self.mt) if self.mt else []])
        for m in mats if isinstance(mats, (list, tuple)) else [mats]:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", mi.astype(np.int32))
        me.polygons.foreach_set("use_smooth", np.full(len(q) + len(t), shade))
        me.attributes.new("uvm", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.concatenate(self.uv).astype(np.float32).ravel())
        me.attributes.new("val", "FLOAT", "POINT").data.foreach_set("value", np.concatenate(self.val).astype(np.float32))
        me.attributes.new("flow", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.concatenate(self.flow).astype(np.float32).ravel())
        me.update(calc_edges=True)
        ob = bpy.data.objects.new(name, me)
        if link:
            bpy.context.scene.collection.objects.link(ob)
        return ob


def grid_faces(nu, nv, wrap=False):
    a = np.arange(nu * nv).reshape(nu, nv)
    if wrap:
        a = np.concatenate([a, a[:, :1]], 1)
    return np.stack([a[:-1, :-1], a[1:, :-1], a[1:, 1:], a[:-1, 1:]], -1).reshape(-1, 4)


def resample(p, n):
    """Catmull-Rom through the points, n samples."""
    p = np.asarray(p, float)
    p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    t = np.linspace(0, len(p) - 3 - 1e-6, n)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3)


def frames(p):
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    n = np.zeros_like(p)
    r = np.array((0.0, 0, 1)) if abs(t[0][2]) < 0.9 else np.array((1.0, 0, 0))
    x = np.cross(t[0], r)
    for i in range(len(p)):
        x = x - t[i] * (x @ t[i])
        x /= np.linalg.norm(x) + 1e-9
        n[i] = x
    return t, n, np.cross(t, n)


def tube(g, p, r, sides=8, val=0.5, mat=0, cap=True, squash=None):
    p = np.asarray(p, float)
    r = np.broadcast_to(np.asarray(r, float), len(p))
    t, n, b = frames(p)
    a = np.arange(sides) / sides * TAU
    ring = np.cos(a)[None, :, None] * n[:, None] + np.sin(a)[None, :, None] * b[:, None] * (squash or 1)
    v = (p[:, None] + ring * r[:, None, None]).reshape(-1, 3)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    uv = np.stack([np.repeat(d, sides), np.tile(a / TAU, len(p)), np.zeros(len(v))], -1)
    rr = np.repeat(r, sides)
    grain = np.stack([np.tile(np.cos(a), len(p)) * rr, np.tile(np.sin(a), len(p)) * rr, uv[:, 0] * 0.1], -1) + u(0, 60, 3)
    g.add(v, grid_faces(len(p), sides, True), uv, val, grain, mat)
    if cap:
        k = np.arange(sides)
        base = (len(p) - 1) * sides
        tri = [(base, base + i, base + i + 1) for i in k[1:-1]] + [(0, i + 1, i) for i in k[1:-1]]
        g.more(tri, mat)
    return g


def rblock(size, r=0.03, n=5, amp=0.0, freq=4.0, off=None):
    """Rounded, optionally rough block. Returns verts, quads."""
    s = np.asarray(size, float) / 2
    e = np.linspace(-1, 1, n)
    vs, fs, k = [], [], 0
    for ax in range(3):
        for sg in (-1, 1):
            A, B = np.meshgrid(e, e, indexing="ij")
            c = np.zeros((n * n, 3))
            c[:, ax] = sg
            c[:, (ax + 1) % 3] = A.ravel()
            c[:, (ax + 2) % 3] = B.ravel()
            f = grid_faces(n, n)
            fs.append((f if sg > 0 else f[:, ::-1]) + k)
            vs.append(c)
            k += n * n
    c = np.concatenate(vs)
    # Put the outer grid lines on the rounding, the rest on the flat.
    inner = np.clip(c * s, -(s - r), s - r)
    d = c * s - inner
    l = np.linalg.norm(d, axis=1)[:, None]
    v = inner + np.where(l > 1e-9, d / np.maximum(l, 1e-9) * r, 0)
    if amp:
        nrm = v / (np.linalg.norm(v, axis=1)[:, None] + 1e-9)
        v = v + nrm * (fbm(v * freq, 3, off=u(0, 99) if off is None else off) * amp)[:, None]
    return v, np.concatenate(fs)


def xf(v, loc=(0, 0, 0), rz=0.0, rx=0.0, ry=0.0):
    m = np.array(Matrix.Rotation(rz, 3, "Z") @ Matrix.Rotation(ry, 3, "Y") @ Matrix.Rotation(rx, 3, "X"))
    return np.asarray(v) @ m.T + np.asarray(loc, float)


def box(g, loc, size, rz=0.0, rx=0.0, ry=0.0, bev=0.012, val=None, mat=0, amp=0.0, n=4, grain=0):
    v, f = rblock(size, min(bev, min(size) * 0.45), n, amp)
    ax = np.eye(3)[grain]
    uvw = v[:, [grain, (grain + 1) % 3, (grain + 2) % 3]] + u(0, 40, 3)
    g.add(xf(v, loc, rz, rx, ry), f, uvw, u() if val is None else val, np.tile(xf([ax], (0, 0, 0), rz, rx, ry)[0], (len(v), 1)), mat)
    return g


def lathe(g, profile, loc=(0, 0, 0), sides=40, val=0.5, mat=0, squash=1.0):
    pr = np.asarray(profile, float)
    a = np.arange(sides) / sides * TAU
    v = np.stack([np.outer(pr[:, 0], np.cos(a)), np.outer(pr[:, 0], np.sin(a)) * squash, np.repeat(pr[:, 1:2], sides, 1)], -1).reshape(-1, 3)
    uv = np.stack([np.repeat(pr[:, 1], sides), np.tile(a / TAU, len(pr)), np.zeros(len(v))], -1)
    f = grid_faces(len(pr), sides, True)[:, ::-1]
    g.add(v + np.asarray(loc, float), f, uv, val, None, mat)
    return g


def instancer(name, P, R, S, objs, idx=None, tint=None):
    """Instances of objs on points P with euler rotations R and scales S (geometry nodes)."""
    P = np.asarray(P, np.float32).reshape(-1, 3)
    n = len(P)
    col = bpy.data.collections.new(name + "_src")
    for i, o in enumerate(objs):
        o.name = f"{name}_{i:03d}"
        for c in list(o.users_collection):
            c.objects.unlink(o)
        col.objects.link(o)
    me = bpy.data.meshes.new(name)
    me.vertices.add(n)
    me.vertices.foreach_set("co", P.ravel())
    me.attributes.new("rot", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.asarray(R, np.float32).ravel())
    S = np.broadcast_to(np.asarray(S, np.float32).reshape(n, -1), (n, 3))
    me.attributes.new("scl", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", S.ravel())
    idx = RNG.integers(0, len(objs), n) if idx is None else idx
    if tint is not None:
        me.attributes.new("tint", "FLOAT", "POINT").data.foreach_set("value", np.asarray(tint, np.float32))
    me.attributes.new("pick", "INT", "POINT").data.foreach_set("value", np.asarray(idx, np.int32))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ng = bpy.data.node_groups.new(name, "GeometryNodeTree")
    ng.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N, L = ng.nodes, ng.links
    gi, go, iop, ci = N.new("NodeGroupInput"), N.new("NodeGroupOutput"), N.new("GeometryNodeInstanceOnPoints"), N.new("GeometryNodeCollectionInfo")
    ci.inputs["Collection"].default_value = col
    ci.inputs["Separate Children"].default_value = True
    ci.inputs["Reset Children"].default_value = True
    iop.inputs["Pick Instance"].default_value = True

    def attr(nm, ty):
        a = N.new("GeometryNodeInputNamedAttribute")
        a.data_type = ty
        a.inputs["Name"].default_value = nm
        return next(o for o in a.outputs if o.enabled and o.name == "Attribute")

    e = N.new("FunctionNodeEulerToRotation")
    L.new(attr("rot", "FLOAT_VECTOR"), e.inputs[0])
    L.new(gi.outputs[0], iop.inputs["Points"])
    L.new(ci.outputs[0], iop.inputs["Instance"])
    L.new(attr("pick", "INT"), iop.inputs["Instance Index"])
    L.new(e.outputs[0], iop.inputs["Rotation"])
    L.new(attr("scl", "FLOAT_VECTOR"), iop.inputs["Scale"])
    L.new(iop.outputs[0], go.inputs[0])
    ob.modifiers.new("inst", "NODES").node_group = ng
    return ob


def aim(d, roll=None):
    """Euler that turns local +z to direction d, with a random roll."""
    q = Vector(d).to_track_quat("Z", "Y")
    m = q.to_matrix() @ Matrix.Rotation(u(0, TAU) if roll is None else roll, 3, "Z")
    return tuple(m.to_euler())


# ---------------------------------------------------------------- shaders
class Sh:
    """Tiny shader-graph helper."""

    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new("ShaderNodeOutputMaterial")

    def n(self, kind, props=None, **inputs):
        nd = self.t.nodes.new("ShaderNode" + kind)
        for k, v in (props or {}).items():
            setattr(nd, k, v)
        for k, v in inputs.items():
            self.set(nd, k.replace("_", " "), v)
        return nd

    def set(self, nd, k, v):
        s = nd.inputs[int(k[1:])] if k[0] == "i" and k[1:].isdigit() else nd.inputs[k]
        if hasattr(v, "is_output"):
            self.t.links.new(v, s)
        else:
            s.default_value = v

    def attr(self, name, out="Fac", kind="GEOMETRY"):
        return self.n("Attribute", {"attribute_name": name, "attribute_type": kind}).outputs[out]

    def math(self, op, a, b=0.0, clamp=False):
        return self.n("Math", {"operation": op, "use_clamp": clamp}, i0=a, i1=b).outputs[0]

    def vmath(self, op, a, b=None, scale=None):
        nd = self.n("VectorMath", {"operation": op})
        self.set(nd, "i0", a)
        if b is not None:
            self.set(nd, "i1", b)
        if scale is not None:
            self.set(nd, "Scale", scale)
        return nd.outputs["Value"] if op in ("DOT_PRODUCT", "LENGTH") else nd.outputs[0]

    def noise(self, vec, scale, detail=5.0, rough=0.55, dist=0.0):
        return self.n("TexNoise", None, Vector=vec, Scale=scale, Detail=detail, Roughness=rough, Distortion=dist).outputs[0]

    def ramp(self, fac, stops, interp="LINEAR"):
        nd = self.n("ValToRGB")
        cr = nd.color_ramp
        cr.interpolation = interp
        while len(cr.elements) < len(stops):
            cr.elements.new(0.5)
        for e, (p, c) in zip(cr.elements, stops):
            e.position = p
            e.color = c if isinstance(c, tuple) else (c, c, c, 1)
        self.set(nd, "Fac", fac)
        return nd.outputs[0]

    def mix(self, f, a, b, mode="MIX"):
        nd = self.n("MixRGB", {"blend_type": mode}, Fac=f, Color1=a, Color2=b)
        return nd.outputs[0]

    def rng(self, x, a, b, c=0.0, d=1.0):
        nd = self.n("MapRange", None, Value=x)
        for i, v in enumerate((a, b, c, d)):
            nd.inputs[1 + i].default_value = v
        return nd.outputs[0]

    def pos(self):
        return self.n("NewGeometry").outputs["Position"]

    def nz(self):
        return self.n("SeparateXYZ", None, Vector=self.n("NewGeometry").outputs["Normal"]).outputs[2]

    def sep(self, v):
        return self.n("SeparateXYZ", None, Vector=v).outputs

    def rnd(self):
        return self.n("ObjectInfo").outputs["Random"]

    def bump(self, h, strength=0.5, dist=0.02, normal=None):
        nd = self.n("Bump", None, Height=h, Strength=strength, Distance=dist)
        if normal is not None:
            self.set(nd, "Normal", normal)
        return nd.outputs[0]

    def bsdf(self, col, rough=0.7, normal=None, spec=0.4, **kw):
        nd = self.n("BsdfPrincipled")
        self.set(nd, "Base Color", col)
        self.set(nd, "Roughness", rough)
        self.set(nd, "Specular IOR Level", spec)
        if normal is not None:
            self.set(nd, "Normal", normal)
        for k, v in kw.items():
            self.set(nd, k.replace("_", " "), v)
        return nd.outputs[0]

    def end(self, surf, disp=None):
        self.t.links.new(surf, self.out.inputs["Surface"])
        if disp is not None:
            self.t.links.new(disp, self.out.inputs["Displacement"])
        return self.m


_cache = {}


def once(fn):
    def w(*a, **k):
        key = (fn.__name__, a, tuple(sorted(k.items())))
        if key not in _cache:
            _cache[key] = fn(*a, **k)
        return _cache[key]

    return w


@once
def m_leaf(dark="#1d4022", mid="#41742c", light="#98b344", veins=0.35, trans=0.5, rough=0.42, scale=1.0, glow=0.55):
    """Living leaf: uvm.x along, uvm.y across (-1..1), val = per-leaf tint."""
    s = Sh("leaf")
    uv = s.sep(s.attr("uvm", "Vector"))
    v = s.math("ABSOLUTE", uv[1])
    tint = s.math("ADD", s.math("MULTIPLY", s.attr("val"), 0.62), s.math("MULTIPLY", s.rnd(), 0.38))
    tint = s.math("ADD", tint, s.math("MULTIPLY", s.math("SUBTRACT", s.noise(s.pos(), 0.45, 3), 0.5), 0.5))
    tint = s.math("ADD", tint, s.attr("tint", kind="INSTANCER"))
    col = s.ramp(tint, [(0.12, hexc(dark)), (0.52, hexc(mid)), (0.92, hexc(light))])
    side = s.math("FRACT", s.math("SUBTRACT", s.math("MULTIPLY", uv[0], 9.0), s.math("MULTIPLY", v, 2.2)))
    sv = s.math("MULTIPLY", s.rng(s.math("ABSOLUTE", s.math("SUBTRACT", side, 0.5)), 0.0, 0.07, 1, 0), s.rng(v, 0.85, 1.0, 1, 0))
    mid_v = s.rng(v, 0.015, 0.06, 1, 0)
    vein = s.math("MAXIMUM", mid_v, s.math("MULTIPLY", sv, 0.55))
    pat = s.noise(s.pos(), 9.0 * scale, 4)
    col = s.mix(s.rng(pat, 0.35, 0.7, 0, 0.35), col, hexc(light))
    col = s.mix(s.math("MULTIPLY", vein, veins), col, hexc("#c3cc83"))
    back = s.n("NewGeometry").outputs["Backfacing"]
    col = s.mix(s.math("MULTIPLY", back, 0.35), col, hexc("#8fa565"))
    nrm = s.bump(s.math("ADD", s.math("MULTIPLY", vein, -0.5), s.math("MULTIPLY", s.noise(s.pos(), 30 * scale, 2), 0.25)), 0.35, 0.01 / scale)
    r = s.math("ADD", rough, s.math("MULTIPLY", s.rng(pat, 0.3, 0.7, 0, 1), 0.18))
    sh = s.bsdf(col, r, nrm, 0.28)
    tr = s.n("BsdfTranslucent", None, Color=s.mix(glow, col, hexc("#c3d040")), Normal=nrm).outputs[0]
    return s.end(s.n("MixShader", None, i0=trans, i1=sh, i2=tr).outputs[0])


@once
def m_bark(a="#5a4a3a", b="#a8947b", moss=0.5, scale=1.0, mossz=2.0):
    s = Sh("bark")
    p, q = s.pos(), s.attr("flow", "Vector")
    n1 = s.noise(q, 7 * scale, 6, 0.6, 0.4)
    n2 = s.noise(q, 28 * scale, 4, 0.6)
    n3 = s.noise(p, 1.3, 4)
    col = s.ramp(n1, [(0.3, hexc(a, 0.6)), (0.48, hexc(a)), (0.68, hexc(b))])
    col = s.mix(s.rng(n3, 0.4, 0.7, 0, 0.5), col, hexc("#a89a86"), "MIX")
    z = s.sep(p)[2]
    low = s.rng(z, 0.6, mossz + 1.5, 1.0, 0.25)
    mk = s.math("MULTIPLY", s.math("MULTIPLY", s.rng(s.nz(), -0.35, 0.8), s.rng(s.noise(p, 2.6, 5), 0.42, 0.6)), s.math("MULTIPLY", low, moss * 1.6), True)
    col = s.mix(mk, col, s.ramp(n2, [(0.3, hexc("#2c3d1a")), (0.7, hexc("#6b7d33"))]))
    h = s.math("ADD", s.math("MULTIPLY", n1, 1.0), s.math("MULTIPLY", n2, 0.35))
    return s.end(s.bsdf(col, 0.82, s.bump(h, 0.9, 0.05 / scale), 0.25))


@once
def m_wood(a="#4a3527", b="#8c6d50", grey=0.4, rough=0.6, scale=1.0, wet=0.0):
    """Timber: uvm = local coords with x along the grain."""
    s = Sh("wood")
    uv = s.attr("uvm", "Vector")
    q = s.n("Mapping", None, Vector=uv, Scale=(0.9 * scale, 12 * scale, 12 * scale)).outputs[0]
    n1 = s.noise(q, 1.6, 6, 0.6, 0.6)
    n2 = s.noise(q, 7.0, 3, 0.6)
    col = s.ramp(s.math("ADD", s.math("MULTIPLY", n1, 0.75), s.math("MULTIPLY", s.attr("val"), 0.28)), [(0.32, hexc(a, 0.55)), (0.5, hexc(a)), (0.75, hexc(b))])
    col = s.mix(s.math("MULTIPLY", s.rng(s.noise(s.pos(), 2.2, 4), 0.35, 0.7), grey), col, hexc("#9b9184"))
    if wet:
        z = s.sep(s.pos())[2]
        w = s.rng(s.math("ADD", z, s.math("MULTIPLY", s.noise(s.pos(), 5, 3), 0.15)), wet * 0.6, wet, 1, 0)
        col = s.mix(s.math("MULTIPLY", w, 0.75), col, hexc("#1d1a12"))
        rough = s.math("SUBTRACT", rough, s.math("MULTIPLY", w, 0.35))
    h = s.math("ADD", n1, s.math("MULTIPLY", n2, 0.5))
    return s.end(s.bsdf(col, rough, s.bump(h, 0.45, 0.012 / scale), 0.4))


@once
def m_stone(kind="laterite", wetline=True, moss=0.35, pit=1.0):
    """laterite (pitted, rust red), granite (grey coping), rock (dark)."""
    A, B, C = {
        "laterite": ("#4e2a20", "#7d4a36", "#a87b5c"),
        "granite": ("#7d776c", "#a8a194", "#c9c2b2"),
        "rock": ("#2f2e2a", "#57534a", "#8a8375"),
        "tile": ("#6b3222", "#a1523a", "#c98763"),
    }[kind]
    s = Sh(kind)
    p = s.pos()
    n1, n2 = s.noise(p, 2.4, 6), s.noise(p, 16, 5, 0.65)
    t = s.math("ADD", s.math("MULTIPLY", n1, 0.55), s.math("ADD", s.math("MULTIPLY", n2, 0.25), s.math("MULTIPLY", s.math("ADD", s.attr("val"), s.attr("tint", kind="INSTANCER")), 0.3)))
    col = s.ramp(t, [(0.36, hexc(A)), (0.55, hexc(B)), (0.78, hexc(C))])
    vor = s.n("TexVoronoi", None, Vector=p, Scale=22.0).outputs["Distance"]
    pits = s.rng(s.math("ADD", vor, s.math("MULTIPLY", n2, 0.35)), 0.28, 0.5, 1, 0)
    k = 0.8 * pit if kind == "laterite" else 0.2 * pit
    col = s.mix(s.math("MULTIPLY", pits, k), col, hexc(A, 0.35))
    z = s.sep(p)[2]
    mk = s.math("MULTIPLY", s.rng(s.nz(), -0.1, 0.75), s.rng(s.noise(p, 3.2, 6), 0.45, 0.62))
    col = s.mix(s.math("MULTIPLY", mk, moss * 2.4, True), col, s.ramp(n2, [(0.3, hexc("#2a3a18")), (0.7, hexc("#6c7f35"))]))
    rough = 0.85
    if wetline:
        w = s.rng(s.math("ADD", z, s.math("MULTIPLY", n1, -0.25)), -0.02, 0.14, 1, 0)
        col = s.mix(s.math("MULTIPLY", w, 0.8), col, s.mix(0.82, col, hexc("#0d120a")))
        rough = s.math("SUBTRACT", 0.85, s.math("MULTIPLY", w, 0.6))
    h = s.math("ADD", s.math("MULTIPLY", n2, 0.8), s.math("MULTIPLY", pits, -k))
    return s.end(s.bsdf(col, rough, s.bump(h, 0.8, 0.03), 0.4))


@once
def m_ground(kind="earth"):
    """Island top and bank. val = 1 bare ground, 0 moss."""
    s = Sh("ground")
    p = s.pos()
    n1, n2, n3 = s.noise(p, 1.1, 6), s.noise(p, 9, 6, 0.65), s.noise(p, 45, 3)
    pal = {"earth": ("#5f4029", "#94694a", "#c0996f"), "sand": ("#b48b52", "#d9b87f", "#efd9ac"), "rock": ("#37332c", "#6a5d4c", "#8d7f69")}[kind]
    dirt = s.ramp(s.math("ADD", s.math("MULTIPLY", n1, 0.45), s.math("MULTIPLY", n2, 0.55)), [(0.35, hexc(pal[0])), (0.52, hexc(pal[1])), (0.72, hexc(pal[2]))])
    moss = s.ramp(n2, [(0.3, hexc("#26351a")), (0.5, hexc("#48602a")), (0.72, hexc("#7f8f3f"))])
    m = s.rng(s.math("ADD", s.attr("val"), s.math("MULTIPLY", s.math("SUBTRACT", n2, 0.5), 0.9)), 0.35, 0.65)
    bank = s.ramp(s.math("ADD", s.math("MULTIPLY", n1, 0.4), s.math("MULTIPLY", n2, 0.6)), [(0.34, hexc("#35211a")), (0.5, hexc("#6e412c")), (0.7, hexc("#a0704a"))])
    col = s.mix(m, moss, dirt)
    if kind != "sand":
        steep = s.rng(s.math("ADD", s.nz(), s.math("MULTIPLY", s.math("SUBTRACT", n2, 0.5), 0.8)), 0.45, 0.75, 1, 0)
        col = s.mix(steep, col, bank)
    z = s.sep(p)[2]
    w = s.rng(s.math("ADD", z, s.math("MULTIPLY", s.math("SUBTRACT", n1, 0.5), 0.35)), 0.02, 0.2 if kind != "sand" else 0.12, 1, 0)
    col = s.mix(s.math("MULTIPLY", w, 0.75 if kind != "sand" else 0.55), col, s.mix(0.8, col, hexc("#15130b")))
    rough = s.math("SUBTRACT", 0.95, s.math("MULTIPLY", w, 0.65))
    h = s.math("ADD", n2, s.math("MULTIPLY", n3, 0.35))
    return s.end(s.bsdf(col, rough, s.bump(h, 0.7, 0.05 if kind != "sand" else 0.015), 0.35))


@once
def m_plain(col="#ede3cc", rough=0.7, spec=0.4, metal=0.0, var=0.12, scale=6.0, bump=0.1, dirt=None, coat=0.0, sheen=0.0):
    s = Sh("plain")
    p = s.pos()
    n = s.noise(p, scale, 5)
    c = s.mix(s.rng(n, 0.3, 0.7, 0, var * 2), hexc(col), hexc(dirt) if dirt else hexc(col, 0.5))
    r = s.math("ADD", rough - 0.06, s.math("MULTIPLY", n, 0.12))
    return s.end(s.bsdf(c, r, s.bump(s.noise(p, scale * 12, 3), bump, 0.004), spec, Metallic=metal, Coat_Weight=coat, Sheen_Weight=sheen))


@once
def m_cloth(col="#f1e9d6", stripe=None, period=0.1, weave=260.0, axis=0, line=0.5, trans=0.15):
    s = Sh("cloth")
    uv = s.attr("uvm", "Vector")
    c = hexc(col)
    if stripe:
        f = s.math("FRACT", s.math("DIVIDE", s.sep(uv)[axis], period))
        c = s.mix(s.math("GREATER_THAN", f, 1 - line), c, hexc(stripe))
    c = s.mix(s.rng(s.noise(uv, 14, 4), 0.3, 0.7, 0, 0.14), c, hexc("#b9a47c"))
    xy = s.sep(uv)
    wv = s.math("MULTIPLY", s.math("SINE", s.math("MULTIPLY", xy[0], weave * 6.28)), s.math("SINE", s.math("MULTIPLY", xy[1], weave * 6.28)))
    a = s.bsdf(c, 0.9, s.bump(wv, 0.12, 0.002), 0.2, Sheen_Weight=0.25)
    b = s.n("BsdfTranslucent", None, Color=c).outputs[0]
    return s.end(s.n("MixShader", None, i0=trans, i1=a, i2=b).outputs[0])


@once
def m_glass(col="#ffffff", rough=0.0):
    s = Sh("glass")
    g = s.bsdf(hexc(col), rough, None, 0.5, Transmission_Weight=1.0, IOR=1.45)
    # Let the sun through, or small glasses render black.
    lp = s.n("LightPath").outputs["Is Shadow Ray"]
    return s.end(s.n("MixShader", None, i0=lp, i1=g, i2=s.n("BsdfTransparent", None, Color=hexc(col)).outputs[0]).outputs[0])


# ---------------------------------------------------------------- leaves and plants
def leaf(L=0.28, W=0.13, nu=5, nv=2, fold=0.25, droop=0.35, wave=0.0, peak=0.45, tip=0.0):
    """Leaf lying along +x from the origin, normal +z. Returns v, f, uv."""
    t = np.linspace(0, 1, nu + 1)
    e = math.log(0.5) / math.log(peak)
    w = np.sin(np.pi * np.clip(t, 0, 1) ** e) ** 0.62 * W / 2
    if tip:
        w = np.maximum(w, 0) * (1 - smooth(1 - tip * 1.6, 1 - tip * 0.35, t) * 0.88)
    w[0] = W * 0.02
    w[-1] = W * 0.004
    s = np.linspace(-1, 1, 2 * nv + 1)
    T, S = np.meshgrid(t, s, indexing="ij")
    y = S * w[:, None]
    ang = -droop * T  # bend over its length
    x = np.cumsum(np.concatenate([[0], np.diff(t)]) * np.cos(-droop * t)) * L
    zc = np.cumsum(np.concatenate([[0], np.diff(t)]) * np.sin(-droop * t)) * L
    z = zc[:, None] + np.abs(y) * fold + wave * W * np.sin(T * 9 + S * 2) * np.abs(S)
    v = np.stack([np.repeat(x[:, None], len(s), 1), y, z], -1).reshape(-1, 3)
    uv = np.stack([T, S, np.zeros_like(T)], -1).reshape(-1, 3)
    return v, grid_faces(nu + 1, len(s))[:, ::-1], uv


def rosette(n=11, L=0.27, W=0.135, mat=None, stem=0.22, rise=(0.05, 1.0), detail=(5, 2), link=False, petiole=True):
    """A twig end: leaves in a spiral, the way ficus carries them, facing up +z."""
    g = Geo()
    tube(g, [(0, 0, -stem), (0.01, 0, -stem / 2), (0, 0, 0.02)], [0.011, 0.009, 0.005], 5, 0.2, 1)
    for i in range(n):
        k = i / max(n - 1, 1)
        a = i * 2.399 + u(-0.3, 0.3)
        l = L * u(0.75, 1.1) * (1 - 0.35 * k)
        v, f, uv = leaf(l, W * l / L * u(0.9, 1.1), *detail, fold=u(0.1, 0.35), droop=u(0.2, 0.9))
        el = rise[0] + (rise[1] - rise[0]) * k + u(-0.2, 0.2)
        pet = 0.05 if petiole else 0
        v = xf(v + (pet, 0, 0), (0, 0, 0), 0, u(-0.35, 0.35), -el)
        v = xf(v, (0, 0, -stem * 0.75 * (1 - k)), a)
        g.add(v, f, uv, np.clip(0.25 + 0.5 * k + u(-0.25, 0.25), 0, 1))
        if petiole:
            q = xf([(0, 0, 0), (pet, 0, 0)], (0, 0, 0), 0, 0, -el)
            tube(g, xf(q, (0, 0, -stem * 0.75 * (1 - k)), a), 0.004, 3, 0.8, 1, False)
    return g.build("twig", [mat, m_bark("#5a5a35", "#8b8a55", 0)], link=link)


def grass_tufts(k=5, blades=34, h=(0.07, 0.17), spread=0.09, cols=("#3a5522", "#6f8c36", "#c0c468"), w=0.007):
    m = m_leaf(*cols, veins=0.0, trans=0.45, rough=0.5)
    out = []
    for _ in range(k):
        g = Geo()
        for _ in range(blades):
            a, r, H = u(0, TAU), spread * math.sqrt(u()), u(*h)
            lean, b = u(0.1, 0.9), a + u(-0.7, 0.7)
            t = np.linspace(0, 1, 5)
            out_ = H * lean * t**1.8
            c = np.stack([r * math.cos(a) + out_ * math.cos(b), r * math.sin(a) + out_ * math.sin(b), H * t * (1 - 0.25 * lean * t)], -1)
            sd = np.array((-math.sin(b), math.cos(b), 0)) * w * u(0.7, 1.4)
            wd = (1 - t**2.2)[:, None]
            v = np.stack([c - sd * wd, c + sd * wd], 1).reshape(-1, 3)
            g.add(v, grid_faces(5, 2), np.stack([np.repeat(t, 2), np.full(10, 0.5), np.zeros(10)], -1), np.clip(np.repeat(t, 2) * 0.5 + u(-0.1, 0.4), 0, 1))
        out.append(g.build("tuft", m, link=False))
    return out


def fern(fronds=11, L=0.62, mat=None):
    mat = mat or m_leaf("#1f3f1a", "#3f6f28", "#86a63e", veins=0.0, trans=0.4)
    g = Geo()
    for i in range(fronds):
        a = i * 2.399 + u(-0.2, 0.2)
        l = L * u(0.65, 1.1)
        t = np.linspace(0, 1, 26)
        el = u(0.75, 1.25)
        x = l * (t * math.cos(el * 0.6) + 0.25 * t**2)
        z = l * (math.sin(el) * t - 0.95 * t**2.2)
        c = np.stack([x, 0 * t, z], -1)
        tube(g, xf(c[::5], rz=a), 0.0035, 3, 0.3, 0, False)
        tan = np.gradient(c, axis=0)
        tan /= np.linalg.norm(tan, axis=1)[:, None]
        for j in range(2, 26):
            pl = l * 0.26 * math.sin(math.pi * (t[j] * 0.86 + 0.12)) ** 0.8 + 0.006
            for sg in (-1, 1):
                d = np.array((0.35 * tan[j][0], sg, 0.35 * tan[j][2] - 0.18))
                d /= np.linalg.norm(d)
                wv = tan[j] * l * 0.016
                p0 = c[j]
                v = np.array([p0 - wv, p0 + wv, p0 + d * pl * 0.6 + wv * 0.9 + (0, 0, -0.05 * pl), p0 + d * pl * 0.6 - wv * 0.7 + (0, 0, -0.05 * pl), p0 + d * pl + (0, 0, -0.2 * pl), p0 + d * pl * 0.99 + (0, 0, -0.2 * pl)])
                g.add(xf(v, rz=a), [(0, 1, 2, 3), (3, 2, 4, 5)], None, np.clip(0.3 + 0.5 * t[j] + u(-0.1, 0.1), 0, 1))
    return g.build("fern", mat, link=False)


def rocks(k=8, kind="rock", moss=0.45, flat=0.7):
    out = []
    for i in range(k):
        import bmesh

        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
        me = bpy.data.meshes.new("rock")
        bm.to_mesh(me)
        bm.free()
        v = np.zeros(len(me.vertices) * 3)
        me.vertices.foreach_get("co", v)
        v = v.reshape(-1, 3)
        o = 31.7 * i + 3
        # Chipped facets first, then grain.
        for _ in range(9):
            d = RNG.normal(size=3)
            d /= np.linalg.norm(d)
            e = v @ d - u(0.55, 0.85)
            v = v - np.outer(np.maximum(e, 0) * 0.92, d)
        nrm = v / np.linalg.norm(v, axis=1)[:, None]
        v = v + nrm * (0.22 * fbm(v * 1.1, 4, off=o) + 0.05 * fbm(v * 7, 3, off=o))[:, None]
        v *= (1, u(0.7, 0.95), flat * u(0.8, 1.1))
        me.vertices.foreach_set("co", v.ravel())
        me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
        me.attributes.new("val", "FLOAT", "POINT").data.foreach_set("value", np.full(len(v), u()))
        me.materials.append(m_stone(kind, moss=moss, pit=0.6))
        out.append(bpy.data.objects.new("rock", me))
    return out


# ---------------------------------------------------------------- trees
def grow(points, root, bf=0.35, step=0.35, wiggle=0.25, sag=0.0):
    """Cheapest-path tree (Cuntz): every point joins the skeleton where distance + path back is least."""
    P, parent, plen = [np.asarray(p, float) for p in root], [-1] + list(range(len(root) - 1)), [0.0]
    for i in range(1, len(P)):
        plen.append(plen[-1] + np.linalg.norm(P[i] - P[i - 1]))
    top = len(P) - 1
    plen = [0.0 if i <= top else x for i, x in enumerate(plen)]
    joinable = [i >= top - 1 for i in range(len(P))]
    for q in points:
        A = np.array(P)
        d = np.linalg.norm(A - q, axis=1) + bf * np.array(plen)
        up = q[2] - A[:, 2]
        d = d + np.where(up < -0.4, 2.5 * -up, 0) + np.where(joinable, 0, 1e6)
        j = int(np.argmin(d))
        a, D = P[j], np.linalg.norm(q - P[j])
        n = max(1, int(D / step))
        # Leave the parent along its own direction, then curve to the point.
        pd = P[j] - P[parent[j]] if parent[j] >= 0 else np.array((0, 0, 1.0))
        pd = pd / (np.linalg.norm(pd) + 1e-9)
        c = a + pd * D * 0.38
        off, prev = u(0, 99), j
        for k in range(1, n + 1):
            t = k / n
            x = (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * q
            env = math.sin(math.pi * t) * wiggle * min(1, D / 3)
            x = x + env * np.array([fbm([(D * t * 0.7, off, i * 9.1)], 2)[0] for i in range(3)]) * 2 - (0, 0, sag * D * math.sin(math.pi * t))
            P.append(x)
            parent.append(prev)
            plen.append(plen[prev] + np.linalg.norm(x - P[prev]))
            joinable.append(True)
            prev = len(P) - 1
    return np.array(P), np.array(parent)


def pipe_radii(parent, tip=0.012, e=2.35):
    acc = np.zeros(len(parent))
    kids = np.zeros(len(parent), int)
    for i in range(len(parent) - 1, -1, -1):
        if kids[i] == 0:
            acc[i] = tip**e
        if parent[i] >= 0:
            acc[parent[i]] += acc[i]
            kids[parent[i]] += 1
    return acc ** (1 / e)


def chains(parent, r):
    ch = [[] for _ in parent]
    for i, p in enumerate(parent):
        if p >= 0:
            ch[p].append(i)
    out, stack = [], [(0, None)]
    while stack:
        s, par = stack.pop()
        c = ([par] if par is not None else []) + [s]
        while ch[c[-1]]:
            k = sorted(ch[c[-1]], key=lambda i: -r[i])
            stack += [(j, c[-1]) for j in k[1:]]
            c.append(k[0])
        out.append((c, par is not None))
    return out


def ellipsoid_points(c, rad, n, zmin=-0.3):
    """Even points on the upper skin of an ellipsoid, with normals."""
    d = RNG.normal(size=(n * 3, 3))
    d /= np.linalg.norm(d, axis=1)[:, None]
    d = d[d[:, 2] > zmin][:n]
    nrm = d / np.asarray(rad)
    nrm /= np.linalg.norm(nrm, axis=1)[:, None]
    return c + d * rad, nrm


def banyan(H=14.0, a=11.2, b=8.6, base=6.2, trunk_r=1.25, clumps=58, twigs=230, sd=3, islandR=None, pillars=(), ground=0.7, roots=150, crown=1.0, stem=2.5):
    """The aal: clumped dome, sinuous limbs, fused strand trunk, hanging and rooted aerial roots."""
    seed(sd)
    # Clump centres: dart throwing on a low dome, a few inside.
    C, tries = [], 0
    while len(C) < clumps and tries < 60000:
        tries += 1
        d = RNG.normal(size=3)
        d[2] = abs(d[2])
        d /= np.linalg.norm(d)
        k = u(0.80, 0.93) if u() < 0.86 else u(0.35, 0.7)
        c = np.array((d[0] * a * k, d[1] * b * k, base + 0.75 + d[2] * (H - base - 2.0) * k))
        c[2] += 1.2 * fbm([c * 0.2], 2, off=sd)[0]
        # Lift the front rim and the middle so the limbs show under the leaves.
        c[2] = max(c[2], base + 0.75 + 0.34 * max(0, -c[1]) + 1.9 * (1 - smooth(2.5, 7.0, np.hypot(c[0], c[1]))))
        if all(np.linalg.norm((c - q) * (1, 1, 1.35)) > 2.3 * (60 / clumps) ** 0.33 for q in C):
            C.append(c)
    C = np.array(C)
    rad = np.stack([u(1.25, 2.2, len(C)), u(1.25, 2.0, len(C)), u(0.8, 1.2, len(C))], -1) * crown
    # Skeleton.
    fork = ground + stem
    pts = sorted([c - (0, 0, r[2] * 0.45) for c, r in zip(C, rad)], key=lambda q: np.linalg.norm(q - (0, 0, fork)))
    sub = []
    for c, r in zip(C, rad):
        for _ in range(16):
            d = RNG.normal(size=3)
            d /= np.linalg.norm(d)
            d[2] = abs(d[2]) * 0.9 - 0.15
            sub.append(c + d * r * u(0.45, 0.85))
    RNG.shuffle(sub)
    root = [(0, 0, ground), (0.05, 0, ground + stem * 0.45), (0.0, 0.05, fork - 0.35), (0, 0, fork)]
    P, par = grow(pts, root, bf=0.42, step=0.4, wiggle=0.55, sag=0.02)
    P2, par2 = grow_more(P, par, sub, 0.25, 0.3, 0.25)
    r = pipe_radii(par2, 0.017, 2.2)
    r[:4] = np.minimum(r[:4], 0.9)
    r = np.minimum(r * 1.12, 0.5)
    g = Geo()
    limbs = []
    for c, forked in chains(par2, r):
        p = P2[c]
        rr = r[c].copy()
        if forked:
            rr[0] = min(rr[0], rr[1] * 1.35)
        if len(p) > 3:
            for _ in range(2):
                p[1:-1] = 0.25 * p[:-2] + 0.5 * p[1:-1] + 0.25 * p[2:]
        if rr[0] > 0.06:
            limbs.append((p, rr))
            n = max(4, int(len(p) * 2.5))
            k = np.linspace(0, len(p) - 1, n)
            q = resample(p, n) if len(p) > 2 else p
            rq = np.interp(np.linspace(0, len(p) - 1, len(q)), np.arange(len(p)), rr)
            rq = rq * (1 + 0.13 * fbm(q * 1.7, 2, off=5))
            tube(g, q, rq, 14, 0.5)
        else:
            tube(g, p, rr, 5, 0.4, 0, False)
    g.build("limbs", m_bark())
    trunk(limbs, fork, trunk_r, ground)
    # Leaves.
    tw = [rosette(int(u(9, 13)), 0.235, 0.122, m_leaf()) for _ in range(12)]
    figs = m_plain("#a8321f", 0.4, 0.5, var=0.25, scale=20)
    for o in tw[:1]:
        fig(o, figs)
    Q, R, S, K = [], [], [], []
    for c, rd in zip(C, rad):
        # Each clump has its own age: fresh yellow-green, mid, or deep old green. The sunny side runs fresher.
        ct = RNG.choice([-0.24, -0.1, 0.04, 0.24], p=[0.24, 0.32, 0.28, 0.16]) + u(-0.05, 0.05) - 0.017 * c[0]
        q, nn = ellipsoid_points(c, rd, int(twigs * rd[0] * rd[1] / 3.2), -0.42)
        # Break the skin of every clump so no edge reads as a ball.
        q = q + nn * (0.42 * fbm(q * 0.95, 3, off=11))[:, None] * 1.3 - nn * (np.abs(RNG.normal(size=len(q))) * 0.22)[:, None]
        keep = fbm(q * 0.62, 2, off=77) > -0.2
        for x, m in zip(q[keep], nn[keep]):
            d = m * (1, 1, 0.8) + (0, 0, 0.55) + RNG.normal(size=3) * 0.28
            Q.append(x)
            R.append(aim(d))
            S.append(u(0.75, 1.25))
            K.append(ct + (0.2 if u() < 0.09 else 0))
    instancer("canopy", Q, R, np.array(S), tw, tint=K)
    aerial(limbs, islandR, pillars, ground, roots)
    return C, limbs


def fig(ob, mat):
    """Banyan figs: small red pairs at the twig end."""
    g = Geo()
    for _ in range(int(u(2, 5))):
        v, f = rblock((0.05, 0.05, 0.05), 0.024, 5)
        a = u(0, TAU)
        g.add(xf(v, (math.cos(a) * 0.05, math.sin(a) * 0.05, u(-0.06, 0.06))), f)
    o = g.build("figs", mat)
    with bpy.context.temp_override(active_object=ob, object=ob, selected_editable_objects=[ob, o], selected_objects=[ob, o]):
        bpy.context.scene.collection.objects.link(ob)
        bpy.ops.object.join()
        bpy.context.scene.collection.objects.unlink(ob)


def grow_more(P, par, pts, bf, step, wiggle):
    """Second pass: twigs join the nearest limb, small and quick."""
    P, par = list(P), list(par)
    for q in pts:
        A = np.array(P)
        d = np.linalg.norm(A - q, axis=1) + np.where(A[:, 2] - q[2] > 0.6, 2, 0)
        d[:3] = 1e6
        j = int(np.argmin(d))
        a, D = P[j], np.linalg.norm(q - P[j])
        n, prev = max(1, int(D / step)), j
        for k in range(1, n + 1):
            t = k / n
            x = a + (q - a) * t + (0, 0, 0.16 * D * math.sin(math.pi * t)) + RNG.normal(size=3) * 0.05 * (t < 1)
            P.append(x)
            par.append(prev)
            prev = len(P) - 1
    return np.array(P), np.array(par)


def trunk(limbs, fork, R, ground, strands=38):
    """Strands fused by a voxel remesh: buttress roots, waist, then up and along the limbs."""
    g = Geo()
    lines = []
    main = [(p, r) for p, r in limbs if np.linalg.norm(p[0][:2]) < 0.6 and len(p) > 6 and r[0] > 0.13]
    # A limb that starts at the trunk foot is the leader; use only its part above the fork.
    main = [(p[p[:, 2] > fork - 0.3], r[p[:, 2] > fork - 0.3]) for p, r in main]
    arcs = [np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]) for p, _ in main]
    dirs = [math.atan2(*np.array([np.interp(2.2, d, p[:, 1]), np.interp(2.2, d, p[:, 0])])) for (p, _), d in zip(main, arcs)]
    for i in range(strands):
        a = i / strands * TAU + u(-0.08, 0.08)
        tw = u(-0.6, 0.6)
        reach = u(1.9, 2.7) * R if i % 3 == 0 else u(1.25, 1.7) * R
        rr = u(0.09, 0.3) * R
        H = fork - ground
        key = [(reach * 1.18, ground - 0.35, 0), (reach, ground - 0.02, 0.02), (reach * 0.72, ground + 0.2 * H, 0.1), (1.04 * R, ground + 0.48 * H, 0.35), (0.92 * R, ground + 0.75 * H, 0.7), (0.9 * R, fork, 1.0)]
        p = [np.array((math.cos(a + tw * t) * q, math.sin(a + tw * t) * q, z)) for q, z, t in key]
        k = min(range(len(main)), key=lambda j: abs(math.remainder(dirs[j] - a - tw, TAU)) + u(0, 0.35))
        (lp, lr), d = main[k], arcs[k]
        phi = u(0, TAU)
        for dist in (1.0, 1.8, 2.7, u(3.2, 5.0)):
            if dist > d[-1] * 0.9:
                break
            c = np.array([np.interp(dist, d, lp[:, j]) for j in range(3)])
            off = np.interp(dist, d, lr) * 0.72
            tan = lp[min(len(lp) - 1, int(np.searchsorted(d, dist)))] - lp[0]
            tan /= np.linalg.norm(tan) + 1e-9
            sx = np.cross(tan, (0, 0, 1.0))
            sx /= np.linalg.norm(sx) + 1e-9
            p.append(c + sx * math.cos(phi) * off + np.cross(sx, tan) * math.sin(phi) * off)
            phi += u(-0.7, 0.7)
        p = np.array(p)
        p[1:6, :2] *= u(0.84, 1.1)
        p[1:6, :2] += RNG.normal(size=(5, 2)) * 0.05 * R
        n = 14 * len(p) // 2
        end = lr[0] * 0.42
        w = np.interp(np.linspace(0, len(p) - 1, n), [0, 1, 2, 3, 4, 5, len(p)], [rr, rr * 1.1, rr * 1.25, rr, rr * 0.9, rr * 0.85, end * 0.6])
        p = resample(p, n)
        tube(g, p, w * (1 + 0.15 * fbm(p * 2.2, 2, off=i)), 10)
        lines.append(p)
    core = np.array([(0, 0, ground - 0.3), (0, 0, ground + 0.8), (0, 0, fork - 0.2), (0, 0, fork + 0.25)])
    tube(g, resample(core, 20), np.linspace(0.95, 0.5, 20) * R, 24)
    for (p, rr), d in zip(main, arcs):
        k = max(3, int(np.searchsorted(d, 4.0)))
        q = resample(p[:k], k * 3)
        tube(g, q, np.interp(np.linspace(0, k - 1, len(q)), np.arange(len(p)), rr) * 1.0, 14)
        lines.append(q)
    ob = g.build("trunk", m_bark())
    md = ob.modifiers.new("fuse", "REMESH")
    md.mode = "VOXEL"
    md.voxel_size = 0.03
    sm = ob.modifiers.new("soft", "SMOOTH")
    sm.iterations = 1
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = bpy.data.meshes.new_from_object(ev)
    ob.modifiers.clear()
    ob.data = me
    v = np.zeros(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", v)
    v = v.reshape(-1, 3).astype(float)
    nn = np.zeros(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("normal", nn)
    nn = nn.reshape(-1, 3)
    # Grain: offset from the nearest strand's axis, plus a tenth of the distance along it. It only jumps
    # between strands, where there is a groove anyway.
    A = np.concatenate(lines)
    T = np.concatenate([frames(l)[0] for l in lines])
    S = np.concatenate([np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(l, axis=0), axis=1))]) for l in lines])
    I = np.concatenate([np.full(len(l), i) for i, l in enumerate(lines)])
    kd = KDTree(len(A))
    for i, p in enumerate(A):
        kd.insert(p, i)
    kd.balance()
    k = np.array([kd.find(p)[1] for p in v])
    along = np.einsum("ij,ij->i", v - A[k], T[k])
    q = v - A[k] - T[k] * along[:, None]
    q[:, 2] += (S[k] + along) * 0.1
    q += (I[k] * 3.71)[:, None]
    v += nn * (0.05 * fbm(q * 3.2, 4, 0.55, 3) + 0.02 * fbm(q * 11, 2, off=8))[:, None]
    me.vertices.foreach_set("co", v.astype(np.float32).ravel())
    for nm in ("flow", "val", "uvm"):
        if nm in me.attributes:
            me.attributes.remove(me.attributes[nm])
    me.attributes.new("flow", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", q.astype(np.float32).ravel())
    me.attributes.new("core", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", A[k].astype(np.float32).ravel())  # for build.py
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    if not me.materials:
        me.materials.append(m_bark())
    me.update()


def aerial(limbs, islandR, pillars, ground, n):
    pts, rr = [], []
    for p, r in limbs:
        k = (np.linalg.norm(p[:, :2], axis=1) > 2.3) & (p[:, 2] > ground + 3.4) & (r > 0.035)
        pts += list(p[k])
        rr += list(r[k])
    pts, rr = np.array(pts), np.array(rr)
    g = Geo()

    def drop(top, bot, r0, r1, sides=6, wob=0.09):
        L = np.linalg.norm(top - bot)
        m = max(6, int(L * 5))
        t = np.linspace(0, 1, m)[:, None]
        o = u(0, 99)
        q = top + (bot - top) * t
        q[:, 0] += wob * np.sin(np.pi * t[:, 0]) * fbm(np.stack([t[:, 0] * L * 0.9, 0 * t[:, 0] + o, 0 * t[:, 0]], -1), 3) * 2
        q[:, 1] += wob * np.sin(np.pi * t[:, 0]) * fbm(np.stack([t[:, 0] * L * 0.9, 0 * t[:, 0] + o + 50, 0 * t[:, 0]], -1), 3) * 2
        tube(g, q, r0 + (r1 - r0) * t[:, 0] + 0.15 * r0 * fbm(q * 3, 2), sides, u(0.2, 0.9))
        return q

    # Curtains: groups hang from the same stretch of limb.
    done = 0
    while done < n and len(pts):
        c = pts[RNG.integers(len(pts))]
        near = pts[np.linalg.norm(pts - c, axis=1) < 1.1]
        for _ in range(int(u(3, 9))):
            q = near[RNG.integers(len(near))] + RNG.normal(size=3) * (0.09, 0.09, 0)
            ln = (q[2] - ground) * u(0.18, 0.72) ** 1.15
            b = q - (u(-0.05, 0.05), 0, ln)
            r0 = u(0.012, 0.03)
            e = drop(q, b, r0, r0 * 0.5, 5, 0.05)
            for _ in range(int(u(0, 4))):  # frayed tip
                drop(e[-3], e[-1] + RNG.normal(size=3) * (0.06, 0.06, 0.03) - (0, 0, u(0.1, 0.35)), r0 * 0.45, 0.004, 4, 0.02)
            done += 1
    for x, y, w in pillars:  # roots that made it to the ground
        d = np.linalg.norm(pts[:, :2] - (x, y), axis=1) + 0.25 * np.abs(pts[:, 2] - 6)
        top = pts[int(np.argmin(d))]
        foot = np.array((x, y, islandR(x, y) if islandR else ground))
        for i in range(int(u(8, 13))):
            o = RNG.normal(size=2) * w * 0.8
            r = w * u(0.12, 0.62)
            t_, f_ = top + (o[0] * 1.5, o[1] * 1.5, 0), foot + (o[0], o[1], -0.12)
            q = drop(t_, f_, r * 0.8, r, 9, 0.12)
            for _ in range(2):  # toes
                a = u(0, TAU)
                tube(g, resample([f_ + (0, 0, 0.5), f_ + (math.cos(a) * w * 0.9, math.sin(a) * w * 0.9, 0.2), f_ + (math.cos(a) * w * 2.4, math.sin(a) * w * 2.4, 0.02)], 8), np.linspace(r * 0.7, r * 0.2, 8), 7)
    g.build("aerial", m_bark("#5a4433", "#a68a6b", 0.25, 2.0))


def palm(loc, H=8.0, lean=(1.0, 0.0), sd=1, L=3.0, fronds=24, nuts=True, scale=1.0, mat=None):
    """Coconut palm: ringed leaning trunk, fronds with folded drooping leaflets."""
    seed(sd)
    loc = np.asarray(loc, float)
    t = np.linspace(0, 1, 46)
    lx, ly = lean
    p = np.stack([lx * (t**1.7) * 1.0, ly * (t**1.7), H * t], -1) + np.stack([0.12 * np.sin(t * 5 + sd), 0.1 * np.sin(t * 4 + 2), 0 * t], -1) * scale
    g = Geo()
    ring = 0.12 * np.abs(np.sin(t * H * 5.5)) ** 0.5
    rad = (0.13 + 0.12 * np.exp(-t * 14) - 0.03 * t) * scale
    tt = np.linspace(0, 1, 260)
    P = np.stack([np.interp(tt, t, p[:, i]) for i in range(3)], -1)
    R = np.interp(tt, t, rad) * (0.94 + 0.12 * (1 - (tt * H * 6 % 1)) ** 2)
    tube(g, loc + P, R, 16)
    g.build("palmtrunk", m_bark("#5a5044", "#b0a28d", 0.35, 1.3, 0.5))
    top = loc + P[-1]
    lm = mat or m_leaf("#28441a", "#56772a", "#a9b24a", veins=0.0, trans=0.42, rough=0.36)
    variants = [frond(L * scale, d, lm) for d in (0.5, 0.95, 1.4, 1.9)]
    Q, E, S, I = [], [], [], []
    for i in range(fronds):
        k = i / (fronds - 1)
        a = i * 2.399 + u(-0.2, 0.2)
        el = 1.35 - 1.75 * k**0.85 + u(-0.1, 0.1)
        d = np.array((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)))
        x = Vector(d)
        side = Vector((-math.sin(a), math.cos(a), 0))
        z = x.cross(side)
        m = Matrix((x, side, z)).transposed()
        m = m @ Matrix.Rotation(u(-0.35, 0.35), 3, "X")
        Q.append(top + d * 0.1 * scale)
        E.append(tuple(m.to_euler()))
        S.append(u(0.85, 1.1))
        I.append(min(3, int(k * 4 * u(0.8, 1.1))))
    instancer(f"palm{sd}_{len(bpy.data.objects)}", Q, E, np.array(S), variants, I)
    g = Geo()
    for i in range(14):  # fibre boots
        a = i * 2.399
        d = np.array((math.cos(a), math.sin(a), 0))
        tube(g, [top + d * 0.05 * scale - (0, 0, 0.25 * scale), top + d * 0.17 * scale, top + d * 0.32 * scale + (0, 0, 0.18 * scale)], np.array((0.07, 0.06, 0.03)) * scale, 6, u())
    g.build("boots", m_bark("#6b5334", "#a88a55", 0.0, 2.0))
    if nuts:
        g = Geo()
        for i in range(9):
            a, z = u(0, TAU), u(-0.35, -0.05)
            v, f = rblock((0.27, 0.23, 0.31), 0.11, 7)
            g.add(xf(v * scale, top + np.array((math.cos(a) * 0.27, math.sin(a) * 0.27, z)) * scale, a), f, None, u())
        g.build("nuts", m_leaf("#4a5a20", "#7c8a33", "#c19a3c", veins=0, trans=0.0, rough=0.35))
    return top


def frond(L, droop, mat, leaflets=62):
    g = Geo()
    t = np.linspace(0, 1, 30)
    ang = -droop * t**1.4
    x = np.cumsum(np.cos(ang)) / 30 * L
    z = np.cumsum(np.sin(ang)) / 30 * L
    c = np.stack([x, 0.06 * L * np.sin(t * 2.2) * u(-1, 1), z], -1)
    tube(g, c, np.linspace(0.032, 0.006, 30) * L / 3, 6, 0.95, 0, False)
    tan = frames(c)[0]
    for j in range(leaflets):
        s = 0.14 + 0.86 * j / leaflets
        i = s * 29
        p = np.array([np.interp(i, np.arange(30), c[:, k]) for k in range(3)])
        T = tan[int(i)]
        ln = L * 0.27 * (math.sin(math.pi * min(1, s * 0.78 + 0.16)) ** 0.7) * u(0.85, 1.1)
        up = np.cross(T, (0, 1.0, 0))
        up = -up if up[2] < 0 else up
        for sg in (-1, 1):
            sw = 0.55 + 0.75 * s  # sweep towards the tip
            d = np.array((0, sg, 0.0)) + T * sw + up * 0.32
            d = d / np.linalg.norm(d)
            k = np.linspace(0, 1, 6)
            hang = u(0.45, 0.95) * (0.55 + droop * 0.3)
            q = p + np.outer(k * ln, d) + np.stack([0 * k, 0 * k, -hang * ln * k**2.1], -1)
            wd = np.cross(d, up)
            wd = wd / (np.linalg.norm(wd) + 1e-9) * L * 0.0085
            w = (np.sin(np.pi * np.clip(k * 0.8 + 0.2, 0, 1)) ** 0.6)[:, None]
            v = np.stack([q - wd * w, q + up * -0.006 * L / 3, q + wd * w], 1).reshape(-1, 3)
            g.add(v, grid_faces(6, 3), np.tile([(0.5, 0.5, 0)], (18, 1)), np.clip(0.35 + 0.35 * np.repeat(k, 3) + u(-0.22, 0.22), 0, 1))
    return g.build("frond", mat, link=False)


# ---------------------------------------------------------------- land and water
class Island:
    def __init__(self, rx=9.6, ry=6.4, h=0.75, sd=1, bank=0.55, rough=0.16, mound=0.25, kind="earth", bare=None, shape=None):
        self.rx, self.ry, self.h, self.sd, self.bank, self.rough, self.mound, self.kind = rx, ry, h, sd, bank, rough, mound, kind
        self.bare = bare or (lambda x, y: 0 * x)
        self.shape = shape or (lambda x, y, z: z)

    def edge(self, a):
        """Shoreline radius at angle a."""
        a = np.asarray(a, float)
        e = 1 / np.sqrt((np.cos(a) / self.rx) ** 2 + (np.sin(a) / self.ry) ** 2)
        c = np.stack([np.cos(a) * 1.4, np.sin(a) * 1.4, 0 * a + self.sd * 3.7], -1).reshape(-1, 3)
        return e * (1 + self.rough * fbm(c, 4).reshape(a.shape) * 1.4)

    def z(self, x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r, a = np.hypot(x, y), np.arctan2(y, x)
        s = self.edge(a) - r  # metres inland
        p = np.stack([x, y, 0 * x + self.sd], -1).reshape(-1, 3)
        n = fbm(p * 0.45, 4).reshape(x.shape)
        top = self.h * (1 + 0.45 * n) + self.mound * np.clip(1 - (r / self.edge(a)) ** 2, 0, 1) + 0.03 * fbm(p * 2.5, 3).reshape(x.shape)
        w = self.bank * (1 + 0.6 * fbm(p * 0.8, 2, off=9).reshape(x.shape))
        z = -0.55 + (top + 0.55) * smooth(-w * 0.55, w, s) ** 0.8
        return self.shape(x, y, z)

    def at(self, x, y):
        return float(self.z(np.array([x]), np.array([y]))[0])

    def build(self):
        na, nr = 900, 210
        a = np.arange(na) / na * TAU
        e = self.edge(a)
        s = np.concatenate([np.linspace(0, 0.8, 90, endpoint=False), np.linspace(0.8, 1.05, nr - 90)])
        X = (np.cos(a) * e)[None] * s[:, None]
        Y = (np.sin(a) * e)[None] * s[:, None]
        Z = self.z(X, Y)
        v = np.stack([X, Y, Z], -1).reshape(-1, 3)
        # Undercut and roughen the bank.
        st = (smooth(0.86, 0.97, s) * (1 - smooth(1.0, 1.05, s)))[:, None].repeat(na, 1).ravel()
        d = np.stack([np.tile(np.cos(a), nr), np.tile(np.sin(a), nr), np.zeros(nr * na)], -1)
        v += d * (st * (0.32 * fbm(v * 1.3, 4, 0.6, 21) + 0.07 * fbm(v * 6, 3, off=4)) * min(1, self.bank * 2))[:, None]
        bare = np.clip(self.bare(X, Y), 0, 1).ravel()
        Geo().add(v, grid_faces(nr, na, True), None, bare).build("land", m_ground(self.kind))
        return self

    def scatter_points(self, n, inside=0.1, avoid=None, zmin=0.18):
        """Random (x, y, z) on the land, at least `inside` metres from the shore."""
        out = []
        while len(out) < n:
            x, y = u(-1.15, 1.15, n) * self.rx, u(-1.15, 1.15, n) * self.ry
            r, a = np.hypot(x, y), np.arctan2(y, x)
            k = self.edge(a) - r > inside
            if avoid is not None:
                k &= ~avoid(x, y)
            z = self.z(x, y)
            k &= z > zmin
            out += list(zip(x[k], y[k], z[k]))
        return np.array(out[:n])

    def grass(self, n=9000, avoid=None, scale=1.0, **kw):
        p = self.scatter_points(n, 0.02, avoid, 0.3)
        # Patchy height: short lawns and longer drifts.
        k = 0.65 + 0.8 * smooth(-0.25, 0.5, fbm(p * 0.7, 3, off=3))
        edge = self.edge(np.arctan2(p[:, 1], p[:, 0])) - np.hypot(p[:, 0], p[:, 1])
        k *= 1 + 0.7 * np.exp(-edge / 0.35)
        R = np.stack([u(-0.18, 0.18, n), u(-0.18, 0.18, n), u(0, TAU, n)], -1)
        instancer("grass", p - (0, 0, 0.01), R, k * u(0.8, 1.25, n) * scale, grass_tufts(**kw))

    def shore(self, n=110, size=(0.1, 0.42), kind="rock", gaps=0.0, skip=None):
        """Stones along the waterline, half sunk."""
        a = np.sort(u(0, TAU, n))
        if gaps:
            a = a[fbm(np.stack([np.cos(a) * 2, np.sin(a) * 2, 0 * a + 5], -1), 2) > gaps]
        r = self.edge(a) + RNG.normal(size=len(a)) * 0.12 + 0.05
        x, y = np.cos(a) * r, np.sin(a) * r
        if skip is not None:
            k = ~skip(x, y)
            x, y = x[k], y[k]
        m = len(x)
        s = size[0] + (size[1] - size[0]) * u(0, 1, m) ** 2.2
        P = np.stack([x, y, u(-0.05, 0.12, m) * s / 0.3], -1)
        R = np.stack([u(-0.4, 0.4, m), u(-0.4, 0.4, m), u(0, TAU, m)], -1)
        instancer("shore", P, R, s, rocks(kind=kind))

    def water(self, near=5.5, far=3.2, side=4.0, deep="#3f7f76", body="#80c0b6", seedoff=0.0, extra=None):
        """Real reflecting water that fades to nothing away from the bank."""
        n = 420
        W, Hh = max([self.rx + side + 2.5] + [abs(e[0]) + e[2] + side + 1.5 for e in extra or ()]), self.ry + max(near, far) + 2.5
        x, y = np.linspace(-W, W, n), np.linspace(-Hh, Hh, n)
        X, Y = np.meshgrid(x, y, indexing="ij")
        r, a = np.hypot(X, Y), np.arctan2(Y, X)
        d = np.maximum(r - self.edge(a) - 0.75, 0)
        if extra is not None:  # things standing in the water carry their own patch
            for ex, ey, er in extra:
                d = np.minimum(d, np.maximum(np.hypot(X - ex, Y - ey) - er, 0))
        # Reach differs by direction: long towards the viewer, short behind.
        c, s_ = np.cos(a), np.sin(a)
        reach = np.sqrt((c * side * (1 - 0.7 * np.maximum(s_, 0) ** 0.5)) ** 2 + (s_ * np.where(s_ < 0, near, far)) ** 2)
        p = np.stack([X * 0.35, Y * 0.35, 0 * X + 3 + seedoff], -1).reshape(-1, 3)
        k = d / reach * (1 + 0.22 * fbm(p, 3).reshape(X.shape))
        m = (1 - smooth(0.0, 1.0, k)) ** 1.25 * (1 - smooth(-0.5, 3.5, Y))  # nothing above the page's horizon
        uv = np.stack([d / 3.0, d * 0, d * 0], -1).reshape(-1, 3)
        Geo().add(np.stack([X, Y, 0 * X], -1).reshape(-1, 3), grid_faces(n, n), uv, m.ravel()).build("water", m_water(deep, body))


@once
def m_water(deep, body):
    """Opaque water. How far it has faded goes to the `fade` AOV, so the soft edge has no render noise."""
    s = Sh("water")
    p = s.pos()
    q = s.n("Mapping", None, Vector=p, Scale=(0.55, 1.0, 1.0)).outputs[0]
    h = s.math("ADD", s.math("MULTIPLY", s.noise(q, 1.5, 3, 0.5, 0.3), 1.0), s.math("MULTIPLY", s.noise(q, 6.0, 2, 0.5), 0.16))
    nrm = s.bump(h, 0.35, 0.05)
    near = s.rng(s.sep(s.attr("uvm", "Vector"))[0], 0.0, 0.7)
    col = s.mix(near, hexc(deep), hexc(body))
    col = s.mix(s.rng(s.sep(p)[1], -7.0, 1.0), col, hexc("#bcdcd5"))
    dif = s.n("BsdfDiffuse", None, Color=col, Normal=nrm).outputs[0]
    em = s.n("Emission", None, Color=col, Strength=0.8).outputs[0]
    bodysh = s.n("MixShader", None, i0=0.85, i1=dif, i2=em).outputs[0]
    gl = s.n("BsdfGlossy", None, Color=(0.74, 0.93, 0.90, 1), Roughness=0.03, Normal=nrm).outputs[0]
    aov = s.t.nodes.new("ShaderNodeOutputAOV")
    aov.aov_name = "fade"
    s.t.links.new(s.math("SUBTRACT", 1.0, s.attr("val")), aov.inputs["Value"])
    return s.end(s.n("MixShader", None, i0=0.84, i1=bodysh, i2=gl).outputs[0])


def fade_pass():
    """Compositor: alpha - fade. Exact on partly covered edge pixels, where alpha x (1 - fade) leaves a hairline."""
    sc = bpy.context.scene
    a = sc.view_layers[0].aovs.add()
    a.name, a.type = "fade", "VALUE"
    t = bpy.data.node_groups.new("fade", "CompositorNodeTree")
    t.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl, go = t.nodes.new("CompositorNodeRLayers"), t.nodes.new("NodeGroupOutput")
    sub, inv, sa = t.nodes.new("ShaderNodeMath"), t.nodes.new("ShaderNodeMath"), t.nodes.new("CompositorNodeSetAlpha")
    sub.operation, inv.operation, inv.use_clamp = "SUBTRACT", "DIVIDE", True
    t.links.new(rl.outputs["Alpha"], sub.inputs[0])
    t.links.new(rl.outputs["fade"], sub.inputs[1])
    t.links.new(sub.outputs[0], inv.inputs[0])
    t.links.new(rl.outputs["Alpha"], inv.inputs[1])
    t.links.new(rl.outputs["Image"], sa.inputs["Image"])
    t.links.new(inv.outputs[0], sa.inputs["Alpha"])
    t.links.new(sa.outputs[0], go.inputs[0])
    sc.compositing_node_group = t


# ---------------------------------------------------------------- small builds
def boat(g, L=6.2, B=1.15, D=0.5, rise=0.55, mats=(0, 1), stations=60, planks=5):
    """Country canoe hull along x, water at z = 0. mat 0 hull, 1 trim."""
    t = np.linspace(-1, 1, stations)
    hb = B / 2 * (1 - np.abs(t) ** 2.6) ** 0.75 + 0.012
    sheer = D * 0.62 + rise * np.abs(t) ** 3.4 * np.where(t > 0, 1.0, 0.72)
    keel = -0.2 + (sheer + 0.2 - 0.09) * np.abs(t) ** 5.5
    a = np.linspace(-1, 1, 25)
    for inner in (0, 1):
        k = 1 - 0.05 * inner
        s = np.sign(a) * np.abs(a) ** 0.85
        Y = hb[:, None] * np.sin(s * np.pi / 2)[None] * k
        c = 1 - np.cos(s * np.pi / 2)
        lap = 0.0 if inner else 0.012 * (1 - (np.abs(a) * planks % 1))
        Y = Y + np.sign(a) * lap
        Z = (keel + 0.045 * inner)[:, None] + (sheer - keel - 0.045 * inner)[:, None] * c[None] ** 0.8
        X = np.repeat((t * L / 2 * (1 - 0.012 * inner))[:, None], 25, 1)
        f = grid_faces(stations, 25)
        uv = np.stack([X, Y * 1.0 + 3, Z], -1).reshape(-1, 3)
        g.add(np.stack([X, Y, Z], -1).reshape(-1, 3), f if inner else f[:, ::-1], uv, np.tile(0.3 + 0.4 * (np.floor(np.abs(a) * planks) % 2), stations), np.tile((1.0, 0, 0), (stations * 25, 1)), mats[0])
    for sg in (-1, 1):
        p = np.stack([t * L / 2, sg * (hb + 0.012), sheer + 0.012], -1)
        tube(g, p, 0.026, 6, 0.8, mats[1])
    for k in (-0.55, -0.12, 0.35):
        i = int((k + 1) / 2 * (stations - 1))
        box(g, (t[i] * L / 2, 0, sheer[i] - 0.09), (0.2, hb[i] * 1.94, 0.035), mat=mats[1], grain=1)
    for sg, i in ((-1, 0), (1, stations - 1)):  # stem posts
        e = np.array((t[i] * L / 2, 0, sheer[i]))
        tube(g, resample([e + (-sg * 0.35, 0, -0.5), e + (-sg * 0.06, 0, -0.22), e + (sg * 0.05, 0, 0.14)], 10), np.linspace(0.035, 0.05, 10), 8, 0.3, mats[1])
    return hb, sheer, keel, t


# ---------------------------------------------------------------- rig
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _cache.clear()


def rig(width=30.0, look=(0, 0, 5.0), elev=13.0, lens=85, res=(900, 600), sun=10.5, fill=0.5, sun_el=28, sun_az=(-0.98, -0.16), transparent=True, azim=0.0, exposure=0.32, soft=1.6, dof=None, mirror=1.35):
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("cam")
    cam.lens, cam.sensor_width = lens, 36
    cam.sensor_fit = "HORIZONTAL"
    d = width * lens / 36
    cam.clip_end = d * 6 + 500
    o = bpy.data.objects.new("cam", cam)
    e, az = math.radians(elev), math.radians(azim)
    look = Vector(look)
    o.location = look + Vector((math.sin(az) * math.cos(e), -math.cos(az) * math.cos(e), math.sin(e))) * d
    o.rotation_euler = (look - o.location).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
    sc.camera = o
    if dof:
        cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, dof[0], dof[1]
    l = bpy.data.lights.new("sun", "SUN")
    l.energy, l.angle, l.color = sun, math.radians(soft), (1.0, 0.80, 0.55)
    s = bpy.data.objects.new("sun", l)
    sx, sy = np.array(sun_az) / np.hypot(*sun_az)
    s.rotation_euler = Vector((sx, sy, math.tan(math.radians(sun_el)))).to_track_quat("Z", "Y").to_euler()
    sc.collection.objects.link(s)
    w = bpy.data.worlds.new("sky")
    sc.world = w
    w.use_nodes = True
    T = w.node_tree
    bg = next(n for n in T.nodes if n.type == "BACKGROUND")
    tc, sp, rp = T.nodes.new("ShaderNodeTexCoord"), T.nodes.new("ShaderNodeSeparateXYZ"), T.nodes.new("ShaderNodeValToRGB")
    T.links.new(tc.outputs["Generated"], sp.inputs[0])
    T.links.new(sp.outputs[2], rp.inputs[0])
    T.links.new(rp.outputs[0], bg.inputs[0])
    cr = rp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.0, hexc("#dcebe6")
    cr.elements[1].position, cr.elements[1].color = 0.75, hexc("#86b4c8")
    m = cr.elements.new(0.25)
    m.color = hexc("#bcd8dc")
    # Reflections see the bright page sky; the soft fill light stays lower so shade keeps its depth.
    lp, mr = T.nodes.new("ShaderNodeLightPath"), T.nodes.new("ShaderNodeMapRange")
    T.links.new(lp.outputs["Is Glossy Ray"], mr.inputs[0])
    mr.inputs[3].default_value, mr.inputs[4].default_value = fill, mirror
    T.links.new(mr.outputs[0], bg.inputs[1])
    sc.render.engine = "CYCLES"
    c = sc.cycles
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for dv in prefs.devices:
        dv.use = dv.type == "OPTIX"
    c.device = "GPU"
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.012
    c.use_denoising, c.denoiser, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "ACCURATE"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 10, 5, 4, 8, 24
    c.sample_clamp_indirect = 6
    c.caustics_reflective = c.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    vs = sc.view_settings
    vs.view_transform, vs.look, vs.exposure = "AgX", "AgX - Medium High Contrast", exposure
    r = sc.render.image_settings
    r.file_format, r.color_mode, r.color_depth, r.compression = "PNG", "RGBA", "16", 30
    return o


def render(name, spp=32, scale=1.0, frame=1):
    """Render to the watched folder as ####.png with the progress page's _job.json."""
    out = f"D:/f1/renders/aalcare-islands/{name}"
    os.makedirs(out, exist_ok=True)
    sc = bpy.context.scene
    sc.cycles.samples = spp
    sc.render.resolution_percentage = int(scale * 100)
    with open(f"{out}/_job.json", "w") as f:
        json.dump({"name": f"aalcare-islands/{name}", "out_dir": out, "start": frame, "end": frame, "mode": "still", "pid": os.getpid(), "started": time.time()}, f)
    if "water" in bpy.data.materials:
        fade_pass()
    sc.render.filepath = f"{out}/{frame:04d}.png"
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED {sc.render.filepath} {time.time() - t:.0f}s")
