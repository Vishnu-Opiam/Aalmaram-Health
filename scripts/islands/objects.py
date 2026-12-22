"""Clouds, far shore, foreground leaves, small objects and the under-tree plate."""
import hashlib

import lib

from stories import *


def bounce(z=0.0, col="#d8cdb4", size=60):
    """Unseen card under an object: soft light from below, grounded shading, no shadow in the cut-out."""
    g = Geo()
    s = size / 2
    g.add([(-s, -s, z), (s, -s, z), (s, s, z), (-s, s, z)], [(0, 1, 2, 3)])
    o = g.build("card", m_plain(col, 0.95, 0.0, var=0.0, bump=0.0))
    o.visible_camera = False


def contact(z=0.0, size=60):
    """Soft contact shadow in the cut-out: a shadow catcher that sees the sky but not the sun."""
    g = Geo()
    s = size / 2
    g.add([(-s, -s, z), (s, -s, z), (s, s, z), (-s, s, z)], [(0, 1, 2, 3)])
    o = g.build("catcher", m_plain("#d8cdb4", 0.95, 0.0, var=0.0, bump=0.0))
    o.is_shadow_catcher = True
    col = bpy.data.collections.new("no_sun")
    col.objects.link(o)
    sun = bpy.data.objects["sun"]
    sun.light_linking.receiver_collection = col
    col.collection_objects[0].light_linking.link_state = "EXCLUDE"


def haze(col, amt):
    """Distance: every shader made so far mixes towards the sky."""
    for m in bpy.data.materials:
        t = m.node_tree
        out = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL")
        src = out.inputs["Surface"].links[0].from_socket
        e, mx = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeMixShader")
        e.inputs[0].default_value = hexc(col)
        mx.inputs[0].default_value = amt
        t.links.new(src, mx.inputs[1])
        t.links.new(e.outputs[0], mx.inputs[2])
        t.links.new(mx.outputs[0], out.inputs["Surface"])
    lib._cache.clear()  # anything nearer gets fresh shaders


def top_objects():
    sc = bpy.context.scene.collection
    return {o for o in sc.objects}


def dup(obs, loc, rz=0.0, k=1.0):
    M = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Scale(k, 4)
    for o in obs:
        c = o.copy()
        c.matrix_world = M @ o.matrix_world
        bpy.context.scene.collection.objects.link(c)


# ---------------------------------------------------------------- clouds
def cloud(sd, W, H, D, puffs, res, look_w, dens=1.6, wisp=0.55, erode=0.0, veil_k=0.09, N=None):
    import openvdb

    seed(sd)
    N = N or H  # size the billows are scaled to
    vx = max(W, 2.2 * H) / 270
    nx, ny, nz = int(W * 1.25 / vx), int(D * 1.4 / vx), int(H * 1.5 / vx)
    ax = [(np.arange(n) - n / 2) * vx for n in (nx, ny)] + [(np.arange(nz)) * vx - H * 0.2]
    # The density takes minutes to compute, so it is kept: same inputs, same file.
    key = hashlib.md5(repr((sd, W, H, D, puffs, dens, wisp, erode, veil_k, N, vx)).encode()).hexdigest()[:8]
    path = f"D:/f1/renders/aalcare-islands/_cache_cloud{sd}_{key}.vdb"
    if not os.path.exists(path):
        out = np.zeros((nx, ny, nz), np.float32)
        Yg, Zg = np.meshgrid(ax[1], ax[2], indexing="ij")
        for i in range(nx):  # slice by slice keeps memory small
            p = np.stack([np.full(Yg.size, ax[0][i]), Yg.ravel(), Zg.ravel()], -1)
            warp = np.stack([fbm(p * 0.42 / (N / 6), 2, off=o) for o in (3, 40, 80)], -1) * N * 0.10
            q = p + warp
            d = np.full(len(p), -9.0)
            for cx, cy, cz, r, sq in puffs:
                e = 1 - np.sqrt(((q[:, 0] - cx) / r) ** 2 + ((q[:, 1] - cy) / r) ** 2 + ((q[:, 2] - cz) / (r * sq)) ** 2)
                m = np.maximum(d, e * r)
                d = np.where(np.abs(d - e * r) < 0.5, m + 0.12 * (0.5 - np.abs(d - e * r)), m)
            near = d > -N * 0.34
            n, w = np.zeros(len(p)), np.full(len(p), -9.0)
            if near.any():
                k = 6 / N
                qn, pn = q[near], p[near]
                bil = lambda x, o: 1 - 2.6 * np.abs(perlin(x + o))  # rounded heads, sharp creases
                n[near] = N * (0.085 * bil(qn * 0.75 * k, 9) + 0.045 * bil(qn * 1.7 * k, 31) + 0.02 * bil(qn * 3.6 * k, 57) + 0.034 * fbm(pn * 5.5 * k, 3, 0.6, off=5))
                # Torn, thin vapour round the body, drawn out along the wind.
                w[near] = d[near] + N * (0.0 + 0.62 * fbm(pn * (0.42, 0.9, 1.1) * k, 5, 0.62, off=90))
            f = d + n - erode
            base = smooth(-N * 0.05, N * 0.13, p[:, 2] + 0.5 * n)  # flat, soft foot
            edge = N * (0.03 + wisp * 0.10 * smooth(-0.1, 0.45, fbm(p * 0.5 * 6 / N, 2, off=70)))
            body = smooth(0, 1, f / edge) * dens
            veil = smooth(0, N * 0.22, w) * dens * veil_k * smooth(-N * 0.16, N * 0.1, p[:, 2])
            out[i] = np.maximum(body * base, veil).reshape(ny, nz)
        g = openvdb.FloatGrid()
        g.copyFromArray(out)
        g.name = "density"
        g.transform = openvdb.createLinearTransform(vx)
        openvdb.write(path, grids=[g])
    v = bpy.data.volumes.new("cloud")
    v.filepath = path
    o = bpy.data.objects.new("cloud", v)
    o.location = (ax[0][0], ax[1][0], ax[2][0])
    bpy.context.scene.collection.objects.link(o)
    s = Sh("cloud")
    nd = s.n("VolumePrincipled", None, Density=1.0, Anisotropy=0.35)
    nd.inputs["Color"].default_value = (0.985, 0.985, 0.985, 1)
    s.t.links.new(nd.outputs[0], s.out.inputs["Volume"])
    v.materials.append(s.m)
    rig(width=look_w, look=(0, 0, H * 0.42), elev=4, res=res, sun=15.0, fill=0.8, sun_el=42, sun_az=(-0.92, -0.30), exposure=0.0)
    bpy.context.scene.view_settings.view_transform = "AgX"
    bpy.context.scene.view_settings.look = "AgX - High Contrast"
    bpy.context.scene.view_settings.exposure = 0.45
    next(o for o in bpy.data.lights).color = (1.0, 0.95, 0.88)
    c = bpy.context.scene.cycles
    c.volume_bounces, c.max_bounces = 14, 16
    c.volume_step_rate = 1.0
    c.adaptive_threshold = 0.02
    w = bpy.context.scene.world.node_tree
    rp = next(n for n in w.nodes if n.type == "VALTORGB").color_ramp
    for e, h in zip(rp.elements, ("#cfe0e8", "#c6dcea", "#a9cde2")):
        e.color = hexc(h)


def puff_row(W, H, n, r0, flat=0.8, peak=0.0, pw=0.35, depth=0.35):
    """Billows along a flat foot, rising to a peak."""
    P = []
    for i in range(n):
        x = u(-0.5, 0.5)
        env = math.exp(-(((x - peak) / pw) ** 2))
        r = r0 * (0.45 + 0.75 * env) * u(0.75, 1.2)
        z = u(0, 1) ** 0.8 * max(0, H * (0.2 + 0.8 * env) - r * 1.1) + r * 0.45
        P.append((x * (W - 2 * r), u(-depth, depth) * r0 * 2, z, r, flat * u(0.85, 1.1)))
    return P


