"""hero-island: the aal, its round laterite seat, a jetty and a country canoe."""
from lib import *


def masonry_ring(ri, ro, z0, z1, courses=2, cope=0.13):
    """Dressed laterite courses under granite coping slabs."""
    g = Geo()
    hc = (z1 - cope - z0) / courses
    rm, dp = ro - 0.2, 0.4
    for c in range(courses):
        a = u(0, 0.3)
        end = a + TAU
        while a < end - 0.02:
            w = min(u(0.55, 0.9) / rm, end - a)
            if end - a - w < 0.25 / rm:
                w = end - a
            v, f = rblock((w * ro - u(0.02, 0.05), dp, hc - u(0.015, 0.04)), 0.06, 17, 0.085, 4.5)
            v = v.copy()
            m = a + w / 2
            r_ = rm + u(-0.035, 0.035) - v[:, 1]  # bend the block round the curve
            th = m + v[:, 0] / ro
            g.add(np.stack([np.cos(th) * r_, np.sin(th) * r_, v[:, 2] + z0 + hc * (c + 0.5)], -1), f[:, ::-1], None, u(), None, 0)
            a += w
    a = 0.1
    end = a + TAU
    while a < end - 0.02:
        w = min(u(0.75, 1.2) / ro, end - a)
        if end - a - w < 0.4 / ro:
            w = end - a
        dr = ro + 0.09 - ri
        v, f = rblock((w * ro - u(0.01, 0.035), dr * u(0.95, 1.04), cope), 0.045, 15, 0.03, 3)
        r_ = (ri + ro + 0.09) / 2 + u(-0.015, 0.015) - v[:, 1]
        th = a + w / 2 + v[:, 0] / ro
        g.add(np.stack([np.cos(th) * r_, np.sin(th) * r_, v[:, 2] + z1 - cope / 2 + u(-0.015, 0.015)], -1), f[:, ::-1], None, u(), None, 1)
        a += w
    # Mortar core so no light leaks between blocks.
    lathe(g, [(ro - 0.05, z0 - 0.4), (ro - 0.05, z1 - cope * 0.6), (ri + 0.05, z1 - cope * 0.6)], sides=96, val=0.1, mat=2)
    return g.build("seat", [m_stone("laterite", False, 0.8), m_stone("granite", False, 0.5), m_plain("#4a3626", 0.95)])


def soil_disc(r, z, bump=0.1, val=0.62, kind="earth"):
    g = Geo()
    a, s = np.arange(200) / 200 * TAU, np.linspace(0, 1, 60)
    X, Y = np.outer(s, np.cos(a)) * r, np.outer(s, np.sin(a)) * r
    Z = z + bump * fbm(np.stack([X, Y, 0 * X], -1).reshape(-1, 3) * 1.6, 4).reshape(X.shape) + bump * (1 - s[:, None])
    g.add(np.stack([X, Y, Z], -1).reshape(-1, 3), grid_faces(60, 200, True), None, val)
    return g.build("fill", m_ground(kind))


@once
def m_petal(a="#7d0a18", b="#c4121f", glow="#e8302a"):
    s = Sh("petal")
    c = s.mix(s.sep(s.attr("uvm", "Vector"))[0], hexc(a), hexc(b))
    sh, tr = s.bsdf(c, 0.55, None, 0.3), s.n("BsdfTranslucent", None, Color=hexc(glow)).outputs[0]
    return s.end(s.n("MixShader", None, i0=0.3, i1=sh, i2=tr).outputs[0])


def flower(n=5, r=0.1, mat=None, lift=0.75):
    g = Geo()
    for i in range(n):
        v, f, uv = leaf(r, r * 0.95, 5, 2, 0.05, 0.9, 0.06, 0.62)
        g.add(xf(xf(v, ry=-lift), (0, 0, 0), i * TAU / n), f, uv, u(0.2, 0.8))
    tube(g, [(0, 0, 0), (0.01, 0, r * 1.05)], [0.006, 0.004], 5, 1, 1)
    return g.build("flower", [mat or m_petal(), m_plain("#e8b63a")], link=False)