def cloud_1():
    seed(101)
    cloud(101, 26, 8, 9, puff_row(25, 7.6, 26, 2.3, 0.85, 0.12, 0.15) + puff_row(23, 5.6, 22, 2.0, 0.85, -0.2, 0.13) + puff_row(26, 2.6, 26, 1.5, 0.7, 0.0, 0.6), (2000, 1000), 31, 4.5)


def cloud_2():
    seed(207)
    P = puff_row(13, 9.6, 30, 1.9, 0.9, 0.04, 0.17) + puff_row(14, 6.4, 20, 1.7, 0.88, -0.22, 0.14) + puff_row(15, 4.6, 14, 1.5, 0.85, 0.3, 0.12) + puff_row(17, 2.4, 18, 1.25, 0.7, 0.0, 0.6)
    cloud(207, 18, 9.8, 7, P, (1700, 1250), 21, 4.5, 0.7, N=6.4)


def cloud_3():
    """A long drift: a low heaped head to the left, torn pieces thinning out behind it."""
    seed(303)
    P = []
    # (centre x, foot z, half length, height) of each piece
    for cx, z, L, h in ((-6.5, 0.9, 5.6, 2.9), (1.6, 1.2, 3.2, 1.7), (7.0, 1.7, 2.4, 1.05), (11.3, 1.95, 1.5, 0.6), (-13.3, 1.2, 1.3, 0.55)):
        for _ in range(int(9 + 5 * L)):
            t = u(-1, 1)
            top = h * (1 - abs(t) ** 1.8) * u(0.45, 1.0)
            r = max(0.32, 0.55 * top)
            P.append((cx + t * L, u(-0.7, 0.7), z + 0.55 * top + 0.12 * math.sin(cx + 2 * t), r * u(0.9, 1.25), 0.72))
    cloud(303, 31, 5, 5, P, (2000, 560), 35, 2.6, 1.3, 0.05, 0.4, N=3.3)


# ---------------------------------------------------------------- far shore
def palms_kit(k=5, sd=70):
    kits = []
    for i in range(k):
        n0 = top_objects()
        seed(sd + i)
        palm((0, 0, 0), u(8.5, 13), (u(-2.0, 2.0), u(-0.5, 0.5)), sd + i, u(2.9, 3.4), 24)
        kits.append(list(top_objects() - n0))
    for kit in kits:
        for o in kit:
            bpy.context.scene.collection.objects.unlink(o)
    return kits


def bush_kit(k=3, sd=90, leafm=None):
    kits = []
    lm = leafm or m_leaf("#24411f", "#466b2d", "#86a048", veins=0, trans=0.35)
    for i in range(k):
        n0 = top_objects()
        seed(sd + i)
        tw = [rosette(9, 0.55, 0.3, lm, 0.2) for _ in range(3)]
        P, R = [], []
        for _ in range(9):
            c = np.array((u(-2.2, 2.2), u(-1.2, 1.2), u(0.7, 3.4)))
            q, n = ellipsoid_points(c, np.array((1.7, 1.4, 1.2)) * u(0.7, 1.1), 90, -0.6)
            q += n * (0.5 * fbm(q, 2, off=i))[:, None]
            P += list(q)
            R += [aim(m + (0, 0, 0.5) + RNG.normal(size=3) * 0.3) for m in n]
        instancer(f"bush{i}", P, R, u(0.8, 1.3, len(P)), tw, tint=u(-0.15, 0.15, len(P)))
        kit = list(top_objects() - n0)
        kits.append(kit)
        for o in kit:
            bpy.context.scene.collection.objects.unlink(o)
    return kits


def shoreline(x0, x1, y, n, n_b, seed_=5, land=1.0):
    kits, bs = palms_kit(), bush_kit()
    seed(seed_)
    # Palms stand in groves with open sky between; a second, smaller row sits further back.
    grove = lambda x: fbm([(x * 0.05, 3, seed_)], 3)[0]
    for i in range(n):
        x = x0 + (x1 - x0) * (i + u(-0.6, 1.6)) / n
        if grove(x) > -0.16 or u() < 0.12:
            dup(kits[int(u(0, 5))], (x, y + u(1, 16), 0.3), u(0, TAU), u(0.62, 1.2) * (1 + 0.35 * max(0, grove(x))))
    for i in range(n_b):
        x = x0 + (x1 - x0) * (i + u(-0.8, 1.8)) / n_b
        k = u(0.35, 0.95) + (u(0.5, 1.15) if u() < 0.22 else 0)
        dup(bs[int(u(0, 3))], (x, y + u(1, 10), -0.1), u(-0.5, 0.5), k)
    g = Geo()
    X = np.linspace(x0 - 5, x1 + 5, 500)
    pr = [(0.0, -0.2), (0.0, 0.0), (0.5, 0.35), (2.0, 0.6), (24.0, 0.9)]
    v = np.stack([np.stack([X, y - 0.5 + a + 0 * X, b + (0.15 * fbm(np.stack([X * 0.5, 0 * X, 0 * X + b], -1), 3) if b > 0 else 0 * X)], -1) for a, b in pr], 1)
    g.add(v.reshape(-1, 3), grid_faces(500, 5)[:, ::-1], None, 0.1)
    g.build("strand", m_ground())


def little_house(x, y, w=6.0, d=4.5, h=2.8, wallc="#efe7d6"):
    g = Geo()
    wall(g, (x, y, h / 2 + 0.5), (w, d, h))
    box(g, (x - 0.9, y - d / 2 - 0.02, 1.5), (0.9, 0.06, 2.0), val=0.2, mat=1)
    for s in (-2.1, 1.0):
        box(g, (x + s, y - d / 2 - 0.02, 1.9), (0.8, 0.06, 1.0), val=0.2, mat=1)
    g.build("hut", [m_plain(wallc, 0.9), m_wood("#2f6464", "#6fa39b", 0.35)])
    gable(x - w / 2, x + w / 2, y - d / 2, y + d / 2, h + 0.5, 1.9, 0.7, wood=m_wood(*TEAK))


def far_shore():
    shoreline(-112, 112, 0, 118, 80)
    seed(3)
    little_house(-46, 1.5)
    little_house(38, 2.0, 7.5, 5)
    haze("#a4c6c8", 0.26)
    rig(width=196, look=(0, 0, 8.0), elev=1.6, res=(3400, 440))


# ---------------------------------------------------------------- foreground leaves
def spray(path, n, L, lm, out=0.10, k=(0.8, 1.2), detail=(12, 4), up=0.35, per=9):
    p = resample(path, 40)
    g = Geo()
    tube(g, p, np.linspace(0.022, 0.006, 40), 8)
    g.build("spray", m_bark("#5a4a34", "#94805c", 0.2, 2.0, 2.0))
    t = frames(p)[0]
    tw = [rosette(per, L, L * 0.52, lm, 0.12, (0.0, 0.9), detail) for _ in range(4)]
    P, R = [], []
    for i in range(n):
        j = int(6 + 33 * (i + u(0, 1)) / n)
        s = RNG.normal(size=3)
        P.append(p[j] + s * out * 0.3)
        R.append(aim(t[j] * 0.7 + s * 0.6 + (0, -0.35, up)))
    P.append(p[-1])
    R.append(aim(t[-1] + (0, -0.2, 0.2)))
    instancer(f"spray{len(bpy.data.objects)}", P, R, u(*k, len(P)), tw, tint=u(-0.2, 0.2, len(P)))


NEAR_LEAF = dict(dark="#17381c", mid="#33632a", light="#8fae44", veins=0.5, trans=0.4, rough=0.26, scale=3.0)


def near_rig(sd=0):
    rig(width=1.7, look=(0.85, 0, 1.275), elev=0, res=(1100, 1650), sun=7.0, fill=0.55, sun_el=42, sun_az=(-0.55, 0.45), dof=(1e4, 2.6))


def near_left():
    seed(71)
    lm = m_leaf(**NEAR_LEAF)
    Z = lambda *a: [np.array(p, float) for p in a]
    spray(Z((-0.5, 0.1, 1.6), (-0.1, 0, 1.85), (0.22, -0.05, 1.86), (0.45, -0.05, 1.70)), 5, 0.36, lm)
    spray(Z((-0.5, 0, 0.9), (-0.1, 0, 1.15), (0.3, -0.08, 1.22), (0.68, -0.1, 1.05)), 7, 0.38, lm)
    spray(Z((-0.5, 0.15, 0.3), (0.0, 0.1, 0.62), (0.45, 0, 0.72), (0.98, -0.05, 0.55)), 8, 0.38, lm)
    spray(Z((-0.3, 0.05, -0.3), (0.2, 0, 0.1), (0.7, -0.05, 0.28), (1.25, -0.05, 0.2)), 9, 0.36, lm)
    place([fern(13, 0.95) for _ in range(2)], [(0.15, -0.2, -0.12), (0.62, 0.1, -0.2), (1.1, 0.15, -0.3)], (1.0, 1.2), "nf")
    near_rig()


def near_right():
    seed(83)
    lm = m_leaf(**NEAR_LEAF)
    Z = lambda *a: [np.array((1.7 - x, y, z), float) for x, y, z in a]
    spray(Z((-0.5, 0, 0.75), (-0.1, 0, 1.0), (0.3, -0.08, 1.05), (0.62, -0.1, 0.9)), 7, 0.36, lm)
    spray(Z((-0.5, 0.15, 0.2), (0.0, 0.1, 0.5), (0.45, 0, 0.58), (0.95, -0.05, 0.4)), 8, 0.38, lm)
    spray(Z((-0.3, 0.05, -0.35), (0.2, 0, 0.0), (0.7, -0.05, 0.15), (1.2, -0.05, 0.08)), 9, 0.35, lm)
    fr = frond(1.3, 1.25, m_leaf("#25491d", "#4d7a2b", "#a3b84a", veins=0, trans=0.45, rough=0.3), 54)
    m = Matrix((Vector((-0.86, -0.1, 0.5)).normalized(), Vector((0.1, -1, 0)), Vector((0.5, 0.1, 0.86)).normalized())).transposed()
    instancer("nearfrond", [(1.92, 0.12, 1.5)], [tuple(m.to_euler())], [1.0], [fr])
    place([fern(13, 0.85)], [(1.5, -0.1, -0.15), (1.0, 0.1, -0.3)], (1.0, 1.2), "nf")
    near_rig()


def leaf_1():
    """One banyan leaf from above Built ten times life size."""
    seed(5)
    v, f, uv = leaf(2.4, 1.35, 90, 26, 0.10, 0.28, 0.010, 0.5, 0.05)
    x, y = uv[:, 0], uv[:, 1]
    # Real relief: midrib sunk, side veins pressed in, blade quilted between them.
    k = (x * 9.0 - np.abs(y) * 2.2) % 1
    d = np.minimum(np.abs(k - 0.5) / 0.5, 1)
    v[:, 2] += 0.022 * np.sqrt(d) * (1 - np.abs(y) ** 4) - 0.035 * np.exp(-((y / 0.045) ** 2))
    v[:, 2] += 0.05 * fbm(v * 0.9, 3, off=4)
    g = Geo()
    g.add(v, f, uv, 0.34 + 0.16 * fbm(v * 1.2, 2))
    st = resample([(-0.62, 0.05, 0.12), (-0.3, 0.02, 0.03), (0.0, 0, 0.0), (0.22, 0, -0.03)], 24)
    tube(g, st, np.linspace(0.045, 0.012, 24), 12, 0.9, 1)
    b = np.interp(np.linspace(0, 1, 40), x[uv[:, 1] == 0], v[uv[:, 1] == 0][:, 2])
    tube(g, np.stack([np.interp(np.linspace(0, 1, 40), x[uv[:, 1] == 0], v[uv[:, 1] == 0][:, 0]), 0 * b, b - 0.004], -1), np.linspace(0.024, 0.003, 40), 10, 0.9, 1)
    g.build("leaf", [m_leaf("#143417", "#2f6426", "#78a03a", veins=0.45, trans=0.10, rough=0.30, scale=0.9), m_plain("#b9bf6d", 0.45, 0.4, var=0.2)])
    bounce(-0.5)
    rig(width=3.35, look=(0.92, 0, -0.05), elev=66, azim=0, res=(1100, 800), sun=6.0, fill=0.6, sun_el=36)


# ---------------------------------------------------------------- objects
def obj_boat():
    seed(12)
    houseboat((0, 0, 0), 0.0, 14.0, 3.5)
    bounce(-0.55)
    rig(width=16.6, look=(0.0, 0, 1.0), elev=9, azim=-24, res=(1500, 900))
    contact(-0.21)


@once
def m_leather(a="#6e3f1f", b="#b57a45"):
    s = Sh("leather")
    p = s.pos()
    n, m = s.noise(p, 1.1, 6), s.noise(p, 9, 5)
    c = s.ramp(s.math("ADD", s.math("MULTIPLY", n, 0.65), s.math("MULTIPLY", m, 0.35)), [(0.32, hexc(a)), (0.6, hexc(b)), (0.8, hexc("#cfa06b"))])
    pt = s.n("NewGeometry").outputs["Pointiness"]
    c = s.mix(s.rng(pt, 0.505, 0.56, 0, 0.55), c, hexc("#dcb381"))
    v = s.n("TexVoronoi", None, Vector=p, Scale=90.0).outputs["Distance"]
    scr = s.noise(s.n("Mapping", None, Vector=p, Scale=(2, 2, 26), Rotation=(0.3, 0.2, 0)).outputs[0], 2.0, 4)
    h = s.math("ADD", s.math("MULTIPLY", v, 0.6), s.math("MULTIPLY", scr, 0.7))
    return s.end(s.bsdf(c, s.math("ADD", 0.38, s.math("MULTIPLY", m, 0.25)), s.bump(h, 0.12, 0.012), 0.45))