POT = [(0.0, 0.0), (0.10, 0.0), (0.17, 0.05), (0.215, 0.14), (0.215, 0.21), (0.17, 0.29), (0.105, 0.335), (0.10, 0.365), (0.135, 0.395), (0.13, 0.405), (0.09, 0.37), (0.085, 0.33), (0.0, 0.30)]


def pot(loc, k=1.0, col="#a35a3a", profile=POT, mat=None):
    p = resample(np.array([(r, z, 0) for r, z in profile]), 44)[:, :2] * k
    p[:, 0] = np.maximum(p[:, 0], 0)
    g = Geo()
    lathe(g, p, loc, 48)
    return g.build("pot", mat or m_plain(col, 0.75, 0.35, var=0.35, scale=5, bump=0.25, dirt="#4c2a1c"))


def lantern(loc, k=1.0):
    """A plain brass storm lantern: base, glass, cap, ring."""
    x, y, z = loc
    g = Geo()
    lathe(g, np.array([(0, 0), (0.1, 0), (0.105, 0.02), (0.08, 0.035), (0.075, 0.07), (0.055, 0.085), (0, 0.085)]) * k, loc, 32)
    lathe(g, np.array([(0.0, 0.30), (0.085, 0.29), (0.09, 0.30), (0.045, 0.345), (0.03, 0.38), (0, 0.385)]) * k, loc, 32)
    for i in range(4):
        a = i * TAU / 4 + 0.4
        tube(g, [(x + math.cos(a) * 0.078 * k, y + math.sin(a) * 0.078 * k, z + h * k) for h in (0.06, 0.18, 0.295)], 0.006 * k, 6)
    a = np.linspace(0, TAU, 28)
    tube(g, np.stack([x + np.cos(a) * 0.05 * k, 0 * a + y, z + (0.43 + np.sin(a) * 0.05) * k], -1), 0.006 * k, 6, cap=False)
    g.build("lantern", m_plain("#b98a3c", 0.3, 0.5, 1.0, var=0.35, scale=14, dirt="#5b3d17"))
    g = Geo()
    lathe(g, np.array([(0.05, 0.085), (0.062, 0.14), (0.062, 0.22), (0.048, 0.29)]) * k, loc, 32)
    g.build("chimney", m_glass())


def steps(a, ro, z0, z1, w=1.25, n=2):
    """Worn stone steps up to the seat."""
    g = Geo()
    for i in range(n):
        h = (z1 - z0) * (n - i) / (n + 1)
        r = ro + 0.17 + 0.32 * i
        for j in (-1, 1):
            v, f = rblock((0.34, w / 2 - 0.02, h), 0.045, 13, 0.03, 4)
            v = v + (r, j * w / 4 + u(-0.02, 0.02), z0 + h / 2 + u(-0.01, 0.01))
            g.add(xf(v, rz=a), f, None, u(), None, 0)
    g.build("steps", [m_stone("laterite", False, 0.6)])