def obj_suitcase():
    """Built four times life size so grain and weave read."""
    seed(17)
    W, D, H = 2.5, 0.86, 1.72
    L, Ld, br = m_leather(), m_leather("#4a2814", "#83522d"), m_plain("#b98a3c", 0.28, 0.5, 1.0, var=0.3, scale=6, dirt="#6b4a1e")
    g = Geo()
    for sg in (-1, 1):  # two shells
        v, f = rblock((W, D / 2 - 0.012, H), 0.10, 21, 0.012, 1.2)
        g.add(v + (0, sg * D / 4, H / 2 + 0.05), f)
    box(g, (0, 0, H / 2 + 0.05), (W - 0.03, 0.05, H - 0.03), mat=1, bev=0.02)
    for x in (-0.72, 0.72):  # straps
        for (c, s) in (((x, -D / 2 - 0.006, H / 2 + 0.05), (0.17, 0.035, H + 0.02)), ((x, D / 2 + 0.006, H / 2 + 0.05), (0.17, 0.035, H + 0.02)), ((x, 0, H + 0.062), (0.17, D + 0.03, 0.035)), ((x, 0, 0.04), (0.17, D + 0.03, 0.035))):
            box(g, c, s, mat=1, bev=0.014, n=7)
        box(g, (x, -D / 2 - 0.035, H * 0.60), (0.18, 0.02, 0.05), mat=1, bev=0.01)
    for sx in (-1, 1):  # corner caps
        for sy in (-1, 1):
            for sz in (0, 1):
                v, f = rblock((0.34, D / 2 - 0.0, 0.34), 0.115, 13)
                v = v + (sx * (W / 2 - 0.155), sy * D / 4 * 1.03, 0.05 + 0.158 if sz == 0 else H + 0.05 - 0.158)
                g.add(v, f, None, 0.5, None, 1)
    g.build("case", [L, Ld])
    g = Geo()
    for x in (-0.72, 0.72):  # buckles
        z = H * 0.66
        q = [(x - 0.12, z - 0.075), (x + 0.12, z - 0.075), (x + 0.12, z + 0.075), (x - 0.12, z + 0.075), (x - 0.12, z - 0.075)]
        for a, b in zip(q, q[1:]):
            tube(g, [(a[0], -D / 2 - 0.045, a[1]), (b[0], -D / 2 - 0.045, b[1])], 0.016, 8)
        tube(g, [(x, -D / 2 - 0.05, z - 0.075), (x, -D / 2 - 0.055, z + 0.085)], 0.011, 8)
    for x in (-0.33, 0.33):  # handle rings
        k = np.linspace(0, TAU, 24)
        tube(g, np.stack([x + 0 * k, np.cos(k) * 0.055, H + 0.105 + np.sin(k) * 0.055], -1), 0.013, 8, cap=False)
        box(g, (x, 0, H + 0.062), (0.12, 0.13, 0.02), bev=0.008)
    for x in (-0.36, 0.36):  # latches
        box(g, (x * 1.02, -D / 2 - 0.012, H - 0.12), (0.19, 0.035, 0.12), bev=0.015, n=7)
        tube(g, [(x * 1.02, -D / 2 - 0.02, H - 0.13), (x * 1.02, -D / 2 - 0.045, H - 0.13)], 0.026, 16)
    g.build("brass", br)
    g = Geo()
    h = resample([(-0.33, 0, H + 0.13), (-0.27, 0, H + 0.26), (0, 0, H + 0.31), (0.27, 0, H + 0.26), (0.33, 0, H + 0.13)], 40)
    tube(g, h, 0.035 + 0.02 * np.sin(np.linspace(0, math.pi, 40)), 14, squash=1.35)
    g.build("handle", Ld)
    # Saddle stitch along the front seams.
    P, R = [], []
    for z in (0.11, H - 0.01):
        for x in np.arange(-W / 2 + 0.4, W / 2 - 0.36, 0.052):
            P.append((x, -D / 2 - 0.003, z))
            R.append((0, 0.12, 0))
    for x in (-W / 2 + 0.06, W / 2 - 0.06):
        for z in np.arange(0.42, H - 0.3, 0.052):
            P.append((x, -D / 2 - 0.0, z))
            R.append((0, math.pi / 2 + 0.12, 0))
    st = Geo()
    v, f = rblock((0.036, 0.012, 0.011), 0.005, 3)
    st.add(v, f)
    instancer("stitches", P, R, np.ones(len(P)), [st.build("st", m_plain("#e4cfa3", 0.9), link=False)])
    # Kasavu cloth over the top: cream cotton, gold border, folds that open as it falls.
    cx, cw = 0.12, 1.02

    def cloth(U, V):
        s = (V - 0.42) * 2.55
        half, zt = D / 2 + 0.075, H + 0.125
        x = cx + (U - 0.5) * cw * (1 + 0.05 * np.abs(s))
        rad = 0.10
        flat_ = half - rad
        a = np.clip((np.abs(s) - flat_) / rad, 0, math.pi / 2)
        dn = np.maximum(np.abs(s) - flat_ - rad * math.pi / 2, 0)
        y = np.sign(s) * (np.minimum(np.abs(s), flat_) + rad * np.sin(a))
        z = zt - rad * (1 - np.cos(a)) - dn
        on = np.exp(-((np.abs(x) / 0.36) ** 6)) * np.exp(-((s / 0.16) ** 2)) * 0.18  # over the handle
        w = np.minimum(dn * 1.6, 1)
        f_ = 0.045 * np.sin(U * 21 + 1.3 * np.sin(s * 2)) + 0.022 * np.sin(U * 47 + 1)
        y = y + np.sign(s) * (np.abs(f_) * w * 1.3 + 0.004)
        z = z + on + 0.012 * np.sin(U * 21 + s * 2) * (1 - w)
        x = x + 0.028 * np.cos(U * 21) * w
        return x, y, z

    cloth_grid(cloth, 150, 190, cw, 2.55, m_kasavu(cw, 2.55), thick=0.014)
    # Luggage tag on a green cord.
    g = Geo()
    v, f = rblock((0.34, 0.022, 0.56), 0.01, 15)
    hole = v[:, 2] > 0.14
    v[hole, 0] *= 1 - 0.55 * smooth(0.14, 0.28, v[hole, 2])
    tag = xf(v, (-0.86, -D / 2 - 0.10, H * 0.62), 0.05, rx=-0.05, ry=0.13)
    g.add(tag, f)
    g.build("tag", m_plain("#f3ead3", 0.85, 0.2, var=0.14, scale=2.5, bump=0.25))
    g = Geo()
    t = np.array((-0.86 + 0.028, -D / 2 - 0.115, H * 0.62 + 0.215))
    tube(g, resample([(-0.33, -0.05, H + 0.16), (-0.42, -0.28, H + 0.11), (-0.6, -D / 2 - 0.06, H - 0.06), (-0.78, -D / 2 - 0.09, H * 0.82), t], 40), 0.013, 8)
    tube(g, resample([(-0.33, 0.05, H + 0.16), (-0.45, -0.24, H + 0.12), (-0.68, -D / 2 - 0.06, H - 0.1), (-0.85, -D / 2 - 0.09, H * 0.83), t], 40), 0.013, 8)
    k = np.linspace(0, TAU, 20)
    tube(g, np.stack([t[0] + np.cos(k) * 0.03, 0 * k + t[1] - 0.0, t[2] + np.sin(k) * 0.03], -1), 0.010, 8, cap=False)
    g.build("cord", m_plain("#1f5a41", 0.8, 0.3, var=0.2, scale=30, bump=0.5))
    bounce(0.03)
    rig(width=3.5, look=(0, 0, 1.02), elev=13, azim=-24, res=(1100, 1000), fill=0.8)
    contact(0.045)


@once
def m_kasavu(w, l):
    s = Sh("kasavu")
    uv = s.sep(s.attr("uvm", "Vector"))
    e = s.math("MINIMUM", uv[1], s.math("SUBTRACT", l, uv[1]))
    side = s.math("MINIMUM", uv[0], s.math("SUBTRACT", w, uv[0]))
    band = s.math("MULTIPLY", s.math("GREATER_THAN", e, 0.07), s.math("LESS_THAN", e, 0.25))
    thin = s.math("MULTIPLY", s.math("GREATER_THAN", e, 0.30), s.math("LESS_THAN", e, 0.33))
    sd = s.math("MULTIPLY", s.math("GREATER_THAN", side, 0.02), s.math("LESS_THAN", side, 0.055))
    gold = s.math("MAXIMUM", s.math("MAXIMUM", band, thin), sd)
    q = s.attr("uvm", "Vector")
    wv = s.n("TexWave", {"wave_type": "BANDS", "bands_direction": "X"}, Vector=q, Scale=60.0).outputs[1]
    wv2 = s.n("TexWave", {"wave_type": "BANDS", "bands_direction": "Y"}, Vector=q, Scale=60.0).outputs[1]
    b = s.bump(s.math("ADD", wv, wv2), 0.12, 0.004)
    c = s.mix(s.rng(s.noise(q, 3, 4), 0.3, 0.7, 0, 0.18), hexc("#f5eedd"), hexc("#d9caa6"))
    cot = s.n("MixShader", None, i0=0.2, i1=s.bsdf(c, 0.9, b, 0.2, Sheen_Weight=0.2), i2=s.n("BsdfTranslucent", None, Color=c).outputs[0]).outputs[0]
    zari = s.bsdf(s.mix(wv, hexc("#b57f24"), hexc("#e3b75a")), 0.38, b, 0.5, Metallic=0.75)
    return s.end(s.n("MixShader", None, i0=gold, i1=cot, i2=zari).outputs[0])


@once
def m_appam():
    s = Sh("appam")
    r = s.sep(s.attr("uvm", "Vector"))[0]
    p = s.pos()
    n = s.noise(p, 3.2, 5)
    vo = s.n("TexVoronoi", None, Vector=p, Scale=13.0).outputs["Distance"]
    fine = s.n("TexVoronoi", None, Vector=p, Scale=34.0).outputs["Distance"]
    e = s.math("ADD", r, s.math("MULTIPLY", s.math("SUBTRACT", n, 0.5), 0.22))
    c = s.ramp(e, [(0.52, hexc("#fbf6e9")), (0.76, hexc("#f3dfb4")), (0.90, hexc("#cf8f45")), (1.0, hexc("#8a4a1c"))])
    holes = s.math("MULTIPLY", s.math("LESS_THAN", vo, s.rng(e, 0.72, 1.0, 0.0, 0.36)), s.math("GREATER_THAN", e, 0.70))
    pit = s.rng(fine, 0.05, 0.3, 1, 0)
    c = s.mix(s.math("MULTIPLY", pit, 0.16), c, hexc("#dcc99c"))
    b = s.bsdf(c, 0.55, s.bump(pit, -0.35, 0.03), 0.35, Subsurface_Weight=0.15, Subsurface_Scale=0.08)
    b = s.n("MixShader", None, i0=0.2, i1=b, i2=s.n("BsdfTranslucent", None, Color=c).outputs[0]).outputs[0]
    return s.end(s.n("MixShader", None, i0=holes, i1=b, i2=s.n("BsdfTransparent").outputs[0]).outputs[0])


def appam(x, y, z, R=0.72, rz=0.0, tilt=0.0):
    a = np.arange(160) / 160 * TAU
    r = np.linspace(0, 1, 70)
    edge = 1 + 0.045 * fbm(np.stack([np.cos(a) * 2.2, np.sin(a) * 2.2, 0 * a + x], -1), 4)
    X, Y = np.outer(r, np.cos(a) * edge) * R, np.outer(r, np.sin(a) * edge) * R
    rr = r[:, None]
    Z = 0.17 * np.exp(-((rr / 0.42) ** 2.6)) + 0.02 + 0.10 * smooth(0.72, 1.0, rr) + 0.03 * smooth(0.6, 1, rr) * fbm(np.stack([X * 4, Y * 4, 0 * X + z], -1).reshape(-1, 3), 3).reshape(X.shape)
    g = Geo()
    v = np.stack([X, Y, np.broadcast_to(Z, X.shape)], -1).reshape(-1, 3)
    g.add(xf(v, (x, y, z), rz, rx=tilt), grid_faces(70, 160, True), np.stack([np.repeat(r, 160), 0 * X.ravel(), 0 * X.ravel()], -1))
    o = g.build("appam", m_appam())
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.014


def obj_breakfast():
    """Ten times life size. Plate radius 1.5."""
    seed(29)
    g = Geo()
    lathe(g, resample([(0, 0, 0), (1.28, 0.0, 0), (1.36, 0.03, 0), (1.46, 0.155, 0), (1.535, 0.17, 0), (1.535, 0.20, 0), (1.44, 0.185, 0), (1.34, 0.06, 0), (1.26, 0.035, 0), (0, 0.035, 0)], 90)[:, :2], (0, 0, 0), 120)
    g.build("plate", m_plain("#c0913c", 0.24, 0.5, 1.0, var=0.22, scale=2.2, bump=0.06, dirt="#7a5623"))
    # Banana leaf cut to the plate.
    a, r = np.arange(200) / 200 * TAU, np.linspace(0, 1, 60)
    ed = 1.30 * (1 + 0.012 * np.sin(a * 5))
    X, Y = np.outer(r, np.cos(a) * ed), np.outer(r, np.sin(a) * ed)
    Z = 0.055 + 0.02 * fbm(np.stack([X, Y, 0 * X], -1).reshape(-1, 3) * 1.4, 3).reshape(X.shape) + 0.055 * smooth(0.86, 1, r)[:, None] - 0.03 * np.exp(-((Y / 0.045) ** 2))
    g = Geo()
    g.add(np.stack([X, Y, Z], -1).reshape(-1, 3), grid_faces(60, 200, True), np.stack([X, Y, 0 * X], -1).reshape(-1, 3))
    s = Sh("banana")
    uv = s.sep(s.attr("uvm", "Vector"))
    ay = s.math("ABSOLUTE", uv[1])
    ln = s.math("SINE", s.math("MULTIPLY", s.math("ADD", uv[0], s.math("MULTIPLY", ay, 0.25)), 95.0))
    n = s.noise(s.pos(), 1.7, 5)
    c = s.ramp(s.math("ADD", n, s.math("MULTIPLY", ln, 0.035)), [(0.3, hexc("#2c5a22")), (0.55, hexc("#4f8a32")), (0.8, hexc("#86ad45"))])
    c = s.mix(s.rng(ay, 0.02, 0.05, 0.75, 0), c, hexc("#b9cc78"))
    g.build("banana", s.end(s.bsdf(c, 0.28, s.bump(ln, 0.16, 0.012), 0.5)))
    appam(-0.42, -0.26, 0.10, 0.80, 0.3)
    appam(-0.12, 0.45, 0.17, 0.74, 2.0, 0.13)
    # Stew.
    bx, by = 0.74, -0.42
    g = Geo()
    lathe(g, resample([(0, 0, 0), (0.24, 0.0, 0), (0.36, 0.07, 0), (0.455, 0.29, 0), (0.475, 0.30, 0), (0.44, 0.285, 0), (0.34, 0.09, 0), (0, 0.04, 0)], 60)[:, :2], (bx, by, 0.09), 72)
    g.build("bowl", m_plain("#c9c6be", 0.2, 0.5, 1.0, var=0.12, scale=4, bump=0.03))
    a, r = np.arange(90) / 90 * TAU, np.linspace(0, 1, 40)
    X, Y = np.outer(r, np.cos(a)) * 0.43, np.outer(r, np.sin(a)) * 0.43
    Z = 0.335 + 0.014 * fbm(np.stack([X, Y, 0 * X], -1).reshape(-1, 3) * 6, 3).reshape(X.shape)
    g = Geo()
    g.add(np.stack([X + bx, Y + by, Z], -1).reshape(-1, 3), grid_faces(40, 90, True))
    s = Sh("stew")
    n = s.noise(s.pos(), 5, 4)
    g.build("stew", s.end(s.bsdf(s.ramp(n, [(0.35, hexc("#f1dfae")), (0.6, hexc("#f9f0d2"))]), 0.18, s.bump(s.noise(s.pos(), 9, 3), 0.3, 0.02), 0.5, Subsurface_Weight=0.2, Subsurface_Scale=0.05)))
    for col, k, sz in (("#d9731f", 9, (0.12, 0.10, 0.07)), ("#efd99a", 8, (0.13, 0.12, 0.09)), ("#5d8f35", 8, (0.15, 0.045, 0.045)), ("#8fbf5a", 7, (0.055, 0.055, 0.055))):
        g = Geo()
        for _ in range(k):
            t, q = u(0, TAU), 0.33 * math.sqrt(u())
            v, f = rblock(sz, min(sz) * 0.36, 7, 0.008, 12)
            g.add(xf(v, (bx + math.cos(t) * q, by + math.sin(t) * q, 0.35 + u(-0.01, 0.02)), u(0, 6), u(-0.4, 0.4), u(-0.4, 0.4)), f)
        g.build("veg", m_plain(col, 0.3, 0.5, var=0.12, scale=12, bump=0.1))
    cl = m_leaf("#1f3d1c", "#355f28", "#5d8a35", veins=0.3, trans=0.2, rough=0.3)
    g = Geo()
    for t, q in ((0.6, 0.15), (2.2, 0.2), (4.0, 0.12), (5.2, 0.25)):
        v, f, uv = leaf(0.2, 0.09, 9, 3, 0.2, 0.5)
        g.add(xf(v, (bx + math.cos(t) * q, by + math.sin(t) * q, 0.38), t * 1.7), f, uv, u())
    g.build("curryleaf", cl)
    # Coffee: steel tumbler standing in its davara.
    tx, ty = 1.98, 0.42
    st = m_plain("#cfccc5", 0.16, 0.5, 1.0, var=0.1, scale=3, bump=0.02)
    g = Geo()
    lathe(g, resample([(0, 0, 0), (0.36, 0, 0), (0.42, 0.05, 0), (0.45, 0.30, 0), (0.53, 0.33, 0), (0.53, 0.35, 0), (0.43, 0.325, 0), (0.395, 0.07, 0), (0, 0.035, 0)], 70)[:, :2], (tx, ty, 0), 80)
    lathe(g, resample([(0, 0, 0), (0.235, 0, 0), (0.25, 0.03, 0), (0.31, 0.90, 0), (0.365, 0.945, 0), (0.365, 0.965, 0), (0.30, 0.92, 0), (0.24, 0.06, 0), (0, 0.05, 0)], 70)[:, :2], (tx, ty, 0.05), 80)
    g.build("tumbler", st)
    a, r = np.arange(90) / 90 * TAU, np.linspace(0, 1, 40)
    X, Y = np.outer(r, np.cos(a)) * 0.303, np.outer(r, np.sin(a)) * 0.303
    Z = 0.05 + 0.86 + 0.03 * np.exp(-((r / 0.7) ** 4))[:, None] + 0.008 * fbm(np.stack([X, Y, 0 * X], -1).reshape(-1, 3) * 14, 3).reshape(X.shape)
    g = Geo()
    g.add(np.stack([X + tx, Y + ty, Z], -1).reshape(-1, 3), grid_faces(40, 90, True), np.stack([np.repeat(r, 90), 0 * X.ravel(), 0 * X.ravel()], -1))
    s = Sh("foam")
    vo = s.n("TexVoronoi", None, Vector=s.pos(), Scale=34.0).outputs["Distance"]
    n = s.noise(s.pos(), 6, 4)
    c = s.ramp(s.math("ADD", n, s.math("MULTIPLY", s.sep(s.attr("uvm", "Vector"))[0], 0.12)), [(0.35, hexc("#e9cfa4")), (0.62, hexc("#c08d57"))])
    c = s.mix(s.rng(vo, 0.0, 0.25, 0.3, 0), c, hexc("#8a5a30"))
    g.build("foam", s.end(s.bsdf(c, 0.4, s.bump(vo, -0.4, 0.02), 0.4)))
    bounce(-0.01, "#e6dcc4")
    rig(width=5.1, look=(0.42, 0, 0.2), elev=37, res=(1200, 900), fill=0.8, sun_el=38)
    contact(0.0)