def shrubs(items, leaf_mat=None, L=0.13, flowers=None, nflow=9, dens=95, name="shrub"):
    """Rounded bushes (x, y, z, radius). Stems, leaf rosettes and a few flowers."""
    tw = [rosette(int(u(8, 12)), L, L * 0.55, leaf_mat or m_leaf("#1c3a18", "#38692a", "#7ba33a"), 0.16) for _ in range(6)]
    P, R, S, FP, FR = [], [], [], [], []
    g = Geo()
    for x, y, z, r in items:
        c = np.array((x, y, z + r * 0.72))
        q, n = ellipsoid_points(c, (r, r, r * 0.95), int(dens * r * r / 0.25), -0.72)
        q = q + n * (0.3 * r * fbm(q * 2.6, 3, off=x))[:, None] - n * (np.abs(RNG.normal(size=len(q))) * 0.16 * r)[:, None]
        for p, m in zip(q, n):
            P.append(p)
            R.append(aim(m + (0, 0, 0.55) + RNG.normal(size=3) * 0.3))
            S.append(u(0.75, 1.25))
        for i in range(0, len(q), max(1, len(q) // 26)):
            tube(g, resample([(x, y, z - 0.05), (x + (q[i][0] - x) * 0.35, y + (q[i][1] - y) * 0.35, z + r * 0.45), q[i]], 8), np.linspace(0.018, 0.005, 8), 5)
        if flowers:
            f = [i for i in range(len(q)) if n[i][1] < 0.45 and n[i][2] > -0.2]
            for i in RNG.choice(f, min(nflow, len(f)), False):
                FP.append(q[i] + n[i] * 0.13)
                FR.append(aim(n[i] + (-0.2, -0.5, 0.3)))
    g.build(name + "_stems", m_bark(moss=0.2))
    instancer(name, P, R, np.array(S), tw)
    if flowers:
        instancer(name + "_fl", FP, FR, u(0.8, 1.2, len(FP)), flowers)


def fallen(points, mats=None, L=0.24, name="fallen"):
    m = mats or m_leaf("#6b4a1c", "#b98a35", "#d8b45a", veins=0.4, trans=0.2, rough=0.55)
    obs = []
    for _ in range(5):
        g = Geo()
        v, f, uv = leaf(L * u(0.8, 1.1), L * 0.5, 7, 2, u(0.1, 0.35), u(-0.7, 0.5))
        obs.append(g.add(v, f, uv, u(0.2, 0.9)).build("fl", m, link=False))
    n = len(points)
    instancer(name, points, np.stack([u(-0.25, 0.25, n), u(-0.25, 0.25, n), u(0, TAU, n)], -1), u(0.7, 1.15, n), obs)


def jetty(x0, y0, ang, L=5.4, W=1.25, z=0.58):
    g = Geo()
    d, s = np.array((math.cos(ang), math.sin(ang))), np.array((-math.sin(ang), math.cos(ang)))

    def at(a, b, c):
        q = np.array((x0, y0)) + d * a + s * b
        return (q[0], q[1], c)

    a = 0.0
    while a < L:
        w = u(0.15, 0.21)
        box(g, at(a + w / 2, u(-0.03, 0.03), z + u(-0.008, 0.008)), (w - 0.018, W * u(0.96, 1.05), 0.05), ang + u(-0.012, 0.012), bev=0.008, grain=1, amp=0.004)
        a += w
    for b in (-W * 0.36, W * 0.36):
        box(g, at(L / 2, b, z - 0.09), (L, 0.1, 0.12), ang, grain=0)
    posts = []
    for i, a in enumerate((0.7, 2.6, 4.4, L - 0.12)):
        for b in (-W / 2 - 0.02, W / 2 + 0.02):
            up = u(0.28, 0.42) if i in (1, 3) else -0.02
            p = at(a, b, 0)
            tube(g, [(p[0] + u(-0.03, 0.03), p[1], -0.7), (p[0], p[1], 0.1), (p[0] + u(-0.02, 0.02), p[1], z + up)], [0.075, 0.07, 0.062], 10, u(), 1)
            posts.append(np.array((p[0], p[1], z + up)))
        box(g, at(a, 0, z - 0.2), (0.07, W + 0.18, 0.09), ang, grain=1)
    g.build("jetty", [m_wood("#57493a", "#a3917a", 0.75, 0.75, 1.0, 0.22), m_wood("#4a3a2c", "#857159", 0.5, 0.7, 1.0, 0.3)])
    return posts, at


def rope(a, b, sag=0.25, r=0.014, turns=0):
    a, b = np.asarray(a, float), np.asarray(b, float)
    t = np.linspace(0, 1, 24)[:, None]
    p = a + (b - a) * t
    p[:, 2] -= sag * 4 * (t * (1 - t))[:, 0]
    g = Geo()
    tube(g, p, r, 6)
    if turns:
        k = np.linspace(0, turns * TAU, turns * 14)
        c = np.stack([np.cos(k) * 0.085, np.sin(k) * 0.085, np.linspace(-0.05, 0.05, len(k))], -1)
        tube(g, a + c, r, 6)
    g.build("rope", m_plain("#b79a66", 0.95, 0.2, var=0.3, scale=30, bump=0.6))


def canoe(loc, rz, L=6.2):
    g = Geo()
    hb, sh, kl, t = boat(g, L)
    ob = g.build("canoe", [m_wood("#2a1e16", "#6e4d33", 0.18, 0.5, 1.0, 0.12), m_wood("#5d4028", "#a57a4c", 0.15, 0.5)])
    # Coir stitches along the top plank.
    g = Geo()
    for k in np.arange(-0.86, 0.87, 0.045):
        y = np.interp(k, t, hb)
        z = np.interp(k, t, sh)
        for sg in (-1, 1):
            tube(g, [(k * L / 2, sg * (y + 0.028), z - 0.005), (k * L / 2 + 0.012, sg * (y * 0.985 + 0.024), z - 0.10)], 0.007, 4, u())
    st = g.build("stitch", m_plain("#c3a873", 0.95, 0.2))
    # Paddle across the thwarts, a coil of rope in the bow.
    g = Geo()
    tube(g, [(-1.5, -0.1, 0.36), (0.55, 0.13, 0.4)], 0.021, 8, 0.8)
    v, f = rblock((0.62, 0.17, 0.022), 0.01, 7)
    v[:, 1] *= 0.62 + 0.38 * smooth(-0.3, 0.1, v[:, 0])
    g.add(xf(v, (0.84, 0.16, 0.405), 0.112), f, v, 0.9, np.tile((1.0, 0, 0), (len(v), 1)))
    pd = g.build("paddle", m_wood("#8a623a", "#c99e64", 0.05, 0.45))
    g = Geo()
    k = np.linspace(0, TAU * 5, 120)
    rr = 0.14 + 0.012 * np.sin(k * 0.7)
    tube(g, np.stack([1.75 + rr * np.cos(k), rr * np.sin(k), 0.1 + k * 0.004], -1), 0.013, 6)
    rp = g.build("coil", m_plain("#b79a66", 0.95, 0.2, var=0.3, scale=30, bump=0.6))
    for o in (ob, st, pd, rp):
        o.rotation_euler = (0.025, 0, rz)
        o.location = loc


def hero_island(quality=1.0):
    seed(3)
    GZ = 1.02
    J = (7.7, -2.7, -0.52)

    def path(x, y):
        r = np.hypot(x, y)
        ring = 1 - smooth(4.9, 5.9, r + 0.5 * fbm(np.stack([x, y, 0 * x], -1).reshape(-1, 3) * 0.7, 3).reshape(np.shape(x)))
        a, b = np.array((3.4, -2.2)), np.array((J[0] + 0.6, J[1] - 0.1))
        t = np.clip(((x - a[0]) * (b - a)[0] + (y - a[1]) * (b - a)[1]) / ((b - a) @ (b - a)), 0, 1)
        d = np.hypot(x - a[0] - t * (b - a)[0], y - a[1] - t * (b - a)[1] + 0.25 * np.sin(t * 3.1))
        return np.maximum(ring, 1 - smooth(0.45, 0.95, d))

    def flat(x, y, z):
        k = 1 - smooth(4.4, 6.3, np.hypot(x, y))
        return z * (1 - k) + GZ * k

    isl = Island(9.3, 6.7, 0.72, sd=4, bank=0.5, rough=0.17, mound=0.3, bare=path, shape=flat).build()
    top = GZ + 0.92
    masonry_ring(3.1, 3.85, GZ - 0.03, top)
    soil_disc(3.25, top - 0.13)
    SA = -0.95
    steps(SA, 3.9, GZ - 0.05, top)
    seatp = lambda a, r=3.5: (math.cos(a) * r, math.sin(a) * r, top + 0.005)
    lantern(seatp(-1.75), 1.6)
    x, y, _ = seatp(-0.45, 4.5)
    pot((x, y, GZ - 0.02), 1.35)
    pot((x + 0.42, y - 0.34, GZ - 0.02), 0.85, "#8a4a32")
    pillars = [(-6.6, 1.2, 0.17), (-5.4, -2.0, 0.13), (6.3, 1.6, 0.17), (5.2, 3.2, 0.15), (-4.4, 3.6, 0.15), (7.4, -0.1, 0.10)]
    C, limbs = banyan(H=14.9, a=11.8, b=8.0, base=6.1, trunk_r=1.15, clumps=56, stem=2.2, ground=top - 0.1, islandR=lambda x, y: isl.at(x, y), pillars=pillars, twigs=int(310 * quality))
    seed(11)
    isl.grass(11000, lambda x, y: path(x, y) > 0.42)
    isl.shore(150, (0.09, 0.45), skip=lambda x, y: np.hypot(x - J[0] - 1, y - J[1] + 0.3) < 0.9)
    posts, at = jetty(*J)
    cx, cy, _ = at(3.7, -1.28, 0)
    canoe((cx, cy, 0.0), J[2] - 0.10)
    bow = at(5.9, -1.5, 0)
    rope(posts[6] - (0, 0, 0.12), (bow[0] - 0.15, bow[1] + 0.06, 0.78), 0.18, turns=4)
    # Undergrowth: hibiscus, ferns, broad-leaved clumps.
    fl = [flower() for _ in range(3)]
    sh = [(-7.6, -1.6, 0.62), (-6.7, -2.9, 0.42), (6.5, 3.4, 0.6), (-3.0, 5.1, 0.6), (3.2, -5.2, 0.36)]
    shrubs([(x, y, isl.at(x, y), r) for x, y, r in sh], flowers=fl, nflow=7)
    p = isl.scatter_points(70, 0.05, lambda x, y: (path(x, y) > 0.2) | (np.hypot(x - J[0], y - J[1]) < 1.3), 0.25)
    e = isl.edge(np.arctan2(p[:, 1], p[:, 0])) - np.hypot(p[:, 0], p[:, 1])
    p = p[e < 1.5][:42]
    # Ferns also root between the seat and the path.
    q = [(math.cos(a) * 4.15, math.sin(a) * 4.15, GZ) for a in (-2.7, -2.45, -1.95, -0.62, -0.4, 0.2, 2.9)]
    p = np.concatenate([p, q])
    instancer("ferns", p, np.stack([0 * p[:, 0], 0 * p[:, 0], u(0, TAU, len(p))], -1), u(0.55, 1.15, len(p)), [fern(int(u(9, 13))) for _ in range(3)])
    # Yellowed leaves on the earth, the seat and the water's edge.
    a, r = u(0, TAU, 170), 3.9 + np.abs(RNG.normal(size=170)) * 1.1
    x, y = np.cos(a) * r, np.sin(a) * r
    f1 = np.stack([x, y, isl.z(x, y) + 0.025], -1)
    a, r = u(0, TAU, 46), u(3.15, 3.85, 46)
    f2 = np.stack([np.cos(a) * r, np.sin(a) * r, 0 * a + top + 0.012], -1)
    fallen(np.concatenate([f1, f2]))
    isl.water(near=6.5, far=0.45, side=2.6, extra=[(at(4.4, 0, 0)[0], at(4.4, 0, 0)[1], 0.9), (cx, cy, 2.0), (bow[0], bow[1], 0.5)])
    rig(width=33, look=(0.9, 0, 5.6), res=(2700, 1800))