def obj_car():
    """Arrivals board: teak frame and handle, cream panel, the banyan mark. No words."""
    seed(41)
    W, H = 3.0, 1.95
    n0 = set(bpy.data.objects)
    g = Geo()
    for z in (-1, 1):
        box(g, (0, 0, z * H / 2), (W + 0.16, 0.13, 0.16), bev=0.035, n=9)
    for x in (-1, 1):
        box(g, (x * W / 2, 0, 0), (0.16, 0.128, H - 0.12), bev=0.035, n=9, grain=2)
    lathe(g, resample([(0.07, -0.02, 0), (0.10, -0.06, 0), (0.075, -0.13, 0), (0.105, -0.22, 0), (0.12, -0.6, 0), (0.085, -1.02, 0), (0.11, -1.16, 0), (0.09, -1.24, 0), (0.0, -1.27, 0)], 60)[::-1][:, :2], (0, 0, -H / 2 - 0.05), 32)
    g.build("boardwood", m_wood("#5b3822", "#a9713f", 0.0, 0.42, 0.9))
    g = Geo()
    v, f = rblock((W - 0.13, 0.05, H - 0.13), 0.012, 15, 0.004, 1.5)
    g.add(v, f)
    g.build("panel", m_plain("#f3ead4", 0.72, 0.3, var=0.12, scale=1.6, bump=0.15))
    k = 0.030
    P = lambda x, y: ((x - 24) * k, -0.040, -(y - 25) * k)
    bz = lambda a, b, c, d: [tuple((1 - t) ** 3 * np.array(a) + 3 * (1 - t) ** 2 * t * np.array(b) + 3 * (1 - t) * t * t * np.array(c) + t**3 * np.array(d)) for t in np.linspace(0, 1, 24)]
    dome = bz((6, 22), (6, 14), (14, 8), (24, 8)) + bz((24, 8), (34, 8), (42, 14), (42, 22))[1:] + bz((42, 22), (42, 25), (39, 27), (36, 27))[1:] + [(24, 27), (12, 27)] + bz((12, 27), (9, 27), (6, 25), (6, 22))[1:]
    g = Geo()
    for ln in (dome, [(24, 27), (24, 42)], [(18, 42), (30, 42)], [(13, 27), (13, 36)], [(35, 27), (35, 36)], [(19, 27), (19, 33)], [(29, 27), (29, 33)]):
        tube(g, [P(*q) for q in ln], 0.034, 10)
    g.build("mark", m_plain("#1b4635", 0.5, 0.4, var=0.12))
    g = Geo()
    for x in (-1, 1):
        for z in (-1, 1):
            lathe(g, [(0, 0.012), (0.022, 0.008), (0.028, 0)], (0, 0, 0), 14)
            g.v[-1] = xf(g.v[-1], (x * W / 2, -0.066, z * H / 2), rx=math.pi / 2)
    g.build("pins", m_plain("#c19444", 0.25, 0.5, 1.0))
    M = Matrix.Rotation(0.09, 4, "Y") @ Matrix.Rotation(-0.10, 4, "X")
    for o in set(bpy.data.objects) - n0:
        o.matrix_world = M
    bounce(-2.6)
    rig(width=4.2, look=(0.0, 0, -0.55), elev=6, azim=-22, res=(1200, 1050), fill=0.8)


# ---------------------------------------------------------------- water strip
def water_1():
    n = 700
    X, Y = np.meshgrid(np.linspace(-26, 26, n), np.linspace(-24, 40, n), indexing="ij")
    g = Geo()
    g.add(np.stack([X, Y, 0 * X], -1).reshape(-1, 3), grid_faces(n, n))
    g.build("lake", m_lake(y0=-20, y1=20))
    rig(width=24, look=(0, 0, 0), elev=11, res=(2700, 900), transparent=False)


@once
def m_lake(near="#4f8f89", far="#b5d8d1", y0=-14.0, y1=26.0, rip=0.35, emi=0.6):
    s = Sh("lake")
    p = s.pos()
    q = s.n("Mapping", None, Vector=p, Scale=(0.5, 1.0, 1.0)).outputs[0]
    h = s.math("ADD", s.noise(q, 0.9, 4, 0.5, 0.4), s.math("MULTIPLY", s.noise(q, 5.0, 2, 0.5), 0.12))
    nrm = s.bump(h, rip, 0.09)
    c = s.mix(s.rng(s.sep(p)[1], y0, y1), hexc(near), hexc(far))
    body = s.n("MixShader", None, i0=emi, i1=s.n("BsdfDiffuse", None, Color=c, Normal=nrm).outputs[0], i2=s.n("Emission", None, Color=c, Strength=0.62).outputs[0]).outputs[0]
    gl = s.n("BsdfGlossy", None, Color=(0.93, 1, 0.98, 1), Roughness=0.03, Normal=nrm).outputs[0]
    return s.end(s.n("MixShader", None, i0=s.math("MULTIPLY", s.n("Fresnel", None, IOR=1.36, Normal=nrm).outputs[0], 1.2, True), i1=body, i2=gl).outputs[0])


# ---------------------------------------------------------------- under the tree
@once
def m_cane():
    """Pre-woven cane: real holes in a warm straw weave."""
    s = Sh("cane")
    uv = s.sep(s.attr("uvm", "Vector"))
    k = 62.0
    fx = s.math("SUBTRACT", s.math("FRACT", s.math("MULTIPLY", uv[0], k)), 0.5)
    fy = s.math("SUBTRACT", s.math("FRACT", s.math("MULTIPLY", uv[1], k)), 0.5)
    ax, ay = s.math("ABSOLUTE", fx), s.math("ABSOLUTE", fy)
    oct_ = s.math("MAXIMUM", s.math("MAXIMUM", ax, ay), s.math("MULTIPLY", s.math("ADD", ax, ay), 0.72))
    hole = s.math("LESS_THAN", oct_, 0.30)
    c = s.mix(s.noise(s.pos(), 9, 4), hexc("#b98a4c"), hexc("#ecd19a"))
    return s.end(s.n("MixShader", None, i0=hole, i1=s.bsdf(c, 0.45, s.bump(oct_, 0.5, 0.002), 0.4), i2=s.n("BsdfTransparent").outputs[0]).outputs[0])


def cane_chair(x, y, z, rz):
    """Colonial cane armchair: turned front legs, scrolled arms, raked cane back."""
    n0 = set(bpy.data.objects)
    g = Geo()
    w, sd, sh = 0.62, 0.60, 0.40
    for a in (-1, 1):
        lathe(g, [(0.018, 0), (0.026, 0.02), (0.02, 0.06), (0.03, 0.14), (0.034, 0.2), (0.022, 0.25), (0.036, 0.29), (0.036, 0.43), (0.024, 0.46), (0.03, 0.55), (0.022, 0.6), (0.03, 0.63)], (a * w / 2, -sd / 2, 0), 20, 0.5)
        # Back post: one long raked piece.
        tube(g, resample([(a * w / 2, sd / 2 + 0.10, 0), (a * w / 2, sd / 2, sh * 0.7), (a * w / 2, sd / 2 + 0.03, sh + 0.12), (a * w / 2 * 0.98, sd / 2 + 0.24, 1.02), (a * w / 2 * 0.98, sd / 2 + 0.29, 1.07)], 30), np.linspace(0.027, 0.022, 30), 12, 0.4)
        # Arm: broad, dipping, scrolled at the front.
        p = resample([(a * w / 2, sd / 2 + 0.115, 0.72), (a * (w / 2 + 0.02), 0.08, 0.655), (a * (w / 2 + 0.03), -sd / 2 + 0.05, 0.66), (a * (w / 2 + 0.03), -sd / 2 - 0.07, 0.64), (a * (w / 2 + 0.03), -sd / 2 - 0.085, 0.60)], 34)
        tube(g, p, 0.019 + 0.012 * np.sin(np.linspace(0.2, 2.9, 34)), 12, 0.7, squash=1.7)
        box(g, (a * w / 2, 0, sh - 0.035), (0.045, sd, 0.075), grain=1)
        box(g, (a * w / 2, 0.02, 0.17), (0.028, sd, 0.03), grain=1)
    box(g, (0, -sd / 2, sh - 0.035), (w, 0.045, 0.085))
    box(g, (0, sd / 2, sh - 0.035), (w, 0.045, 0.075))
    box(g, (0, 0.02, 0.17), (w, 0.028, 0.03))
    top = np.array((0, sd / 2 + 0.245, 1.03))
    tube(g, resample([(-w / 2, top[1], top[2] - 0.02), (-w / 4, top[1] + 0.012, top[2] + 0.028), (0, top[1] + 0.015, top[2] + 0.04), (w / 4, top[1] + 0.012, top[2] + 0.028), (w / 2, top[1], top[2] - 0.02)], 24), 0.026, 12, 0.5, squash=1.5)
    lo = np.array((0, sd / 2 + 0.045, sh + 0.12))
    box(g, lo, (w, 0.03, 0.05), rx=-0.3)
    g.build("chairwood", m_wood("#3b2012", "#80502c", 0.0, 0.34, 1.2))

    def back(U, V):
        X = (U - 0.5) * (w - 0.02)
        c = 0.028 * np.sin(np.pi * U)
        return X, lo[1] + (top[1] - lo[1]) * V + c, lo[2] + (top[2] - lo[2]) * V - 0.01

    cloth_grid(back, 20, 20, w, 0.6, m_cane(), "caneback", 0)
    cloth_grid(lambda U, V: ((U - 0.5) * w, (V - 0.5) * sd, sh - 0.004 - 0.014 * np.sin(np.pi * U) * np.sin(np.pi * V)), 20, 20, w, sd, m_cane(), "caneseat", 0)
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z")
    for o in set(bpy.data.objects) - n0:
        o.matrix_world = M


def tea_table(x, y, z):
    g = Geo()
    lathe(g, [(0.0, 0.50), (0.27, 0.50), (0.30, 0.508), (0.315, 0.525), (0.305, 0.54), (0.0, 0.545)], (x, y, z), 64)
    lathe(g, [(0.03, 0.10), (0.05, 0.13), (0.03, 0.18), (0.045, 0.27), (0.028, 0.36), (0.05, 0.44), (0.09, 0.495)], (x, y, z), 28)
    for i in range(3):
        a = i * TAU / 3 + 0.5
        d = np.array((math.cos(a), math.sin(a), 0))
        tube(g, resample([np.array((x, y, z + 0.17)), np.array((x, y, z + 0.15)) + d * 0.1, np.array((x, y, z + 0.05)) + d * 0.2, np.array((x, y, z + 0.02)) + d * 0.27], 14), np.linspace(0.03, 0.02, 14), 10)
    g.build("table", m_wood("#3b2012", "#80502c", 0.0, 0.3, 1.2))
    t = z + 0.546
    for gx, gy in ((-0.10, 0.02), (0.10, -0.06)):
        g = Geo()
        lathe(g, resample([(0, 0, 0), (0.028, 0, 0), (0.030, 0.004, 0), (0.037, 0.098, 0), (0.044, 0.104, 0), (0.044, 0.107, 0), (0.036, 0.100, 0), (0.029, 0.01, 0), (0, 0.008, 0)], 50)[:, :2] * 1.2, (x + gx, y + gy, t), 40)
        g.build("tumbler", m_plain("#cfccc5", 0.18, 0.5, 1.0, var=0.1, scale=30, bump=0.02))
        g = Geo()
        lathe(g, [(0.0426, 0.108), (0.0, 0.108)], (x + gx, y + gy, t), 32)
        g.build("tea", m_plain("#b06a35", 0.12, 0.5, var=0.05, scale=30, bump=0.0))


def under_tree():
    # Far bank first, so only it takes the haze.
    n0 = top_objects()
    shoreline(-150, 150, 0, 120, 90, 8)
    M = Matrix.Translation((0, 175, -0.95))
    for o in top_objects() - n0:
        o.matrix_world = M @ o.matrix_world
    haze("#c3dcd8", 0.58)
    seed(61)
    # Bank under our feet; water is 0.95 below it.
    n, m = 420, 260
    X, Y = np.meshgrid(np.linspace(-9, 9, n), np.linspace(0.8, 10.4, m), indexing="ij")
    sh = 8.3 + 0.5 * fbm(np.stack([X * 0.35, 0 * X, 0 * X], -1).reshape(-1, 3), 3).reshape(X.shape) - 0.35 * np.maximum(0, -X - 0.5) ** 1.15
    Z = 0.05 * fbm(np.stack([X, Y, 0 * X], -1).reshape(-1, 3) * 0.8, 4).reshape(X.shape) - 1.3 * smooth(-0.35, 0.6, Y - sh)
    bare = np.clip(1 - np.hypot((X - 1.9) / 2.2, (Y - 5.4) / 1.6) * 0.8 + 0.25 * fbm(np.stack([X, Y, 0 * X], -1).reshape(-1, 3), 3).reshape(X.shape), 0, 1)
    g = Geo()
    g.add(np.stack([X, Y, Z], -1).reshape(-1, 3), grid_faces(n, m), None, bare.ravel())
    g.build("bank", m_ground("earth"))
    i = RNG.integers(0, n * m, 90000)
    k = (Y.ravel()[i] - sh.ravel()[i] < 0.12) & (bare.ravel()[i] < 0.42) & (np.abs(X.ravel()[i]) < Y.ravel()[i] * 0.72 + 0.6)
    i = i[k][:26000]
    P = np.stack([X.ravel()[i], Y.ravel()[i], Z.ravel()[i]], -1) + RNG.normal(size=(len(i), 3)) * (0.02, 0.02, 0)
    R = np.stack([u(-0.2, 0.2, len(P)), u(-0.2, 0.2, len(P)), u(0, TAU, len(P))], -1)
    k = 0.45 + 0.6 * smooth(-0.3, 0.4, fbm(P * 0.9, 3))
    edge = np.exp(-np.abs(P[:, 1] - sh.ravel()[i]) / 0.3)
    instancer("lawn", P, R, k * (1 + 0.9 * edge), grass_tufts(5, 40, (0.05, 0.13), 0.05, w=0.0035))
    g = Geo()
    g.add([(-400, 6, -0.95), (400, 6, -0.95), (400, 900, -0.95), (-400, 900, -0.95)], [(0, 1, 2, 3)])
    g.build("lake", m_lake("#8dc0b8", "#cfe4df", 12, 120, 0.22, 0.55))
    cane_chair(1.12, 5.45, 0.0, -0.62)
    cane_chair(2.55, 5.6, 0.0, 0.72)
    tea_table(1.84, 5.2, 0.0)
    # The canopy over us: dark leaves along the top, roots hanging, light coming through.
    lm = m_leaf("#1c3a1c", "#3a6529", "#9bb446", veins=0.4, trans=0.5, rough=0.3, scale=2.0)
    tw = [rosette(int(u(9, 12)), 0.23, 0.125, lm, 0.15, detail=(8, 3)) for _ in range(6)]
    P, K = [], []
    while len(P) < 3400:
        x, y, z = u(-7, 7), u(2.2, 9.5), u(2.2, 5.6)
        # Frame top in world height at this depth, then a scalloped lower edge that comes down at the sides.
        a = x / (y * 0.6)
        low = 1.55 + y * (0.355 - 0.10 * smooth(0.55, 1.05, abs(a)) - 0.075 * smooth(0.25, 1.0, a) + 0.045 * fbm([(x * 0.7, y * 0.5, 2)], 3)[0])
        if z > low and z < low + 1.5:
            P.append((x, y, z))
            K.append(u(-0.25, 0.15))
    instancer("overhead", P, [aim((u(-0.7, 0.7), u(-0.9, 0.3), u(-0.35, 1.0))) for _ in P], u(0.75, 1.25, len(P)), tw, tint=K)
    lim = [(resample([(5.4, 7.0, 0.0), (4.6, 6.7, 2.6), (2.6, 6.2, 3.55), (-0.6, 5.8, 3.85), (-4.5, 5.6, 4.1)], 60), np.linspace(0.2, 0.06, 60)), (resample([(-6.5, 8.0, 4.0), (-3.0, 7.4, 4.5), (0.4, 7.6, 4.4)], 40), np.linspace(0.13, 0.04, 40))]
    g = Geo()
    for p, r in lim:
        tube(g, p, r * (1 + 0.12 * fbm(p * 1.7, 3)), 18)
    for j in range(46):
        q = lim[0][0] if j % 3 else lim[1][0]
        t = q[int(u(2 if j % 3 else 0, len(q) - 1))]
        ln = u(0.5, 1.7) if abs(t[0]) < 3.4 else u(1.0, 3.2)
        r0 = u(0.006, 0.017)
        s = np.linspace(0, 1, 26)
        o = u(0, 99)
        v = t + np.outer(s, (u(-0.1, 0.1), 0, -ln)) + np.stack([0.05 * fbm(np.stack([s * 3, 0 * s + o, 0 * s], -1), 3) * s, 0 * s, 0 * s], -1) + RNG.normal(size=3) * (0.1, 0.05, 0)
        tube(g, v, r0 * (1 - 0.55 * s), 7, u())
    for j in range(13):  # a rooted bundle closes the right side
        a, r = u(0, TAU), 0.2 * math.sqrt(u())
        x, y = 4.75 + math.cos(a) * r, 6.55 + math.sin(a) * r
        s = np.linspace(0, 1, 40)
        o = u(0, 99)
        v = np.stack([x + 0.12 * fbm(np.stack([s * 3, 0 * s + o, 0 * s], -1), 3) - 0.1 * s, y + 0.1 * fbm(np.stack([s * 3, 0 * s + o + 9, 0 * s], -1), 3), 3.3 * s - 0.1], -1)
        tube(g, v, u(0.025, 0.085) * (1.25 - 0.5 * np.minimum(s * 4, 1)), 10, u())
    g.build("roots", m_bark("#5a4433", "#a68a6b", 0.35, 2.0, 1.0))
    # Shade from the rest of the crown, out of frame.
    P = np.stack([u(-9, 9, 5200), u(-4, 9, 5200), u(4.9, 6.6, 5200)], -1)
    P = P[(fbm(P * 0.55, 3, off=12) > -0.02) & (P[:, 2] > 1.9 + P[:, 1] * 0.44)]
    instancer("crown", P, [aim((u(-1, 1), u(-1, 1), 1)) for _ in P], u(1.1, 1.7, len(P)), [rosette(10, 0.25, 0.135, lm) for _ in range(2)])
    q = np.stack([u(0.6, 4.4, 60), u(4.2, 7.0, 60), np.full(60, 0.03)], -1)
    fallen(q, L=0.13)
    rig(width=6.6, look=(0, 5.5, 1.60), elev=-0.5, lens=30, res=(2400, 1350), sun=8.0, fill=1.25, sun_el=38, sun_az=(-0.78, 0.45), transparent=False)
    w = bpy.context.scene.world.node_tree
    rp = next(n for n in w.nodes if n.type == "VALTORGB").color_ramp
    for e, h in zip(rp.elements, ("#ffe9c4", "#bfe2ea", "#6bb0cf")):
        e.color = hexc(h)
