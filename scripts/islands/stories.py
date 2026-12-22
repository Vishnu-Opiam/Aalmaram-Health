"""The five story islands. Each is a different place from the same model-maker."""
from hero import *

TEAK = ("#4a2f1e", "#93653f", 0.12)


def tiles(planes, name="tiles", w=0.225, l=0.34, moss=0.35, miss=0.0):
    """Mangalore tiles laid one by one. plane = (corner, along-ridge vec, down-slope vec, inside(a, b) or None)."""
    obs = []
    m = m_stone("tile", False, moss, 0.0)
    for _ in range(6):
        g = Geo()
        a = np.linspace(0, 1, 13)
        prof = 0.030 * np.cos(a * TAU) + 0.012 * np.cos(a * TAU * 2)
        L = np.array((0, 0.01, 0.03, l * 1.18 - 0.02, l * 1.18))
        X, Y = np.meshgrid((a - 0.5) * w * 1.08, L, indexing="ij")
        top = prof[:, None] + np.array((-0.012, 0, 0.003, 0.003, -0.012)) + u(-0.003, 0.003)
        f = grid_faces(13, 5)
        g.add(np.stack([X, Y, top + 0.016], -1).reshape(-1, 3), f[:, ::-1], None, u())
        g.add(np.stack([X, Y, 0 * X + prof[:, None] - 0.012], -1).reshape(-1, 3), f, None, u())
        obs.append(g.build("tile", m, link=False))
    P, R = [], []
    for c, uu, dd, inside in planes:
        c, uu, dd = (np.asarray(x, float) for x in (c, uu, dd))
        U, D = np.linalg.norm(uu), np.linalg.norm(dd)
        eu, ed = uu / U, dd / D
        n = np.cross(eu, ed)
        flip = n[2] < 0
        n = -n if flip else n
        rows, cols = int(round(D / l)), int(round(U / w))
        for r in range(rows):
            for k in range(cols):
                a, b = (k + 0.5) / cols, (r + 0.0) / rows
                if (inside and not inside(a, b + 0.5 / rows)) or u() < miss:
                    continue
                p = c + uu * a + dd * b + n * 0.03 + RNG.normal(size=3) * 0.004
                x = eu if not flip else -eu
                m_ = Matrix((Vector(x), Vector(ed), Vector(n))).transposed()
                m_ = m_ @ Matrix.Rotation(-0.055 + u(-0.012, 0.012), 3, "X") @ Matrix.Rotation(u(-0.02, 0.02), 3, "Z")
                P.append(p)
                R.append(tuple(m_.to_euler()))
    instancer(name, P, R, np.ones(len(P)), obs, tint=u(-0.5, 0.5, len(P)))


def ridge(lines, r=0.105, seg=0.36, name="ridge"):
    """Half-round tiles along ridges and hips."""
    g = Geo()
    for a, b in lines:
        a, b = np.asarray(a, float), np.asarray(b, float)
        L = np.linalg.norm(b - a)
        d = (b - a) / L
        s = np.cross(d, (0, 0, 1.0))
        s /= np.linalg.norm(s)
        n = np.cross(s, d)
        for i in range(max(1, int(L / seg))):
            p0 = a + d * i * seg
            th = np.linspace(-0.15, math.pi + 0.15, 11)
            k = np.array((0, 0.02, seg * 1.12))
            rr = np.array((r * 1.12, r * 1.14, r * 0.96)) * u(0.97, 1.03)
            v = p0 + d * k[:, None, None] + (np.cos(th)[None, :, None] * s + np.sin(th)[None, :, None] * n) * rr[:, None, None] - n * 0.03
            g.add(v.reshape(-1, 3), grid_faces(3, 11), None, u())
            g.add(v.reshape(-1, 3) - n * 0.02, grid_faces(3, 11)[:, ::-1], None, u())
    g.build(name, m_stone("tile", False, 0.45, 0.0))


def gable(x0, x1, y0, y1, ze, rise, over=0.45, moss=0.35, wood=None):
    """Gable roof with the ridge along x: rafters, battens, tiles, ridge."""
    ym = (y0 + y1) / 2
    zr = ze + rise
    half = (y1 - y0) / 2
    k = (half + over) / half
    f, b = np.array((x0 - over, ym, zr)), np.array((x1 + over, ym, zr))
    U = b - f
    dn = lambda sg: np.array((0, sg * half * k, -rise * k))
    tiles([(f, U, dn(-1), None), (f, U, dn(1), None)], moss=moss)
    ridge([(f, b)])
    g = Geo()
    sl = math.atan2(rise, half)
    Ls = math.hypot(half, rise) * k
    for sg in (-1, 1):
        for i, x in enumerate(np.arange(f[0] + 0.08, b[0], 0.55)):
            c = f + (0, dn(sg)[1] / 2, dn(sg)[2] / 2)
            box(g, (x, c[1], c[2] - 0.06), (0.06, Ls, 0.09), rx=-sg * sl, grain=1)
        for t in np.arange(0.06, 1, 0.13):
            c = np.array((0, ym, zr)) + dn(sg) * t
            box(g, ((x0 + x1) / 2, c[1], c[2] - 0.005), (U[0], 0.045, 0.025), rx=-sg * sl)
        e = np.array((0, ym, zr)) + dn(sg)
        box(g, ((x0 + x1) / 2, e[1] - sg * 0.02, e[2] - 0.05), (U[0], 0.03, 0.13))
        for x in (f[0], b[0]):  # barge boards
            c = np.array((x, ym, zr)) + dn(sg) / 2
            box(g, (x, c[1], c[2] - 0.03), (0.035, Ls, 0.16), rx=-sg * sl, grain=1)
    g.build("rafters", wood or m_wood(*TEAK))
    return zr


def hip(cx, cy, hx, hy, ze, rise, top=0.0, over=0.5):
    """Hipped (or pyramid) roof on a hx x hy half-size plan; top = half length of the ridge."""
    a, b = hx + over, hy + over
    zb = ze - rise * over / hy
    A, B = np.array((cx - top, cy, ze + rise)), np.array((cx + top, cy, ze + rise))
    c = {(-1, -1): (cx - a, cy - b, zb), (1, -1): (cx + a, cy - b, zb), (1, 1): (cx + a, cy + b, zb), (-1, 1): (cx - a, cy + b, zb)}
    P = []
    for sg in (-1, 1):  # long sides
        o = np.array((cx - a, cy, ze + rise))
        P.append((o, (2 * a, 0, 0), (0, sg * b, zb - ze - rise), lambda s, t: abs(s - 0.5) * 2 * a <= top + (a - top) * t))
        o = np.array((cx + sg * top, cy - b, ze + rise))
        P.append((o, (0, 2 * b, 0), (sg * (a - top), 0, zb - ze - rise), lambda s, t: abs(s - 0.5) * 2 <= t))
    tiles(P)
    ridge([(c[-1, -1], A), (c[-1, 1], A), (c[1, -1], B), (c[1, 1], B)] + ([(A, B)] if top > 0.2 else []))
    g = Geo()
    for k, q in c.items():
        E = A if k[0] < 0 else B
        tube(g, [np.array(q) - (0, 0, 0.09), E - (0, 0, 0.12)], 0.055, 4, 0.4)
    for p, q in ((c[-1, -1], c[1, -1]), (c[-1, 1], c[1, 1]), (c[-1, -1], c[-1, 1]), (c[1, -1], c[1, 1])):
        p, q = np.array(p), np.array(q)
        L = np.linalg.norm(q - p)
        box(g, (p + q) / 2 - (0, 0, 0.055), (L, 0.035, 0.13), rz=math.atan2(q[1] - p[1], q[0] - p[0]))
    for s in np.arange(-a + 0.3, a, 0.42):
        for sg in (-1, 1):
            t0 = max(0.0, (abs(s) - top) / (a - top))
            p, q = np.array((cx + s, cy + sg * b * t0, ze + rise + (zb - ze - rise) * t0)), np.array((cx + s, cy + sg * b, zb))
            tube(g, [p - (0, 0, 0.07), q - (0, 0, 0.07)], 0.032, 4, 0.6)
    for s in np.arange(-b + 0.3, b, 0.42):
        for sg in (-1, 1):
            t0 = abs(s) / b
            p, q = np.array((cx + sg * (top + (a - top) * t0), cy + s, ze + rise + (zb - ze - rise) * t0)), np.array((cx + sg * a, cy + s, zb))
            tube(g, [p - (0, 0, 0.07), q - (0, 0, 0.07)], 0.032, 4, 0.6)
    g.build("hipwood", m_wood(*TEAK))


def post(g, x, y, z0, z1, r=0.085, mat=0):
    """Turned and squared Kerala pillar."""
    h = z1 - z0
    box(g, (x, y, z0 + 0.09), (r * 3.2, r * 3.2, 0.18), mat=mat, grain=2)
    pr = [(r * 1.35, 0.16), (r * 1.4, 0.22), (r * 0.95, 0.27), (r * 1.15, 0.34), (r * 0.98, 0.42), (r * 1.0, h * 0.5), (r * 0.86, h - 0.52), (r * 1.2, h - 0.46), (r * 0.9, h - 0.4), (r * 1.25, h - 0.33), (r * 1.25, h - 0.29)]
    lathe(g, pr, (x, y, z0), 28, u(0.3, 0.7), mat)
    box(g, (x, y, z1 - 0.15), (r * 2.9, r * 2.9, 0.3), mat=mat, grain=2)


def wall(g, c, size, mat=0):
    """Plastered wall panel, faces slightly uneven."""
    v, f = rblock(size, 0.02, 9, 0.012, 1.4)
    g.add(v + np.asarray(c, float), f, v, 0.5, None, mat)


@once
def m_lime(col="#efe7d6", foot=1.0):
    """Limewash: rain streaks, damp green foot, hairline patches."""
    s = Sh("lime")
    p = s.pos()
    z = s.sep(p)[2]
    q = s.n("Mapping", None, Vector=p, Scale=(5.0, 5.0, 0.5)).outputs[0]
    st = s.noise(q, 1.6, 5)
    n = s.noise(p, 2.3, 6)
    c = s.mix(s.rng(n, 0.4, 0.75, 0, 0.5), hexc(col), hexc("#cdbf9f"))
    c = s.mix(s.rng(st, 0.55, 0.8, 0, 0.45), c, hexc("#8d8b72"))
    damp = s.rng(s.math("ADD", z, s.math("MULTIPLY", s.math("SUBTRACT", n, 0.5), 1.6)), foot, foot + 0.75, 0.8, 0)
    c = s.mix(damp, c, s.mix(s.rng(s.noise(p, 9, 4), 0.35, 0.65), hexc("#6f7a48"), hexc("#a98d68")))
    return s.end(s.bsdf(c, 0.92, s.bump(s.math("ADD", n, s.math("MULTIPLY", s.noise(p, 22, 4), 0.4)), 0.35, 0.02), 0.2))


def shutter(g, loc, w, h, rz=0.0, rx=0.0, mat=1, slats=True):
    """Louvred leaf hinged at its left edge, seen flat along x."""
    loc = np.asarray(loc, float)
    M = np.array(Matrix.Rotation(rz, 3, "Z"))

    def b(dx, dz, sx, sz, th=0.035, tilt=0.0, gr=0):
        box(g, loc + M @ np.array((dx, 0, dz)), (sx, th, sz), rz=rz, rx=tilt, bev=0.006, mat=mat, grain=gr)

    fr = 0.065
    b(fr / 2, h / 2, fr, h, gr=2)
    b(w - fr / 2, h / 2, fr, h, gr=2)
    for z in (fr / 2, h / 2, h - fr / 2):
        b(w / 2, z, w - 2 * fr, fr)
    if slats:
        for z in np.arange(fr + 0.035, h - fr, 0.062):
            if abs(z - h / 2) > fr * 0.7:
                b(w / 2, z, w - 2 * fr, 0.055, 0.012, 0.6)
    else:
        b(w / 2, h / 2, w - fr, h - fr, 0.018)


def frame(g, x, y, z, w, h, d=0.12, mat=1, sill=True):
    for sg in (-1, 1):
        box(g, (x + sg * (w / 2 + 0.035), y, z + h / 2), (0.08, d, h + 0.1), mat=mat, grain=2)
    box(g, (x, y, z + h + 0.04), (w + 0.3, d, 0.09), mat=mat)
    if sill:
        box(g, (x, y - 0.02, z - 0.035), (w + 0.34, d + 0.07, 0.07), mat=mat)


def sack(loc, k=1.0, fill="#231c18", rz=0.0):
    """Open jute sack with a rolled lip, heaped."""
    a = np.arange(64) / 64 * TAU
    pr = np.array([(0.05, 0.0), (0.2, 0.0), (0.27, 0.06), (0.30, 0.2), (0.285, 0.36), (0.24, 0.47), (0.25, 0.50), (0.275, 0.49), (0.285, 0.45), (0.27, 0.425)]) * k
    p = resample(np.concatenate([pr, 0 * pr[:, :1]], 1), 50)
    c = np.stack([np.outer(p[:, 0], np.cos(a)), np.outer(p[:, 0], np.sin(a)) * 0.86, np.repeat(p[:, 1:2], 64, 1)], -1).reshape(-1, 3)
    n = fbm(c * 5 / k, 3, off=u(0, 99))
    c[:, :2] *= (1 + 0.16 * n)[:, None]
    c[:, 2] *= 1 + 0.05 * n
    uv = np.stack([np.tile(a, 50) * 0.25 * k, np.repeat(np.linspace(0, 0.8 * k, 50), 64), 0 * n], -1)
    g = Geo()
    g.add(xf(c, loc, rz), grid_faces(50, 64, True)[:, ::-1], uv)
    g.build("sack", m_cloth("#b0905e", weave=60, trans=0.0))
    g = Geo()
    n = int(1500)
    r, t = np.sqrt(u(0, 1, n)) * 0.235 * k, u(0, TAU, n)
    x, y = np.cos(t) * r, np.sin(t) * r * 0.86
    z = (0.44 + 0.075 * (1 - (r / (0.24 * k)) ** 2)) * k + u(-0.01, 0.01, n)
    v, f = rblock((0.028, 0.028, 0.028), 0.0135, 3)
    corn = Geo().add(v * k, f).build("corn", m_plain(fill, 0.75, 0.3, var=0.4, scale=60), link=False)
    instancer("fill", np.stack([x, y, z], -1) + np.asarray(loc), np.zeros((n, 3)), u(0.8, 1.25, n), [corn])


def herb(n=16, L=0.6, W=0.13, mat=None, arch=0.7, rise=(0.6, 1.35), fold=0.35, thick=False, peak=0.5):
    """Broad blades from the ground: turmeric, aloe, canna."""
    g = Geo()
    for i in range(n):
        k = i / n
        v, f, uv = leaf(L * u(0.7, 1.1), W * u(0.8, 1.1), 9, 2, fold, arch * u(0.6, 1.3), 0.02, peak)
        v = xf(v + (0.02, 0, 0), ry=-(rise[0] + (rise[1] - rise[0]) * k + u(-0.1, 0.1)))
        g.add(xf(v, rz=i * 2.399), f, uv, np.clip(0.25 + 0.5 * k + u(-0.2, 0.2), 0, 1))
        if thick:
            g.add(xf(v - (0, 0, 0.012), rz=i * 2.399), f[:, ::-1], uv, 0.3)
    return g.build("herb", mat or m_leaf("#2c5320", "#5b8a30", "#a5bd4e", veins=0.25, trans=0.45), link=False)


def place(obs, pts, s=(0.8, 1.2), name="plants"):
    pts = np.asarray(pts, float).reshape(-1, 3)
    n = len(pts)
    instancer(name, pts, np.stack([0 * pts[:, 0], 0 * pts[:, 0], u(0, TAU, n)], -1), u(*s, n), obs)


def ferns(isl, n=26, avoid=None, size=(0.45, 0.95)):
    p = isl.scatter_points(n * 6, 0.03, avoid, 0.25)
    e = isl.edge(np.arctan2(p[:, 1], p[:, 0])) - np.hypot(p[:, 0], p[:, 1])
    place([fern(int(u(9, 13))) for _ in range(3)], p[e < 1.1][:n], size, "ferns")


def tree(root, tips, leafy, tip=0.02, cap=0.2, bark=None, bf=0.3, wig=0.4, step=0.3):
    """Small branching tree through grow(); leafy(P) places the foliage at the tips."""
    P, par = grow(tips, root, bf=bf, step=step, wiggle=wig)
    r = np.minimum(pipe_radii(par, tip, 2.3), cap)
    g = Geo()
    for c, fk in chains(par, r):
        p, rr = P[c], r[c].copy()
        if fk:
            rr[0] = min(rr[0], rr[1] * 1.3)
        n = max(4, len(p) * 3)
        q = resample(p, n) if len(p) > 2 else p
        tube(g, q, np.interp(np.linspace(0, len(p) - 1, len(q)), np.arange(len(p)), rr), 12)
    g.build("branches", bark or m_bark())
    leafy()


def island_view(isl, width, look, **kw):
    rig(width=width, look=look, res=(1700, 1275), **kw)


# ---------------------------------------------------------------- heritage
def fishing_net(px, py, pz):
    """Cheena vala: hinged frame on the bank, four bent arms, net lifted and dripping, stones behind."""
    g = Geo()
    apex = np.array((px - 2.9, py - 1.5, pz + 5.7))
    piv = np.array((px, py, pz))
    side = np.array((0.46, -0.89, 0))
    for sg in (-1, 1):  # hinge posts and the two long legs
        b = piv + side * sg * 1.15
        tube(g, [b - (0, 0, 0.8), b + (0, 0, 0.25), b + (0.03, 0, 1.0)], 0.1, 10, u())
        tube(g, resample([b + (0, 0, 0.75), b * 0.5 + apex * 0.5 + (0, 0, 0.75) + side * sg * -0.12, apex + side * sg * 0.12], 24), np.linspace(0.085, 0.05, 24), 10, u())
        back = piv + np.array((1.9, 0.75, 2.25)) + side * sg * 0.5
        tube(g, [b + (0, 0, 0.75), back], np.array((0.075, 0.05)), 10, u())
        tube(g, resample([back, (back + apex) / 2 + (0, 0, -0.35), apex], 16), 0.016, 6, 0.9, 1)
    a, b = piv + side * -1.35 + (0, 0, 0.75), piv + side * 1.35 + (0, 0, 0.75)
    tube(g, [a, b], 0.09, 10, u())
    for t in (0.3, 0.55):  # braces between the legs
        l = [(piv + side * sg * 1.15 + (0, 0, 0.75)) * (1 - t) + apex * t + (0, 0, 0.55 * math.sin(math.pi * t)) for sg in (-1, 1)]
        tube(g, l, 0.035, 8, u())
    for i in range(5):  # counterweights
        s = piv + np.array((1.9, 0.75, 2.25)) + side * (i - 2) * 0.24
        e = s - (0, 0, u(1.0, 1.9))
        tube(g, [s, e], 0.011, 5, 0.9, 1)
        v, f = rblock((0.24, 0.22, 0.3), 0.1, 9, 0.05, 4)
        g.add(v + e - (0, 0, 0.12), f, None, u(), None, 2)
    H = 2.75
    cor = []
    for i in range(4):
        d = np.array((math.cos(i * TAU / 4 + 0.62), math.sin(i * TAU / 4 + 0.62), 0))
        c = apex + d * H - (0, 0, 2.05)
        arm = resample([apex + (0, 0, 0.05), apex + d * H * 0.42 + (0, 0, 0.02), apex + d * H * 0.8 - (0, 0, 0.85), c], 26)
        tube(g, arm, np.linspace(0.05, 0.022, 26), 8, u())
        cor.append(c)
    for t in range(9):  # lashings
        tube(g, np.array([apex + (math.cos(k) * 0.12, math.sin(k) * 0.12, 0.03 * t - 0.12) for k in np.linspace(0, TAU, 12)]), 0.014, 5, 0.9, 1)
    g.build("cheena", [m_wood("#3d2c20", "#8a6a4a", 0.35, 0.65, 0.7), m_plain("#b79a66", 0.95, 0.2, var=0.3, scale=30), m_stone("rock", False, 0.2)])
    n = 60
    s = np.linspace(0, 1, n)
    A, B = np.meshgrid(s, s, indexing="ij")
    c = [np.array(q) for q in cor]
    p = ((1 - A) * (1 - B))[..., None] * c[0] + (A * (1 - B))[..., None] * c[1] + (A * B)[..., None] * c[2] + ((1 - A) * B)[..., None] * c[3]
    sag = (np.sin(np.pi * A) * np.sin(np.pi * B)) ** 0.8 * 1.75 + 0.3 * (np.sin(np.pi * A) + np.sin(np.pi * B))
    mid = p.mean((0, 1))
    pull = 0.16 * (np.sin(np.pi * A) * (np.abs(B - 0.5) * 2) ** 6 + np.sin(np.pi * B) * (np.abs(A - 0.5) * 2) ** 6)
    p[..., :2] += (mid[:2] - p[..., :2]) * pull[..., None]
    p[..., 2] -= sag + 0.05 * fbm(np.stack([A * 6, B * 6, 0 * A], -1).reshape(-1, 3), 3).reshape(A.shape)
    g = Geo()
    g.add(p.reshape(-1, 3), grid_faces(n, n), np.stack([A * 52, B * 52, 0 * A], -1).reshape(-1, 3))
    g.build("net", m_net())
    g = Geo()
    for e in (p[0], p[-1], p[:, 0], p[:, -1]):
        tube(g, e, 0.014, 5, 0.6)
    g.build("netrope", m_plain("#8f7f55", 0.95, 0.2))


@once
def m_net(col="#6f6a45", line=0.085):
    s = Sh("net")
    q = s.sep(s.attr("uvm", "Vector"))
    f = [s.math("ABSOLUTE", s.math("SUBTRACT", s.math("FRACT", x), 0.5)) for x in (q[0], q[1])]
    m = s.math("GREATER_THAN", s.math("MAXIMUM", f[0], f[1]), 0.5 - line)
    c = s.mix(s.noise(s.pos(), 3, 3), hexc(col), hexc("#b7a876"))
    return s.end(s.n("MixShader", None, i0=m, i1=s.n("BsdfTransparent").outputs[0], i2=s.bsdf(c, 0.9, None, 0.2)).outputs[0])


def frangipani(loc, sd=5, k=1.0):
    seed(sd)
    x, y, z = loc
    tips = []
    for i in range(30):
        a, r = u(0, TAU), 1.45 * math.sqrt(u(0.05, 1)) * k
        tips.append(np.array((x + math.cos(a) * r, y + math.sin(a) * r, z + (2.9 + 0.85 * (1 - (r / 1.45 / k) ** 2) + u(-0.2, 0.2)) * k)))
    tips.sort(key=lambda p: np.linalg.norm(p - (x, y, z)))
    lm = m_leaf("#24491f", "#4b7d2f", "#93ae48", veins=0.5, trans=0.4, rough=0.3)

    def leaves():
        tw = [rosette(13, 0.40 * k, 0.115 * k, lm, 0.12, (-0.25, 0.9), (7, 2)) for _ in range(5)]
        P = [t + (0, 0, 0.03) for t in tips] + [t + RNG.normal(size=3) * 0.17 * k for t in tips]
        instancer("fr_leaf", P, [aim((u(-0.4, 0.4), u(-0.4, 0.4), 1)) for _ in P], u(0.75, 1.1, len(P)), tw, tint=u(-0.15, 0.2, len(P)))
        fl = [flower(5, 0.085 * k, m_petal("#f2b52e", "#fdf8ea", "#fff3cf"), 0.35) for _ in range(2)]
        F = [t + np.array((u(-0.15, 0.15), u(-0.2, 0.05), u(0.1, 0.24))) * k for t in tips for _ in range(4)]
        instancer("fr_fl", F, [aim((u(-0.7, 0.3), u(-0.9, 0.2), 0.8)) for _ in F], u(0.8, 1.2, len(F)), fl)

    tree([(x, y, z - 0.1), (x + 0.05, y, z + 0.45 * k), (x + 0.1, y, z + 0.9 * k)], tips, leaves, 0.03 * k, 0.15 * k, m_bark("#6d6455", "#b9ae9a", 0.25, 1.4), 0.3, 0.5, 0.25)


def isle_heritage():
    seed(21)
    X0, X1, Y0, Y1 = -1.2, 4.4, -0.2, 3.2
    G = 0.82

    def bare(x, y):
        d = np.maximum(np.maximum(X0 - 0.5 - x, x - X1 - 0.5), np.maximum(Y0 - 1.7 - y, y - Y1 - 0.4))
        path = np.hypot((x + 3.2) / 2.4, (y + 1.2) / 0.8)
        return np.maximum(1 - smooth(-0.1, 0.6, d), 1 - smooth(0.7, 1.2, path))

    def flat(x, y, z):
        d = np.maximum(np.maximum(X0 - 0.4 - x, x - X1 - 0.4), np.maximum(Y0 - 1.4 - y, y - Y1 - 0.3))
        k = 1 - smooth(0, 1.0, d)
        return z * (1 - k) + np.minimum(z, G) * k * 0 + G * k

    isl = Island(6.9, 4.9, 0.66, sd=9, bank=0.42, rough=0.13, bare=bare, shape=flat).build()
    isl.grass(6500, lambda x, y: bare(x, y) > 0.4)
    isl.shore(115, (0.09, 0.4))
    fl = G + 0.34
    T = 2.55
    g = Geo()
    # Laterite plinth, then limewashed walls built round their openings.
    for x in np.arange(X0 - 0.1, X1 + 0.1, 0.62):
        for r in (0, 1):
            v, f = rblock((0.58, 0.4, 0.17), 0.04, 9, 0.035, 5)
            g.add(v + (min(x + 0.31 + 0.2 * r, X1), Y0 - 0.02, G + 0.075 + r * 0.17), f, None, u(), None, 2)
            g.add(v + (min(x + 0.31 + 0.2 * r, X1), Y1 + 0.02, G + 0.075 + r * 0.17), f, None, u(), None, 2)
    for y in np.arange(Y0 + 0.2, Y1 - 0.1, 0.6):
        for r in (0, 1):
            v, f = rblock((0.4, 0.56, 0.17), 0.04, 9, 0.035, 5)
            g.add(v + (X1 + 0.02, y + 0.3, G + 0.075 + r * 0.17), f, None, u(), None, 2)
            g.add(v + (X0 - 0.02, y + 0.3, G + 0.075 + r * 0.17), f, None, u(), None, 2)
    th = 0.24
    dx, dw, dh = 1.0, 1.05, 2.0  # door
    wins = [(-0.25, 0.8, 1.05, 0.85), (2.75, 0.85, 1.05, 0.85)]  # x, w, h, sill
    edges = [X0, wins[0][0] - 0.4, wins[0][0] + 0.4, dx - dw / 2, dx + dw / 2, wins[1][0] - 0.425, wins[1][0] + 0.425, X1]
    for i in (0, 2, 4, 6):
        a, b = edges[i], edges[i + 1]
        wall(g, ((a + b) / 2, Y0, fl + T / 2), (b - a + 0.01, th, T))
    wall(g, (dx, Y0, fl + (dh + T) / 2), (dw + 0.01, th, T - dh))
    for x, w, h, s in wins:
        wall(g, (x, Y0, fl + s / 2), (w + 0.01, th, s))
        wall(g, (x, Y0, fl + (s + h + T) / 2), (w + 0.01, th, T - s - h))
    wall(g, ((X0 + X1) / 2, Y1, fl + T / 2), (X1 - X0, th, T))
    ym, rise = (Y0 + Y1) / 2, 1.5
    for x in (X0, X1):  # gable ends
        wall(g, (x, ym, fl + T / 2), (th, Y1 - Y0 + th, T))
        for k in range(8):
            w = (Y1 - Y0) * (1 - (k + 0.9) / 8)
            wall(g, (x, ym, fl + T + rise * (k + 0.5) / 8), (th * 0.96, w, rise / 8 + 0.03))
    # Joinery in sea-washed blue-green.
    frame(g, dx, Y0 - 0.06, fl, dw, dh, sill=False)
    shutter(g, (dx - dw / 2, Y0 - 0.14, fl + 0.02), dw / 2 - 0.01, dh - 0.04, rz=-2.35, slats=False)
    shutter(g, (dx + dw / 2, Y0 - 0.14, fl + 0.02), dw / 2 - 0.01, dh - 0.04, rz=-0.95 + 0.25, slats=False)
    for x, w, h, s in wins:
        frame(g, x, Y0 - 0.06, fl + s, w, h)
        shutter(g, (x - w / 2, Y0 - 0.14, fl + s + 0.01), w / 2 - 0.01, h - 0.02, rz=-2.55)
        shutter(g, (x + w / 2, Y0 - 0.14, fl + s + 0.01), w / 2 - 0.01, h - 0.02, rz=-0.55)
        for t in np.linspace(-0.3, 0.3, 4):
            tube(g, [(x + t * w, Y0, fl + s), (x + t * w, Y0, fl + s + h)], 0.014, 6, 0.5, 1)
    box(g, ((X0 + X1) / 2, ym, fl - 0.02), (X1 - X0, Y1 - Y0, 0.06), mat=3)
    for i, (h, d) in enumerate(((0.22, 0.34), (0.11, 0.68))):
        box(g, (dx, Y0 - 0.12 - d / 2, G + h / 2), (1.5 + 0.2 * i, d, h), mat=4, bev=0.03, n=9, amp=0.02)
    g.build("house", [m_lime(foot=G + 0.5), m_wood("#2f6464", "#6fa39b", 0.35, 0.65), m_stone("laterite", False, 0.5), m_plain("#5a3a2a", 0.8), m_stone("granite", False, 0.3)])
    gable(X0, X1, Y0, Y1, fl + T + 0.17, rise, 0.5, moss=0.5)
    fishing_net(-4.15, -1.2, isl.at(-4.15, -1.2) + 0.1)
    sack((2.05, -0.85, G), 1.15)
    sack((2.62, -1.12, G), 1.0, "#2a201b", 1.0)
    pot((3.75, -0.95, G - 0.01), 1.75, "#94523a")
    pot((3.3, -1.4, G - 0.01), 0.8, "#a8623f")
    frangipani((5.25, 0.2, isl.at(5.25, 0.2)), k=1.05)
    palm((0.6, 3.1, isl.at(0.6, 3.1) - 0.1), 6.3, (-1.5, 0.2), 6, 2.0, 24, scale=0.9)
    palm((2.0, 3.3, isl.at(2.0, 3.3) - 0.1), 5.4, (0.9, 0.2), 15, 1.9, 23, scale=0.9)
    seed(5)
    shrubs([(x, y, isl.at(x, y), r) for x, y, r in ((-1.9, 1.6, 0.5), (-2.6, 2.4, 0.6), (4.9, -1.9, 0.34))], flowers=[flower(5, 0.07, m_petal("#a51c55", "#e24a83", "#ff7aa8")) for _ in range(2)], nflow=16)
    ferns(isl, 22, lambda x, y: bare(x, y) > 0.3)
    p = isl.scatter_points(50, 0.4)
    p = p[bare(p[:, 0], p[:, 1]) > 0.5]
    p = p[(p[:, 1] < Y0 - 0.5)]
    fallen(p + (0, 0, 0.02), L=0.2)
    isl.water(near=4.6, far=0.6, side=2.6, extra=[(-7.0, -2.7, 1.2)])
    island_view(isl, 20.6, (-1.05, 0, 3.6))


# ---------------------------------------------------------------- nature
def houseboat(loc, rz, L=11.0, B=2.7, detail=1.0):
    """Kettuvallam: stitched plank hull, woven barrel roof in three laps, open sides, prow."""
    n0 = set(bpy.data.objects)
    g = Geo()
    hb, sh, kl, t = boat(g, L, B, 1.15, 1.15, stations=90, planks=7)
    for sg in (-1, 1):  # rubbing strake
        tube(g, np.stack([t * L / 2, sg * (hb + 0.03), sh - 0.2], -1), 0.035, 6, 0.4, 1)
    g.build("hull", [m_wood("#241811", "#5e3f29", 0.1, 0.5, 0.8, 0.2), m_wood("#4a2f1c", "#8d6139", 0.1, 0.5)])
    g = Geo()
    for k in np.arange(-0.9, 0.9, 0.022):
        y, z = np.interp(k, t, hb), np.interp(k, t, sh)
        for lv in (0.05, 0.36):
            for sg in (-1, 1):
                yy = y * (1 - 0.02 if lv < 0.2 else 0.99)
                tube(g, [(k * L / 2, sg * (yy + 0.035), z - lv), (k * L / 2 + 0.025, sg * (yy + 0.032), z - lv - 0.11)], 0.008, 4, u())
    g.build("stitch", m_plain("#c3a873", 0.95, 0.2))
    # Deck.
    g = Geo()
    dz = float(np.interp(0, t, sh)) - 0.04
    for x in np.arange(-L * 0.4, L * 0.4, 0.16):
        y = np.interp(x / (L / 2), t, hb)
        box(g, (x, 0, dz + max(0, 0.6 * (abs(x) / (L / 2)) ** 3.4)), (0.15, y * 1.9, 0.03), grain=1)
    # Roof laps: super-elliptic barrels, the middle one highest.
    laps = [(-0.30 * L, -0.02 * L, 1.72, 0.0), (-0.08 * L, 0.17 * L, 1.92, 0.05), (0.13 * L, 0.30 * L, 1.66, -0.02)]
    for a, b, h, ex in laps:
        W = B / 2 * 0.93 + ex
        na, nx = 44, 40
        th = np.linspace(0, math.pi, na)
        cy, cz = np.sign(np.cos(th)) * np.abs(np.cos(th)) ** 0.55, np.sin(th) ** 0.62
        xs = np.linspace(a, b, nx)
        flare = 1 + 0.035 * (np.abs(np.linspace(-1, 1, nx)) ** 6)
        Y, Z = cy[None] * W * flare[:, None], dz + 0.12 + cz[None] * h * flare[:, None]
        X = np.repeat(xs[:, None], na, 1)
        arc = np.concatenate([[0], np.cumsum(np.hypot(np.diff(cy * W), np.diff(cz * h)))])
        uv = np.stack([X, np.tile(arc, (nx, 1)), 0 * X], -1).reshape(-1, 3)
        F = grid_faces(nx, na).reshape(nx - 1, na - 1, 4)
        hh = (Z[:-1, :-1] + Z[1:, 1:]) / 2 - dz - 0.12
        fx = (X[:-1, :-1] + X[1:, 1:]) / 2
        # Window openings between knee height and shoulder.
        cell = ((fx - a) / (b - a) * max(1, round((b - a) / 1.35))) % 1
        op = (hh > 0.62) & (hh < h * 0.72) & (cell > 0.17) & (cell < 0.83)
        for off, rev in ((0.0, True), (-0.045, False)):
            nrm = np.stack([0 * Y, Y / W, (Z - dz) / h], -1)
            nrm /= np.linalg.norm(nrm, axis=-1)[..., None]
            v = np.stack([X, Y, Z], -1) + nrm * off
            f = F[~op].reshape(-1, 4)
            g.add(v.reshape(-1, 3), f[:, ::-1] if rev else f, uv, 0.5, None, 1)
        for i in np.linspace(0, nx - 1, max(3, int((b - a) / 0.62))).astype(int):  # bamboo ribs, coir bound
            tube(g, np.stack([X[i], Y[i] * 1.012, Z[i] + 0.012], -1), 0.03 if i in (0, nx - 1) else 0.019, 7, u(), 2)
        for j in (3, 9, 16, na // 2, na - 17, na - 10, na - 4):
            tube(g, np.stack([xs, Y[:, j] * 1.014, Z[:, j] + 0.014], -1), 0.015, 5, u(), 2)
    # Benches and a rolled blind read through the openings.
    for x in (-0.18 * L, 0.03 * L):
        box(g, (x, B * 0.2, dz + 0.4), (1.3, 0.5, 0.09), mat=3, bev=0.04)
    # Front awning posts and a cane chair back suggestion: low rail.
    for sg in (-1, 1):
        x = np.linspace(0.30 * L, 0.405 * L, 8)
        y = np.interp(x / (L / 2), t, hb) * 0.95
        z = np.interp(x / (L / 2), t, sh)
        tube(g, np.stack([x, sg * y, z + 0.42], -1), 0.022, 6, u(), 2)
        for i in range(0, 8):
            tube(g, [(x[i], sg * y[i], z[i]), (x[i], sg * y[i], z[i] + 0.42)], 0.015, 6, u(), 2)
    g.build("cabin", [m_wood("#6b4a2f", "#a67d52", 0.2, 0.6), m_thatch(), m_wood("#7a5a34", "#c29a5e", 0.05, 0.5), m_cloth("#efe6d2")])
    M = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, "Z")
    for o in set(bpy.data.objects) - n0:
        if o.users_collection and o.users_collection[0] == bpy.context.scene.collection:
            o.matrix_world = M @ o.matrix_world
    return dz


@once
def m_thatch(a="#6d4e2c", b="#c79b5b", cell=13.0):
    """Woven bamboo and palm mat, basket pattern."""
    s = Sh("thatch")
    uv = s.sep(s.attr("uvm", "Vector"))
    x, y = s.math("MULTIPLY", uv[0], cell), s.math("MULTIPLY", uv[1], cell)
    chk = s.math("MODULO", s.math("ADD", s.math("FLOOR", x), s.math("FLOOR", y)), 2.0)
    fx, fy = s.math("FRACT", x), s.math("FRACT", y)
    hx = s.math("SINE", s.math("MULTIPLY", fx, math.pi))
    hy = s.math("SINE", s.math("MULTIPLY", fy, math.pi))
    strand = s.mix(chk, hx, hy)
    n = s.noise(s.pos(), 2.0, 5)
    fine = s.noise(s.n("Mapping", None, Vector=s.attr("uvm", "Vector"), Scale=(60, 60, 1)).outputs[0], 1.0, 3)
    cellr = s.n("TexWhiteNoise", {"noise_dimensions": "2D"}, Vector=s.vmath("FLOOR", s.vmath("SCALE", s.attr("uvm", "Vector"), scale=cell))).outputs[0]
    t = s.math("ADD", s.math("MULTIPLY", strand, 0.35), s.math("ADD", s.math("MULTIPLY", cellr, 0.3), s.math("MULTIPLY", n, 0.45)))
    c = s.ramp(t, [(0.2, hexc(a, 0.5)), (0.5, hexc(a)), (0.85, hexc(b))])
    return s.end(s.bsdf(c, 0.8, s.bump(s.math("ADD", strand, s.math("MULTIPLY", fine, 0.3)), 0.8, 0.02), 0.3))


def tea_bush(mat):
    """Plucked tea: a low cushion with a flat, bright, leafy table."""
    g = Geo()
    n = 330
    a, r = u(0, TAU, n), np.sqrt(u(0, 1, n))
    z = 0.30 * (1 - r**5) + u(-0.02, 0.03, n)
    lower = u(0, 1, n) < 0.36
    z[lower] = u(0.02, 0.27, lower.sum())
    r[lower] = u(0.88, 1.05, lower.sum())
    for i in range(n):
        v, f, uv = leaf(0.115, 0.055, 3, 1, 0.3, 0.3)
        tilt = u(0.35, 1.2) if not lower[i] else u(-0.1, 0.5)
        v = xf(xf(v, ry=-tilt), (math.cos(a[i]) * r[i] * 0.40, math.sin(a[i]) * r[i] * 0.34, z[i]), a[i] + u(-1, 1))
        g.add(v, f, uv, np.clip((0.15 if lower[i] else 0.55) + u(-0.2, 0.3), 0, 1))
    v, f = rblock((0.72, 0.62, 0.3), 0.14, 7)
    g.add(v + (0, 0, 0.13), f, None, 0.0, None, 1)
    return g.build("tea", [mat, m_plain("#16240f", 0.95)], link=False)


def isle_nature():
    seed(33)
    cx, cy = -0.7, 0.8
    HH = 4.1

    def hill(x, y, z):
        r = np.hypot((x - cx) / 5.1, (y - cy) / 3.8)
        a = np.arctan2(y - cy, x - cx)
        p = np.stack([np.cos(a) * 1.3, np.sin(a) * 1.3, 0 * a + 4], -1).reshape(-1, 3)
        r = r * (1 + 0.34 * fbm(p, 3).reshape(np.shape(x)))
        k = np.clip(1.16 - 1.16 * r, 0, 1)
        h = HH * (k * k * (3 - 2 * k)) ** 0.95 * (1 + 0.05 * np.sin(1.7 * x + 0.6))
        # The gorge the water cuts down the front.
        d = np.abs(x - gx(y)) / 0.62
        cut = np.exp(-(d**2)) * smooth(-3.9, -0.6, y) * 0 + np.exp(-(d**2)) * (y < cy + 0.3)
        return z + h - cut * np.minimum(h, 0.62) * smooth(0.0, 0.7, h)

    gx = lambda y: 0.75 + 0.32 * np.sin((np.asarray(y) + 1) * 1.1)
    gorge = lambda x, y, w=0.95: (np.abs(x - gx(y)) < w) & (y < cy + 0.5)
    isl = Island(6.4, 4.7, 0.55, sd=14, bank=0.42, rough=0.13, mound=0.1, bare=lambda x, y: 0.0 * x + 0.55 * np.exp(-((x - gx(y)) / 1.0) ** 2) * (y < 1.2), shape=hill).build()
    # Contour rows: step round the hill at even heights, with walking gaps.
    P, R, S, K = [], [], [], []
    lv = np.arange(0.86, HH + 0.2, 0.30)
    for i, z0 in enumerate(lv):
        a = 0.0
        while a < TAU:
            d = np.array((math.cos(a), math.sin(a)))
            lo, hi = 0.0, 6.5
            for _ in range(22):  # bisect to the contour
                m = (lo + hi) / 2
                if isl.z(np.array([cx + d[0] * m]), np.array([cy + d[1] * m]))[0] > z0:
                    lo = m
                else:
                    hi = m
            x, y = cx + d[0] * lo, cy + d[1] * lo
            if lo > 0.55 and not gorge(x, y, 0.8 + 0.1 * math.sin(i * 2.1)) and abs(math.remainder(a - (2.3 + 0.12 * i), TAU)) > 0.32 / lo:
                P.append((x, y, z0 - 0.06))
                R.append((0, 0, a + math.pi / 2))
                k = u(0.86, 1.05)
                S.append((k, k * 0.86, k * u(0.85, 1.05)))
                K.append(0.12 * math.sin(i * 1.7) + u(-0.07, 0.07))
            a += 0.60 / max(lo, 0.6)
    tm = m_leaf("#2d6122", "#6da238", "#c6da5c", veins=0.2, trans=0.45, rough=0.32)
    instancer("teas", P, R, S, [tea_bush(tm) for _ in range(5)], tint=K)
    isl.grass(5200, lambda x, y: gorge(x, y, 0.55) | (isl.z(x, y) > 1.6) & ~gorge(x, y, 1.1), 0.85)
    isl.shore(110, (0.09, 0.42))
    # Gorge rocks, water and foam.
    ys = np.linspace(cy + 0.1, -4.35, 60)
    Q = []
    for y in ys:
        for sg in (-1, 1):
            for _ in range(2):
                x = gx(y) + sg * u(0.24, 0.72)
                Q.append((x, y + u(-0.1, 0.1), isl.at(x, y) + u(-0.12, 0.08)))
    Q = np.array(Q)
    instancer("gorge", Q, u(-0.6, 0.6, (len(Q), 3)) * (1, 1, 5), u(0.13, 0.4, len(Q)), rocks(moss=0.4))
    n = 240
    y = np.linspace(cy + 0.05, -4.75, n)
    c = np.stack([gx(y), y, isl.z(gx(y), y)], -1)
    # Falls: hold a ledge, then drop, five times.
    q = c[:, 2].copy()
    st = 5
    k = np.linspace(0, st, n)
    f = np.floor(k) + smooth(0.62, 1.0, k % 1)
    q = np.interp(f / st, np.linspace(0, 1, n), c[:, 2])
    q = np.maximum(np.minimum(q, c[:, 2] + 0.34), c[:, 2] + 0.08)
    q[-14:] = np.linspace(q[-15], 0.0, 14)
    s = np.linspace(-1, 1, 15)
    w = 0.30 + 0.1 * np.sin(np.linspace(0, 17, n)) + 0.18 * np.linspace(0, 1, n) ** 3
    X = c[:, 0][:, None] + s * w[:, None]
    Z = q[:, None] - 0.05 * s**2 + 0.025 * fbm(np.stack([X * 7, np.repeat(y[:, None], 15, 1) * 2, 0 * X], -1).reshape(-1, 3), 3).reshape(X.shape)
    arc = np.concatenate([[0], np.cumsum(np.hypot(np.diff(y), np.diff(q)))])
    steep = np.abs(np.gradient(q)) / (np.abs(np.gradient(y)) + 1e-6)
    g = Geo()
    g.add(np.stack([X, np.repeat(y[:, None], 15, 1), Z], -1).reshape(-1, 3), grid_faces(n, 15), np.stack([np.repeat(arc[:, None], 15, 1), np.repeat(s[None], n, 0), 0 * X], -1).reshape(-1, 3), np.repeat(np.clip(0.25 + steep * 0.42, 0, 1), 15))
    g.build("falls", m_falls())
    # Silver oaks, the shade trees of a tea hill: a loose stand along the ridge.
    om = m_leaf("#3d5534", "#6f8a58", "#b3bf8c", veins=0.0, trans=0.4, rough=0.5)
    fr = []
    for _ in range(4):
        g = Geo()
        for j in range(26):
            v, f, uv = leaf(u(0.10, 0.17), 0.026, 3, 1, 0.1, 0.4)
            g.add(xf(xf(v, ry=-u(-0.5, 0.9)), (0, 0, u(-0.12, 0.08)), j * 2.399), f, uv, u(0.1, 0.9))
        fr.append(g.build("oakleaf", om, link=False))
    LP, LK = [], []  # one instancer for every leaf: a name holds a single set
    for ox, oy, H in ((-1.0, 1.0, 4.1), (-2.2, 1.3, 3.1), (0.35, 1.5, 3.3), (-3.3, 1.1, 2.4), (1.75, 1.6, 2.7), (-0.4, 1.9, 2.9)):
        oz = isl.at(ox, oy) - 0.1
        lean = u(-0.05, 0.05)
        tips = []
        for i in range(int(48 * H / 2.6)):
            t = u(0.26, 1.0) ** 0.9
            a = u(0, TAU)
            r = 0.27 * H * (1.04 - t) ** 0.62 * math.sqrt(u(0.12, 1)) * (1 + 0.3 * math.sin(3 * a + 9 * t + ox))
            r = min(r, 0.85 * H * (1.12 - t))  # no loose tuft beside the top
            tips.append(np.array((ox + lean * H * t + math.cos(a) * r, oy + math.sin(a) * r, oz + H * t + 0.2 * r)))
        tips.sort(key=lambda p: p[2])
        spine = [np.array((ox + lean * H * k / 13 + 0.03 * math.sin(k), oy, oz + k * H / 13.5)) for k in range(14)]
        P2, par = grow_side(spine, tips)
        r = np.minimum(pipe_radii(par, 0.006, 2.0), 0.026 * H)
        g = Geo()
        for ch, fk in chains(par, r):
            rr = r[ch].copy()
            if fk:
                rr[0] = rr[1]
            tube(g, P2[ch], rr, 8)
        g.build("oakwood", m_bark("#6b6a60", "#aaa695", 0.2))
        P = [t + RNG.normal(size=3) * (0.13, 0.13, 0.09) for t in tips for _ in range(10)]
        LP += P
        LK += list(u(-0.12, 0.15, len(P)) + u(-0.05, 0.05))
    instancer("oak", LP, [aim(RNG.normal(size=3) + (0, 0, 1.0)) for _ in LP], u(0.7, 1.15, len(LP)), fr, tint=LK)
    ferns(isl, 26, lambda x, y: gorge(x, y, 0.35), (0.35, 0.75))
    hx, hy = 7.0, -2.2
    houseboat((hx, hy, 0), -0.42, 6.6, 1.75)
    tube(g := Geo(), [(5.35, -1.35, 0.3), (5.35, -1.35, 1.0)], 0.06, 8)
    g.build("bollard", m_wood("#4a3a2c", "#857159", 0.5))
    rope((5.35, -1.35, 0.9), (4.75, -1.42, 1.05), 0.08, turns=3)
    isl.water(near=4.8, far=0.6, side=2.6, extra=[(hx - 1.5, hy + 0.65, 1.4), (hx, hy, 1.6), (hx + 1.7, hy - 0.75, 1.3)])
    island_view(isl, 20.0, (1.15, 0, 3.3))


def grow_side(spine, tips):
    P, par = [np.asarray(p) for p in spine], [-1] + list(range(len(spine) - 1))
    for q in tips:
        j = int(np.argmin([np.linalg.norm(p - q + (0, 0, 0.35)) for p in P[: len(spine)]]))
        prev = j
        for t in (0.35, 0.7, 1.0):
            P.append(P[j] + (q - P[j]) * t + (0, 0, 0.08 * math.sin(math.pi * t)))
            par.append(prev)
            prev = len(P) - 1
    return np.array(P), np.array(par)


@once
def m_falls():
    """White water: streaks along the flow, clearer where it runs flat."""
    s = Sh("falls")
    uv = s.sep(s.attr("uvm", "Vector"))
    q = s.n("CombineXYZ", None, X=s.math("MULTIPLY", uv[0], 1.6), Y=s.math("MULTIPLY", uv[1], 5.5)).outputs[0]
    n = s.noise(q, 2.2, 5, 0.6, 0.5)
    m = s.rng(s.math("ADD", n, s.math("MULTIPLY", s.attr("val"), 0.55)), 0.5, 0.78)
    m = s.math("MULTIPLY", m, s.rng(s.math("ABSOLUTE", uv[1]), 0.65, 1.0, 1, 0))
    foam = s.bsdf(hexc("#f4f8f5"), 0.55, s.bump(n, 0.6, 0.03), 0.4, Subsurface_Weight=0.0)
    clear = s.n("BsdfGlossy", None, Color=(1, 1, 1, 1), Roughness=0.08, Normal=s.bump(n, 0.5, 0.03)).outputs[0]
    clear = s.n("MixShader", None, i0=0.22, i1=s.n("BsdfTransparent", None, Color=hexc("#c3dcd6")).outputs[0], i2=clear).outputs[0]
    return s.end(s.n("MixShader", None, i0=m, i1=clear, i2=foam).outputs[0])


# ---------------------------------------------------------------- fun
def kayak(loc, rz, tilt=0.12, L=3.3):
    n0 = set(bpy.data.objects)
    t = np.linspace(-1, 1, 70)
    a = np.arange(40) / 40 * TAU
    hw = 0.33 * (1 - np.abs(t) ** 2.4) ** 0.8 + 0.006
    up = 0.17 + 0.16 * np.abs(t) ** 3
    dn = 0.14 * (1 - np.abs(t) ** 4) + 0.004
    X = np.repeat((t * L / 2)[:, None], 40, 1)
    Y = hw[:, None] * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.8
    Z = np.where(np.sin(a) > 0, (0.085 * (1 - np.abs(t) ** 3) + 0.01)[:, None] * np.sin(a), dn[:, None] * np.sin(a)) + (up - 0.05)[:, None]
    ck = ((X / 0.52) ** 2 + (Y / 0.215) ** 2) < 1  # cockpit well
    Z = np.where(ck & (np.sin(a) > 0), Z - 0.2 * np.sqrt(np.clip(1 - ((X / 0.52) ** 2 + (Y / 0.215) ** 2), 0, 1)) ** 0.5, Z)
    g = Geo()
    g.add(np.stack([X, Y, Z], -1).reshape(-1, 3), grid_faces(70, 40, True)[:, ::-1], None, 0.5)
    k = np.linspace(0, TAU, 50)
    zc = np.interp(np.cos(k) * 0.54 / (L / 2), t, up) + 0.035
    tube(g, np.stack([np.cos(k) * 0.54, np.sin(k) * 0.225, zc], -1), 0.022, 8, 0.2, 1, False)
    for sg in (-1, 1):
        tube(g, np.stack([t * L / 2, sg * (hw + 0.004), up - 0.048], -1), 0.011, 6, 0.2, 1)
        tube(g, resample([(sg * (L / 2 - 0.09), 0, 0.31), (sg * (L / 2 - 0.02), 0, 0.37), (sg * (L / 2 + 0.03), 0, 0.27)], 8), 0.012, 6, 0.2, 1)
    v, f = rblock((0.06, 0.36, 0.26), 0.03, 7)
    g.add(xf(v, (-0.42, 0, 0.29), ry=-0.2), f, None, 0.3, None, 1)
    g.build("kayak", [m_plain("#cf8a1c", 0.32, 0.5, var=0.1, scale=3, bump=0.05, coat=0.35, dirt="#a8650f"), m_plain("#26312c", 0.7)])
    M = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(tilt, 4, "X")
    for o in set(bpy.data.objects) - n0:
        o.matrix_world = M
    g = Geo()  # paddle leaning across
    d = np.array((math.cos(rz + 0.5), math.sin(rz + 0.5), 0))
    c = np.asarray(loc, float) + (0.05, -0.2, 0.36)
    A, B = c - d * 1.05 - (0, 0, 0.2), c + d * 1.05 + (0, 0, 0.06)
    tube(g, [A, B], 0.017, 8)
    for e, sg in ((A, -1), (B, 1)):
        v, f = rblock((0.44, 0.17, 0.018), 0.008, 9)
        v[:, 1] *= 0.55 + 0.45 * np.cos(v[:, 0] * 5) ** 0.5
        g.add(xf(v, e + d * sg * 0.2, rz + 0.5, ry=-0.12 * 1), f, None, 0.5, None, 1)
    g.build("paddle", [m_wood("#8a623a", "#d0a76c", 0.0, 0.4), m_plain("#efe4cc", 0.4, 0.5)])


def cloth_grid(fn, nu, nv, su=1.0, sv=1.0, mat=None, name="cloth", thick=0.004, sub=1):
    """fn(U, V) -> xyz over a unit square; uvm in metres for weave and stripes."""
    U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing="ij")
    p = np.stack(fn(U, V), -1)
    g = Geo()
    g.add(p.reshape(-1, 3), grid_faces(nu, nv), np.stack([U * su, V * sv, 0 * U], -1).reshape(-1, 3))
    o = g.build(name, mat)
    if thick:
        m = o.modifiers.new("t", "SOLIDIFY")
        m.thickness = thick
    return o


def parasol(loc, R=1.35, H=2.3, lean=0.1):
    x, y, z = loc
    n0 = set(bpy.data.objects)
    ribs = 8

    def canopy(U, V):
        a, r = U * TAU, V
        k = np.abs(((a / TAU * ribs) % 1) - 0.5) * 2  # 1 at the ribs
        rad = R * r * (1 - 0.045 * (1 - k**2) * r)
        return np.cos(a) * rad, np.sin(a) * rad, H - 0.62 * r**1.75 - 0.05 * (1 - k**2) * r

    cloth_grid(canopy, 161, 24, 8, 1, m_cloth("#f3ead6", trans=0.4))

    def val(U, V):
        a = U * TAU
        k = np.abs(((a / TAU * ribs) % 1) - 0.5) * 2
        rad = R * (1 - 0.045 * (1 - k**2)) + 0.012 * V
        sc = 0.11 + 0.05 * np.abs(np.sin(a * 24 / 2))
        return np.cos(a) * rad, np.sin(a) * rad, H - 0.62 - 0.05 * (1 - k**2) - V * sc

    cloth_grid(val, 321, 5, 8, 0.16, m_cloth("#f3ead6", trans=0.4))
    g = Geo()
    tube(g, [(0, 0, -0.35), (0, 0, H + 0.06)], 0.024, 10)
    lathe(g, [(0.0, H + 0.14), (0.03, H + 0.1), (0.022, H + 0.02), (0.05, H - 0.01)][::-1], sides=16)
    for i in range(ribs):
        a = i * TAU / ribs
        tube(g, [(math.cos(a) * R * r, math.sin(a) * R * r, H - 0.62 * r**1.75 - 0.02) for r in np.linspace(0.03, 1, 9)], 0.009, 6)
        tube(g, [(0.02 * math.cos(a), 0.02 * math.sin(a), H - 0.72), (math.cos(a) * R * 0.5, math.sin(a) * R * 0.5, H - 0.22)], 0.007, 6)
    g.build("pole", m_wood("#7a5532", "#c1955f", 0.0, 0.45))
    M = Matrix.Translation(loc) @ Matrix.Rotation(lean, 4, "Y") @ Matrix.Rotation(-lean * 0.6, 4, "X")
    for o in set(bpy.data.objects) - n0:
        o.matrix_world = M


def stool(loc, w=0.5, h=0.36, rz=0.3, mat=None):
    g = Geo()
    M = np.array(Matrix.Rotation(rz, 3, "Z"))
    for i in range(4):
        box(g, np.asarray(loc) + M @ np.array((0, (i - 1.5) * w / 4, h)), (w, w / 4 - 0.012, 0.035), rz)
    for a in (-1, 1):
        for b in (-1, 1):
            q = np.asarray(loc) + M @ np.array((a * w * 0.38, b * w * 0.38, 0))
            tube(g, [q + M @ np.array((a * 0.03, b * 0.03, -0.03)), q + (0, 0, h)], 0.024, 8)
        box(g, np.asarray(loc) + M @ np.array((a * w * 0.38, 0, h * 0.4)), (0.03, w * 0.76, 0.03), rz, grain=1)
    g.build("stool", mat or m_wood("#5d3f27", "#a87b4e", 0.2, 0.6))


def jar(x, y, z, r=0.085, h=0.22, fill="#c58b3e", lvl=0.75, lid="#b98a3c"):
    g = Geo()
    lathe(g, resample([(0, 0, 0), (r * 0.9, 0.0, 0), (r, 0.02, 0), (r, h * 0.8, 0), (r * 0.78, h * 0.93, 0), (r * 0.78, h, 0)], 30)[:, :2] * (1, 1), (x, y, z), 28)
    g.build("jar", m_glass("#f3faf6"))
    g = Geo()
    lathe(g, [(0, 0.008), (r * 0.9, 0.01), (r * 0.93, h * 0.1), (r * 0.93, h * lvl), (0, h * lvl + 0.012)], (x, y, z), 24, 0.5, 0)
    lathe(g, [(r * 0.84, h * 0.95), (r * 0.86, h * 1.08), (r * 0.8, h * 1.11), (0, h * 1.12)], (x, y, z), 28, 0.5, 1)
    g.build("jarfill", [m_plain(fill, 0.7, 0.3, var=0.45, scale=45, bump=0.5), m_plain(lid, 0.35, 0.5, 1.0)])


def tea_stall(x, y, z, rz=0.12):
    """Wooden counter on wheels, striped awning, glass jars, a kettle."""
    n0 = set(bpy.data.objects)
    W, D, HC, HT = 2.2, 1.05, 0.98, 2.25
    g = Geo()
    for a in (-1, 1):
        for b in (-1, 1):
            h = HT + 0.1 if b > 0 else HT - 0.24  # just under the sloping awning
            box(g, (a * W / 2, b * D / 2, h / 2), (0.075, 0.075, h), grain=2)
    for i in range(9):  # front boards
        box(g, (-W / 2 + (i + 0.5) * W / 9, -D / 2 - 0.02, HC / 2 + 0.06), (W / 9 - 0.01, 0.03, HC - 0.2), mat=1, grain=2)
    for i in range(5):
        for a in (-1, 1):
            box(g, (a * (W / 2 + 0.02), -D / 2 + (i + 0.5) * D / 5, HC / 2 + 0.06), (0.03, D / 5 - 0.01, HC - 0.2), mat=1, grain=2)
    for j in range(5):
        box(g, (0, -D / 2 - 0.1 + (j + 0.5) * (D + 0.14) / 5, HC), (W + 0.24, (D + 0.14) / 5 - 0.008, 0.05))
    box(g, (0, D / 2 - 0.12, 1.52), (W, 0.24, 0.035))
    for h in (1.98,):
        box(g, (0, -D / 2, HT - 0.27), (W + 0.1, 0.06, 0.09))
        box(g, (0, D / 2, HT + 0.05), (W + 0.1, 0.06, 0.09))
    box(g, (0, -D / 2 - 0.045, 0.98), (W + 0.26, 0.03, 0.1), mat=2)
    g.build("stall", [m_wood("#5d3f27", "#a87b4e", 0.25, 0.6), m_wood("#2f6460", "#76a79b", 0.35, 0.65), m_wood("#7a5532", "#c1955f", 0.0, 0.45)])

    def aw(U, V):
        X = (U - 0.5) * (W + 0.55)
        Y = D / 2 + 0.15 - V * (D + 0.95)
        Z = HT + 0.24 - V * 0.62 - 0.05 * np.sin(np.pi * V) * (0.6 + 0.4 * np.cos(U * TAU * 2))
        return X, Y, Z

    st = m_cloth("#f4ead4", stripe="#b5432f", period=0.34, trans=0.35)
    cloth_grid(aw, 90, 30, W + 0.55, 1.9, st)

    def va(U, V):
        X = (U - 0.5) * (W + 0.55)
        sc = 0.16 + 0.05 * np.abs(np.sin(U * (W + 0.55) / 0.34 * np.pi))
        return X, 0 * X + D / 2 + 0.15 - (D + 0.95) - 0.012 * np.sin(U * 40), HT + 0.24 - 0.62 - V * sc

    cloth_grid(va, 200, 6, W + 0.55, 0.2, st)
    for i, (c, l) in enumerate((("#c58b3e", 0.8), ("#8d5a2b", 0.6), ("#e6d9b8", 0.85), ("#b5432f", 0.7))):
        jar(-0.86 + i * 0.27, -0.2 + 0.03 * (i % 2), HC + 0.026, 0.1, 0.27, c, l)
    for i in range(5):
        jar(-0.8 + i * 0.4, D / 2 - 0.12, 1.54, 0.085, 0.22, ("#6d4a24", "#c7a25a", "#9b3f24", "#d9c79a", "#5e6b33")[i], 0.6 + 0.07 * (i % 3))
    g = Geo()  # kettle
    lathe(g, resample([(0, 0, 0), (0.13, 0, 0), (0.17, 0.06, 0), (0.16, 0.15, 0), (0.09, 0.21, 0), (0.03, 0.225, 0), (0.025, 0.25, 0), (0, 0.265, 0)], 40)[:, :2], (0.55, -0.15, HC + 0.03), 36)
    tube(g, resample([(0.4, -0.15, HC + 0.12), (0.3, -0.15, HC + 0.17), (0.26, -0.15, HC + 0.25)], 10), np.linspace(0.03, 0.014, 10), 10)
    k = np.linspace(0.25, math.pi - 0.25, 16)
    tube(g, np.stack([0.55 + np.cos(k) * 0.13, 0 * k - 0.15, HC + 0.17 + np.sin(k) * 0.19], -1), 0.011, 8)
    g.build("kettle", m_plain("#c9c5bb", 0.25, 0.5, 1.0, var=0.2, scale=10))
    g = Geo()
    for i in range(3):
        lathe(g, np.array([(0.0, 0.004), (0.026, 0.0), (0.037, 0.1), (0.042, 0.103), (0.034, 0.1), (0.025, 0.01), (0, 0.01)]) * 1.45, (0.8 + 0.14 * i, -0.32 - 0.05 * (i % 2), HC + 0.026), 24)
    g.build("tumblers", m_plain("#cfccc5", 0.2, 0.5, 1.0, var=0.1, scale=30, bump=0.02))
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z")
    for o in set(bpy.data.objects) - n0:
        if o.users_collection and o.users_collection[0] == bpy.context.scene.collection:
            o.matrix_world = M @ o.matrix_world


def isle_fun():
    seed(44)

    def grassy(x, y):
        return smooth(0.1, 0.9, (y - 0.9) + 0.35 * x * 0.4 + 0.7 * fbm(np.stack([x, y, 0 * x], -1).reshape(-1, 3) * 0.6, 3).reshape(np.shape(x)))

    def shape(x, y, z):
        return z + 0.28 * grassy(x, y) - 0.12 * np.exp(-((x - 0.8) ** 2 / 9 + (y + 2.6) ** 2 / 2))

    isl = Island(5.5, 3.9, 0.42, sd=23, bank=1.75, rough=0.15, mound=0.35, kind="sand", bare=lambda x, y: 1 - grassy(x, y), shape=shape).build()
    isl.grass(3600, lambda x, y: grassy(x, y) < 0.55, 1.15, h=(0.1, 0.26), cols=("#4a6226", "#87a03f", "#cbc873"))
    isl.shore(16, (0.1, 0.3), gaps=0.12)
    palm((-2.6, 1.3, isl.at(-2.6, 1.3) - 0.1), 4.5, (-1.7, -0.4), 3, 2.35, 24, scale=0.85)
    palm((-1.7, 1.9, isl.at(-1.7, 1.9) - 0.1), 5.7, (0.6, 0.2), 8, 2.45, 26, scale=0.85)
    palm((3.35, 1.5, isl.at(3.35, 1.5) - 0.1), 3.9, (1.3, -0.3), 13, 2.2, 23, scale=0.85)
    seed(9)
    tea_stall(1.2, 1.25, isl.at(1.2, 1.1) - 0.02, -0.16)
    glow((1.0, -0.9, isl.at(1.2, 1.1) + 1.5), (1.2, 1.4, isl.at(1.2, 1.1) + 1.1), 2.0, 0.6, 55)
    parasol((-2.45, -0.75, isl.at(-2.45, -0.75)), 1.3, 2.15)
    stool((-1.95, -1.35, isl.at(-1.95, -1.35)))
    kayak((1.75, -1.75, isl.at(1.75, -1.75) + 0.0), 0.42)
    # Beach finds.
    g = Geo()
    for i in range(70):
        x, y, z = isl.scatter_points(1, 0.35, lambda a, b: grassy(a, b) > 0.3, 0.12)[0]
        v, f = rblock((0.07, 0.05, 0.035), 0.016, 5, 0.01, 20)
        g.add(xf(v * u(0.6, 1.5), (x, y, z + 0.005), u(0, 6)), f, None, u())
    g.build("shells", m_plain("#e9dcc4", 0.6, 0.4, var=0.4, scale=9))
    v, f = rblock((0.27, 0.23, 0.31), 0.11, 9)
    for x, y in ((-3.2, -0.2), (-3.5, 0.15)):
        Geo().add(xf(v, (x, y, isl.at(x, y) + 0.09), u(0, 6), 1.3), f, None, 0.6).build("nut", m_bark("#6b5334", "#a88a55", 0.0))
    p = isl.scatter_points(9, 0.6, lambda x, y: grassy(x, y) < 0.7)
    place([herb(12, 0.6, 0.09, arch=0.9)], p, (0.6, 1.1), "beachplants")
    isl.water(near=4.4, far=0.6, side=2.8, deep="#6fb0a2", body="#80c0b6")
    island_view(isl, 17.0, (-0.1, 0, 3.15))


# ---------------------------------------------------------------- shared by refresh and ayurveda
def glow(loc, to, sx, sy, watts):
    """Soft light bounced in under a deep roof; never seen itself."""
    l = bpy.data.lights.new("glow", "AREA")
    l.shape, l.size, l.size_y, l.energy, l.color = "RECTANGLE", sx, sy, watts, (1.0, 0.86, 0.68)
    o = bpy.data.objects.new("glow", l)
    o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = o.visible_glossy = False
    bpy.context.scene.collection.objects.link(o)


def bananas(items):
    """Banana plants (x, y, z, height): sheathed stem, wind-split leaves, a few dry ones hanging."""
    lm = m_leaf("#24521c", "#558c2e", "#b4cf58", veins=0.4, trans=0.5, rough=0.36)
    dry = m_leaf("#4d3a22", "#86683d", "#b89a62", veins=0.3, trans=0.2, rough=0.8)

    def blade(L, W, fold, arch):
        v, f, uv = leaf(L, W, 110, 6, fold, arch, 0.02, 0.5)
        x, y = uv[:, 0], uv[:, 1]
        for _ in range(int(u(7, 13))):  # splits run in along the side veins
            sg, x0, dp = np.sign(u(-1, 1)), u(0.15, 0.95), u(0.25, 0.75)
            k = np.exp(-(((x - x0 - 0.05 * np.abs(y)) / 0.007) ** 2)) * (y * sg > 0)
            v[:, 1] *= 1 - dp * k
            v[:, 2] -= 0.05 * L * (np.abs(y) ** 2) * (y * sg > 0) * np.exp(-(((x - x0) / 0.05) ** 2)) * u(0.2, 1)
        return v, f, uv

    g, D = Geo(), Geo()
    for x, y, z, H in items:
        t = np.linspace(0, 1, 60)
        ring = 1 + 0.10 * (1 - (t * H * 2.2) % 1)
        tube(g, np.stack([x + 0.1 * t**2, y + 0.03 * np.sin(4 * t), z - 0.1 + H * t], -1), 0.115 * H**0.5 * (1 - 0.5 * t) * ring, 14, u())
        top = np.array((x + 0.1, y, z - 0.25 + H))
        k = 0.6 + 0.25 * H
        for i in range(9):
            q = i / 8
            v, f, uv = blade(2.0 * k * u(0.75, 1.1), 0.5 * k * u(0.85, 1.1), 0.25, 0.95 * u(0.7, 1.3))
            v = xf(v + (0.3 * k, 0, 0), ry=-(0.35 + 1.05 * q + u(-0.1, 0.1)))
            a = i * 2.399 + u(-0.3, 0.3)
            g.add(xf(v, top + (0, 0, 0.12 * q), a), f, uv, u(0.2, 0.75), None, 1)
            s0 = xf(np.array([(0.0, 0, 0), (0.3 * k, 0, 0)]), ry=-(0.35 + 1.05 * q))
            tube(g, xf(s0, top + (0, 0, 0.12 * q), a), 0.028, 6, 0.6, 0, False)
        for i in range(5):
            v, f, uv = blade(1.1 * k, 0.26 * k, 0.8, 0.25)
            D.add(xf(xf(v, ry=1.45 + u(-0.12, 0.06)), top + (0, 0, u(-0.35, -0.05)), u(0, TAU)), f, uv, u(0.2, 0.8))
    g.build("banana", [m_bark("#4c5328", "#8b8f4e", 0.1, 1.0, 0.3), lm])
    D.build("bananadry", dry)


def cloth_line(a, b, zs, cols):
    """Lengths of new cotton pegged on a rope between two poles, lifting a little in the breeze."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    H = 2.35
    g = Geo()
    for q in (a, b):
        tube(g, [q - (0, 0, 0.2), q + (0.02, 0, H + 0.1)], 0.05, 10, u())
    g.build("linepole", m_wood("#5d4630", "#a5825a", 0.35))
    sag = lambda t: a + (b - a) * np.asarray(t)[..., None] + np.stack([0 * t, 0 * t, H - 0.16 * np.sin(np.pi * np.asarray(t))], -1)
    g = Geo()
    tube(g, sag(np.linspace(0, 1, 40)), 0.011, 6)
    g.build("line", m_plain("#cdb98f", 0.9))
    n = len(cols)
    d = (b - a) / np.linalg.norm(b - a)
    nr = np.array((d[1], -d[0], 0))  # towards the viewer
    for i, (c, st, per) in enumerate(cols):
        t0, t1 = 0.05 + 0.9 * i / n, 0.05 + 0.9 * (i + 0.93) / n
        ph, L = u(0, 6), zs * u(0.86, 1.04)

        def f(U, V, t0=t0, t1=t1, ph=ph, L=L):
            p = sag(t0 + (t1 - t0) * U)
            blow = V**1.5 * (0.20 + 0.10 * np.sin(5.5 * U + ph)) + 0.045 * np.sin(17 * U + ph + 1.5 * V) * (0.35 + V)
            q = p + nr * blow[..., None] + d * (0.05 * V**2)[..., None]
            return q[..., 0], q[..., 1], q[..., 2] - V * L + 0.05 * V**2

        cloth_grid(f, 90, 60, np.linalg.norm(b - a) * (t1 - t0), L, m_cloth(c, stripe=st, period=per, line=0.12, axis=1, trans=0.45), "drying")


# ---------------------------------------------------------------- refresh
def dress_form(x, y, z, k=1.0, rz=0.3):
    """Tailor's stand: a linen-covered torso on a turned pole, cream cloth pinned from one shoulder."""
    n0 = set(bpy.data.objects)
    zz = np.array([0.0, 0.06, 0.16, 0.28, 0.38, 0.47, 0.56, 0.63, 0.68, 0.715, 0.75, 0.80, 0.83])
    wx = np.array([0.150, 0.172, 0.176, 0.150, 0.122, 0.138, 0.160, 0.168, 0.150, 0.092, 0.056, 0.053, 0.0])
    wy = np.array([0.110, 0.122, 0.120, 0.100, 0.088, 0.104, 0.118, 0.098, 0.080, 0.060, 0.050, 0.048, 0.0])
    t = np.linspace(0, zz[-1], 70)
    rx = resample(np.stack([zz, wx, wy], -1), 80)
    a = np.arange(48) / 48 * TAU
    c, s = np.cos(a), np.sin(a)
    p = np.stack([np.outer(rx[:, 1], np.sign(c) * np.abs(c) ** 0.92), np.outer(rx[:, 2], np.sign(s) * np.abs(s) ** 0.92), np.repeat(rx[:, :1], 48, 1)], -1)
    g = Geo()
    g.add(p.reshape(-1, 3) + (0, 0, 0.92), grid_faces(80, 48, True)[:, ::-1], np.stack([np.repeat(rx[:, :1], 48, 1), np.tile(a * 0.15, (80, 1)), 0 * p[..., 0]], -1).reshape(-1, 3))
    lathe(g, [(0.05, 1.735), (0.055, 1.75), (0.02, 1.775), (0.028, 1.80), (0, 1.825)], (0, 0, 0), 20, 0.5, 1)
    lathe(g, [(0.024, 0.18), (0.034, 0.24), (0.024, 0.3), (0.022, 0.78), (0.045, 0.86), (0.15, 0.905), (0.14, 0.925)], (0, 0, 0), 20, 0.5, 1)
    for i in range(3):
        b = i * TAU / 3 + 0.4
        tube(g, resample([(0, 0, 0.24), (math.cos(b) * 0.15, math.sin(b) * 0.15, 0.17), (math.cos(b) * 0.28, math.sin(b) * 0.28, 0.02)], 10), 0.02, 8, 0.5, 1)
    g.build("form", [m_cloth("#cdb48c", weave=300, trans=0), m_wood(*TEAK)])

    def drape(U, V):  # wraps three quarters of the way round, falls to mid-pole with deepening folds
        an = -2.75 + U * 4.9
        top = 0.70 - 0.24 * smooth(0.15, 0.95, U)
        zt = 0.92 + top - V * (top + 0.42)
        h = np.clip(zt - 0.92, 0.0, 0.83)
        bx = np.interp(h, rx[:, 0], rx[:, 1])
        by = np.interp(h, rx[:, 0], rx[:, 2])
        below = np.clip((0.92 + 0.16 - zt) / 0.6, 0, 1)
        fold = 0.012 + 0.05 * below
        rr = 1 + (0.02 + 0.2 * below)
        fl = fold * np.sin(an * 11 + 1.6 * np.sin(V * 3 + U * 5)) + 0.008 * np.sin(an * 23 + V * 6)
        return np.cos(an) * (bx * rr + 0.012 + fl), np.sin(an) * (by * rr + 0.012 + fl), zt + 0.02 * np.sin(an * 5) * V

    cloth_grid(drape, 220, 60, 1.6, 1.1, m_cloth("#f6efdf", trans=0.25))
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Scale(k, 4)
    for o in set(bpy.data.objects) - n0:
        o.matrix_world = M


def bench(g, x, y, z, w, d, h, mat=0, rz=0.0):
    for i in range(4):
        box(g, (x, y + (i - 1.5) * d / 4, z + h), (w, d / 4 - 0.01, 0.045), mat=mat)
    for a in (-1, 1):
        for b in (-1, 1):
            lathe(g, [(0.03, 0), (0.035, 0.03), (0.022, 0.07), (0.034, h * 0.4), (0.024, h * 0.62), (0.036, h * 0.72), (0.036, h - 0.03)], (x + a * (w / 2 - 0.1), y + b * (d / 2 - 0.07), z), 16, 0.4, mat)
        box(g, (x + a * (w / 2 - 0.1), y, z + h - 0.06), (0.05, d - 0.06, 0.07), mat=mat, grain=1)
    for b in (-1, 1):
        box(g, (x, y + b * (d / 2 - 0.07), z + h - 0.06), (w - 0.16, 0.03, 0.08), mat=mat)


def folded(x, y, z, w, d, n, cols, h=0.05, rz=0.0, border=None):
    """Stack of folded cloth: soft slabs with a rounded front fold."""
    for i in range(n):
        g = Geo()
        c = cols[i % len(cols)]
        for j in range(3):  # visible layers of the fold
            v, f = rblock((w * u(0.96, 1.0), d * u(0.96, 1.0), h / 3 * 0.96), h / 6.5, 11, 0.012, 5)
            g.add(xf(v, (x + u(-0.006, 0.006), y + u(-0.006, 0.006), z + h * (i + (j + 0.5) / 3)), rz + u(-0.03, 0.03)), f, v + (3, 3, 0))
        g.build("folded", m_cloth(c, trans=0.0, weave=200))


def mirror(x, y, z, rz=0.0, H=1.75, tilt=-0.09):
    """Tall oval cheval mirror."""
    n0 = set(bpy.data.objects)
    g = Geo()
    k = np.linspace(0, TAU, 72)
    a, b, zc = 0.34, 0.70, 0.98
    e = np.stack([np.cos(k) * a, 0 * k, zc + np.sin(k) * b], -1)
    tube(g, e, 0.034, 10, 0.5, 0, False)
    tube(g, e * (1, 1, 1) + (0, -0.018, 0), 0.014, 8, 0.9, 0, False)
    for sg in (-1, 1):
        lathe(g, [(0.028, 0.06), (0.03, 0.2), (0.02, 0.3), (0.028, 0.7), (0.022, 1.05), (0.034, 1.12), (0.015, 1.18), (0.028, 1.23), (0, 1.27)], (sg * 0.43, 0, 0), 16)
        for d in (-1, 1):
            tube(g, resample([(sg * 0.43, 0, 0.16), (sg * 0.43, d * 0.14, 0.12), (sg * 0.43, d * 0.27, 0.02)], 9), 0.022, 8)
        tube(g, [(sg * 0.43, 0, zc), (sg * 0.35, 0, zc)], 0.014, 8)
    box(g, (0, 0, 0.13), (0.86, 0.035, 0.06))
    g.build("mirrorwood", m_wood("#46291a", "#8a5733", 0.0, 0.35))
    g = Geo()
    r = np.linspace(0, 1, 6)
    g.add(np.stack([np.outer(r, np.cos(k[:-1])) * a, np.zeros((6, 71)) - 0.004, zc + np.outer(r, np.sin(k[:-1])) * b], -1).reshape(-1, 3), grid_faces(6, 71, True))
    s = Sh("silver")
    g.build("silver", s.end(s.n("BsdfGlossy", None, Color=hexc("#e8efec"), Roughness=0.01).outputs[0]))
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(tilt, 4, "X")
    for o in set(bpy.data.objects) - n0:
        o.matrix_world = M


def potted(x, y, z, kind="fern", k=1.0):
    pot((x, y, z), k, u() > 0.5 and "#a35a3a" or "#94523a", [(0, 0), (0.11, 0), (0.125, 0.02), (0.165, 0.24), (0.195, 0.245), (0.2, 0.295), (0.18, 0.3), (0.165, 0.25), (0, 0.24)])
    if kind == "fern":
        o = fern(16, 0.55)
    elif kind == "aloe":
        o = herb(20, 0.42, 0.07, m_leaf("#456b4a", "#7ba078", "#b5cba0", veins=0, trans=0.1, rough=0.45), 0.35, (0.35, 1.4), 0.5, True, 0.2)
    else:
        o = herb(14, 0.62, 0.17)
    place([o], [(x, y, z + 0.25 * k)], (k, k * 1.01), "potted")


def isle_refresh():
    seed(55)
    X0, X1, Y0, Y1 = -3.6, 3.6, -0.9, 2.3
    G, FL = 0.78, 1.36

    def bare(x, y):
        d = np.maximum(np.maximum(X0 - 0.3 - x, x - X1 - 0.3), np.maximum(Y0 - 0.5 - y, y - Y1 - 0.3))
        p = np.hypot((x - 0.1) / 1.3, (y + 2.4) / 1.6)
        return np.maximum(1 - smooth(-0.1, 0.4, d), 1 - smooth(0.7, 1.15, p))

    def flat(x, y, z):
        d = np.maximum(np.maximum(X0 - 0.3 - x, x - X1 - 0.3), np.maximum(Y0 - 1.3 - y, y - Y1 - 0.3))
        k = 1 - smooth(0, 1.0, d)
        return z * (1 - k) + G * k

    isl = Island(6.3, 4.6, 0.62, sd=31, bank=0.42, rough=0.13, bare=bare, shape=flat).build()
    isl.grass(6200, lambda x, y: bare(x, y) > 0.4)
    isl.shore(105, (0.09, 0.4))
    g = Geo()
    # Plinth in dressed laterite, red oxide floor.
    for (a, b, fix, ax) in ((X0, X1, Y0, 0), (X0, X1, Y1, 0), (Y0, Y1, X0, 1), (Y0, Y1, X1, 1)):
        for r in range(3):
            x = a - 0.1 * r
            while x < b:
                w = u(0.45, 0.68)
                v, f = rblock((w - 0.025, 0.3, 0.178), 0.04, 9, 0.03, 5)
                c = (min(max(x + w / 2, a + w / 2 - 0.05), b - w / 2 + 0.05), fix, G + 0.09 + r * 0.185)
                g.add(xf(v, c if ax == 0 else (fix, c[0], c[2]), 0 if ax == 0 else math.pi / 2), f, None, u(), None, 0)
                x += w
    box(g, ((X0 + X1) / 2, (Y0 + Y1) / 2, FL - 0.02), (X1 - X0 + 0.42, Y1 - Y0 + 0.42, 0.09), bev=0.03, mat=1, n=7)
    for i in range(3):
        box(g, (0.1, Y0 - 0.33 - 0.3 * i, G + (0.44 - 0.145 * i) / 2), (2.0, 0.32, 0.44 - 0.145 * i), bev=0.025, mat=1, n=7)
    g.build("plinth", [m_stone("laterite", False, 0.4), m_plain("#8a3a28", 0.32, 0.5, var=0.25, scale=2.5, bump=0.06, dirt="#5b2418")])
    ZE = FL + 2.6
    g = Geo()
    wall(g, (0, Y1 - 0.05, FL + 1.18), (X1 - X0 - 0.1, 0.2, 2.36))
    g.build("back", m_lime("#f1ead9", foot=FL - 0.4))
    g = Geo()
    for x in np.linspace(X0 + 0.15, X1 - 0.15, 5):
        post(g, x, Y0 + 0.15, FL, ZE)
    for x in (X0 + 0.15, X1 - 0.15):
        post(g, x, 0.75, FL, ZE)
        box(g, (x, 0.7, ZE + 0.05), (0.13, Y1 - Y0, 0.16), grain=1)
    box(g, (0, Y0 + 0.15, ZE + 0.05), (X1 - X0 + 0.3, 0.14, 0.17))
    # Panelled window in the back wall, teak.
    frame(g, -0.15, Y1 - 0.17, FL + 0.75, 1.0, 1.15, mat=0)
    shutter(g, (-0.65, Y1 - 0.2, FL + 0.76), 0.5, 1.13, rz=0.0, mat=0)
    shutter(g, (-0.15, Y1 - 0.2, FL + 0.76), 0.5, 1.13, rz=0.0, mat=0)
    bench(g, -2.35, 1.55, FL + 0.03, 1.7, 0.5, 0.52)
    bench(g, 2.35, 0.95, FL + 0.03, 1.15, 0.5, 0.48)
    g.build("timber", m_wood(*TEAK))
    gable(X0, X1, Y0, Y1, ZE + 0.1, 1.05, 0.42, moss=0.3)
    z = FL + 0.03 + 0.545
    folded(-2.9, 1.52, z, 0.42, 0.36, 4, ("#c98b3a", "#f0e4cb", "#4d7a63", "#b8593d"), 0.085)
    folded(-2.4, 1.55, z, 0.4, 0.36, 3, ("#e7d5ad", "#6d8f86", "#efe6d4"), 0.085, 0.06)
    g = Geo()  # two bolts lying along the bench
    for i, (yy, zz) in enumerate(((1.45, 0.075), (1.62, 0.075))):
        k = np.linspace(0, TAU * 6, 160)
        rr = 0.03 + 0.045 * k / k[-1]
        v = np.stack([np.stack([0 * k + x, yy + np.cos(k) * rr, z + zz + np.sin(k) * rr], -1) for x in (-2.08, -1.6)], 1).reshape(-1, 3)
        g.add(v, grid_faces(160, 2), v, 0.5, None, i)
    g.build("bolts", [m_cloth("#b8593d", trans=0), m_cloth("#e9d9b4", trans=0)])
    dress_form(-0.95, -0.35, FL + 0.03, 1.18, 0.25)
    mirror(1.0, 0.1, FL + 0.03, -0.38)
    glow((0, -0.7, FL + 2.3), (0, 1.9, FL + 0.7), 6.0, 0.8, 170)
    z2 = FL + 0.03 + 0.505
    folded(2.1, 0.92, z2, 0.42, 0.34, 4, ("#f7f2e7",), 0.085, 0.05)
    pot((2.62, 0.9, z2), 0.62, "#8a4a32", [(0, 0), (0.1, 0), (0.2, 0.09), (0.23, 0.17), (0.215, 0.17), (0.185, 0.1), (0.09, 0.03), (0, 0.03)])
    potted(-1.25, Y0 - 0.45, G, "fern", 1.05)
    potted(1.45, Y0 - 0.42, G, "aloe", 1.1)
    potted(1.95, Y0 - 0.75, G, "fern", 0.85)
    potted(-3.15, Y0 - 0.02, FL + 0.03, "aloe", 0.9)
    potted(3.05, Y0 + 0.62, FL + 0.03, "broad", 1.15)
    seed(8)
    shrubs([(x, y, isl.at(x, y), r) for x, y, r in ((-4.7, -0.9, 0.62), (-4.9, 0.8, 0.7), (4.7, 0.6, 0.66), (4.6, -1.5, 0.45), (-3.4, -2.4, 0.36))], flowers=[flower(5, 0.075, m_petal("#e8a92c", "#fff6e3", "#fff0c8")) for _ in range(2)], nflow=14)
    ferns(isl, 24, lambda x, y: bare(x, y) > 0.3)
    cloth_line((-5.35, -1.75, G - 0.1), (-1.75, -2.75, G - 0.1), 1.75, (("#c8492f", "#f0c35a", 1.6), ("#f4ead6", "#c98a2e", 1.7), ("#e0a02f", "#8f2f3a", 1.65), ("#2f7f78", "#f1e3bd", 1.7)))
    bananas([(4.35, 1.9, isl.at(4.35, 1.9), 2.3), (3.7, 2.75, isl.at(3.7, 2.75), 3.0), (-4.3, 2.4, isl.at(-4.3, 2.4), 2.6)])
    isl.water(near=4.6, far=0.6, side=2.8)
    island_view(isl, 17.4, (0, 0, 2.7))


# ---------------------------------------------------------------- ayurveda
def uruli(x, y, z, k=1.0):
    g = Geo()
    lathe(g, resample([(0, 0, 0), (0.16, 0.005, 0), (0.30, 0.08, 0), (0.36, 0.2, 0), (0.40, 0.235, 0), (0.40, 0.25, 0), (0.35, 0.24, 0), (0.30, 0.12, 0), (0.15, 0.03, 0), (0, 0.025, 0)], 50)[:, :2] * k, (x, y, z), 56)
    for sg in (-1, 1):
        a = np.linspace(-0.3, math.pi + 0.3, 14)
        tube(g, np.stack([x + sg * (0.385 + np.sin(a) * 0.055) * k, y + np.cos(a) * 0.075 * k, 0 * a + z + 0.225 * k], -1), 0.013 * k, 8)
    g.build("uruli", m_plain("#b5852f", 0.22, 0.5, 1.0, var=0.3, scale=9, bump=0.12, dirt="#5e4119"))
    g = Geo()
    lathe(g, [(0.0, 0.0), (0.343 * k, 0.0)], (x, y, z + 0.205 * k), 48)
    s = Sh("bowlwater")
    g.build("bw", s.end(s.bsdf(hexc("#2f4a3c"), 0.03, s.bump(s.noise(s.pos(), 14, 2), 0.1, 0.01), 0.6)))
    n = 26
    a, r = u(0, TAU, n), np.sqrt(u(0, 1, n)) * 0.29 * k
    P = np.stack([x + np.cos(a) * r, y + np.sin(a) * r, 0 * a + z + 0.21 * k], -1)
    instancer("jasmine", P, np.stack([u(-0.2, 0.2, n), u(-0.2, 0.2, n), u(0, 6, n)], -1), u(0.8, 1.2, n), [flower(6, 0.042 * k, m_petal("#f6eecb", "#ffffff", "#fffbe8"), 0.3)])


def bottle(x, y, z, k=1.0, col="#c9781a"):
    p = resample([(0, 0, 0), (0.045, 0, 0), (0.052, 0.012, 0), (0.052, 0.13, 0), (0.04, 0.165, 0), (0.017, 0.185, 0), (0.016, 0.225, 0), (0.021, 0.23, 0), (0.021, 0.24, 0)], 40)[:, :2] * k
    g = Geo()
    lathe(g, p, (x, y, z), 28)
    s = Sh("oil" + col)
    c = hexc(col)
    lp = s.n("LightPath").outputs["Is Shadow Ray"]
    gl = s.bsdf(c, 0.04, None, 0.5, Transmission_Weight=0.85, IOR=1.4)
    mt = _oil.setdefault(col, s.end(s.n("MixShader", None, i0=lp, i1=gl, i2=s.n("BsdfTransparent", None, Color=c).outputs[0]).outputs[0]))
    g.build("bottle", mt)
    g = Geo()
    lathe(g, np.array([(0.014, 0.222), (0.0165, 0.262), (0.0, 0.264)]) * k, (x, y, z), 16)
    g.build("cork", m_plain("#b98d5a", 0.9, 0.2, var=0.4, scale=60))


_oil = {}


def isle_ayurveda():
    seed(66)
    _oil.clear()
    PX, PY, HX, HY = -0.55, 0.75, 1.95, 1.7
    G, FL = 0.80, 1.22
    beds = [(2.85, -0.35, 1.5, 0.62), (2.95, -1.45, 1.35, 0.6), (3.1, 0.85, 1.3, 0.62), (-3.85, -0.4, 1.2, 0.62), (-3.7, -1.5, 1.1, 0.56), (-3.75, 0.8, 1.1, 0.6)]

    def bare(x, y):
        r = np.maximum(np.abs(x - PX) - HX - 0.45, np.abs(y - PY) - HY - 0.55)
        b = 1 - smooth(-0.1, 0.45, r)
        for bx, by, w, d in beds:
            b = np.maximum(b, 1 - smooth(0.0, 0.28, np.maximum(np.abs(x - bx) - w / 2 - 0.12, np.abs(y - by) - d / 2 - 0.12)))
        return np.maximum(b, 1 - smooth(0.55, 0.95, np.hypot((x + 0.55) / 0.9, (y + 2.3) / 1.4)))

    def flat(x, y, z):
        k = 1 - smooth(0, 1.3, np.maximum(np.abs(x) - 3.9, np.abs(y - 0.0) - 2.5))
        return z * (1 - k) + G * k

    isl = Island(5.8, 4.5, 0.62, sd=47, bank=0.42, rough=0.13, bare=bare, shape=flat).build()
    isl.grass(5600, lambda x, y: bare(x, y) > 0.4)
    isl.shore(105, (0.09, 0.4))
    g = Geo()
    for i, (e, h0, h1) in enumerate(((0.62, G - 0.1, G + 0.2), (0.26, G + 0.2, FL))):
        for sg in (-1, 1):
            for ax in (0, 1):
                half = (HX if ax == 0 else HY) + e
                fix = (HY if ax == 0 else HX) + e - 0.17
                x = -half
                while x < half - 0.05:
                    w = min(u(0.5, 0.85), half - x)
                    v, f = rblock((w - 0.02, 0.36, h1 - h0), 0.035, 11, 0.025, 4)
                    c = (PX + x + w / 2, PY + sg * fix) if ax == 0 else (PX + sg * fix, PY + x + w / 2)
                    g.add(xf(v, (*c, (h0 + h1) / 2), 0 if ax == 0 else math.pi / 2), f, None, u(), None, 0)
                    x += w
    box(g, (PX, PY, FL - 0.03), (2 * HX + 0.3, 2 * HY + 0.3, 0.05), bev=0.01, mat=1)
    box(g, (PX, PY, G + 0.08), (2 * HX + 0.9, 2 * HY + 0.9, 0.2), bev=0.01, mat=1)
    for i in range(2):
        box(g, (PX, PY - HY - 0.72 - 0.3 * i, G + 0.08 - 0.06 * i), (1.3, 0.34, 0.2), mat=0, bev=0.04, n=11, amp=0.02)
    for bx, by, w, d in beds:  # stone-edged herb beds
        for sg in (-1, 1):
            for t in np.arange(-w / 2 + 0.11, w / 2, 0.22):
                v, f = rblock((0.2, 0.13, 0.15), 0.05, 7, 0.04, 6)
                g.add(xf(v, (bx + t, by + sg * d / 2, G + 0.03), u(-0.1, 0.1)), f, None, u(), None, 2)
            for t in np.arange(-d / 2 + 0.11, d / 2, 0.22):
                v, f = rblock((0.13, 0.2, 0.15), 0.05, 7, 0.04, 6)
                g.add(xf(v, (bx + sg * w / 2, by + t, G + 0.03), u(-0.1, 0.1)), f, None, u(), None, 2)
        box(g, (bx, by, G + 0.01), (w, d, 0.1), mat=3, bev=0.04, n=13, amp=0.03)
    g.build("base", [m_stone("granite", False, 0.35), m_plain("#7b5233", 0.6, 0.3, var=0.3, scale=3), m_stone("laterite", False, 0.45), m_plain("#4a3122", 0.95, 0.2, var=0.5, scale=14, bump=0.8)])
    ZE = FL + 2.4
    g = Geo()
    for a in (-1, 1):
        for b in (-1, 1):
            post(g, PX + a * (HX - 0.1), PY + b * (HY - 0.1), FL, ZE, 0.09)
        post(g, PX + a * 0.62, PY + HY - 0.1, FL, ZE, 0.07)
    for sg in (-1, 1):
        box(g, (PX, PY + sg * (HY - 0.1), ZE + 0.07), (2 * HX + 0.25, 0.16, 0.2))
        box(g, (PX + sg * (HX - 0.1), PY, ZE + 0.07), (0.16, 2 * HY + 0.25, 0.2), grain=1)
    # Low slatted back and a shelf for the oils.
    for x in np.arange(-HX + 0.25, HX - 0.15, 0.13):
        box(g, (PX + x, PY + HY - 0.1, FL + 0.42), (0.045, 0.04, 0.78), grain=2)
    box(g, (PX, PY + HY - 0.1, FL + 0.83), (2 * HX - 0.2, 0.1, 0.07))
    box(g, (PX, PY + HY - 0.2, FL + 1.12), (2 * HX - 0.4, 0.26, 0.04))
    bench(g, PX - 0.45, PY + 0.35, FL, 1.75, 0.72, 0.52)
    box(g, (PX + 1.1, PY - 0.75, FL + 0.17), (0.72, 0.72, 0.34), bev=0.03)
    g.build("pavilion", m_wood(*TEAK))
    hip(PX, PY, HX, HY, ZE + 0.17, 1.55, 0.55, 0.5)
    glow((PX, PY - 1.5, FL + 2.1), (PX, PY + 1.3, FL + 0.6), 3.4, 0.7, 120)
    for i, x in enumerate(np.linspace(-1.35, 1.35, 13)):
        if i not in (5, 9):
            bottle(PX + x, PY + HY - 0.21 + u(-0.02, 0.02), FL + 1.14, u(1.05, 1.5), ("#c9781a", "#a85a12", "#d99a2e", "#7f8f2e")[i % 4])
    folded(PX - 1.0, PY + 0.35, FL + 0.545, 0.42, 0.5, 2, ("#f5edda", "#efe0ba"), 0.1)

    def runner(U, V):
        x = PX - 0.45 + 0.05 + (U - 0.5) * 0.85
        s = (V - 0.5) * 1.35
        top = 0.375
        over = np.maximum(np.abs(s) - top, 0)
        y = PY + 0.35 + np.sign(s) * np.minimum(np.abs(s), top) + np.sign(s) * 0.012 * np.minimum(over * 20, 1)
        z = FL + 0.552 - over + 0.004 * np.sin(U * 20) * (over > 0)
        return x, y - 0.014 * np.sign(-s) * np.sin(U * 17) * np.minimum(over * 4, 1), z

    cloth_grid(runner, 60, 80, 0.85, 1.35, m_cloth("#f7f0e0", stripe="#c4892e", period=0.85, line=0.07, trans=0.1))
    uruli(PX + 1.1, PY - 0.75, FL + 0.34, 1.15)
    pot((PX - 1.45, PY - 1.2, FL - 0.005), 1.0, "#a35a3a")
    # Rolled mat on the lawn edge.
    k = np.linspace(0, TAU * 5.5, 220)
    rr = 0.035 + 0.085 * k / k[-1]
    mx, my, a = 1.35, -2.35, 0.35
    v = np.stack([np.stack([0 * k + x, np.cos(k) * rr, np.sin(k) * rr], -1) for x in (-0.42, 0.42)], 1).reshape(-1, 3)
    g = Geo()
    g.add(xf(v, (mx, my, isl.at(mx, my) + 0.135), a), grid_faces(220, 2), v)
    o = g.build("mat", m_plain("#4d7f73", 0.85, 0.2, var=0.15, scale=20, bump=0.4))
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.008
    g = Geo()
    for x in (-0.24, 0.24):
        c = np.linspace(0, TAU, 40)
        tube(g, xf(np.stack([0 * c + x, np.cos(c) * 0.127, np.sin(c) * 0.127], -1), (mx, my, isl.at(mx, my) + 0.135), a), 0.011, 6)
    g.build("straps", m_cloth("#e7d3a4", trans=0))
    # Herbs, one kind to a bed.
    tulsi = [rosette(12, 0.075, 0.042, m_leaf("#2f4a2a", "#55784a", "#8d8f6a", veins=0.2), 0.1) for _ in range(3)]
    turm = [herb(int(u(9, 13)), 0.75, 0.15, arch=0.7, rise=(0.85, 1.4)) for _ in range(3)]
    lemon = grass_tufts(3, 90, (0.35, 0.75), 0.07, ("#54752c", "#8fae48", "#ccd487"), 0.011)
    herbs = [[], [], []]
    for i, (bx, by, w, d) in enumerate(beds):
        kind = (0, 1, 2, 2, 0, 1)[i]
        X, Y = np.meshgrid(np.arange(-w / 2 + 0.2, w / 2 - 0.1, 0.29), np.arange(-d / 2 + 0.17, d / 2 - 0.08, 0.28))
        p = np.stack([bx + X.ravel(), by + Y.ravel(), 0 * X.ravel() + G + 0.06], -1)
        p[:, :2] += RNG.normal(size=(len(p), 2)) * 0.025
        if kind:
            herbs[kind].append(p)
        else:
            q = np.concatenate([c + ellipsoid_points(np.zeros(3), (0.16, 0.16, 0.24), 60, -0.6)[0] + (0, 0, 0.32) for c in p])
            herbs[0].append(q)
    q = np.concatenate(herbs[0])
    instancer("tulsi", q, [aim(RNG.normal(size=3) * 0.4 + (0, 0, 1)) for _ in q], u(0.7, 1.2, len(q)), tulsi, tint=u(-0.15, 0.15, len(q)))
    place(turm, np.concatenate(herbs[1]), (1.0, 1.5), "turm")
    place(lemon, np.concatenate(herbs[2]), (0.95, 1.35), "lemon")
    shrubs([(x, y, isl.at(x, y), r) for x, y, r in ((4.6, 1.7, 0.6), (-4.4, 2.0, 0.62), (4.75, -0.2, 0.42))], flowers=[flower(5, 0.07, m_petal("#f6eecb", "#ffffff", "#fffbe8")) for _ in range(2)], nflow=14)
    ferns(isl, 24, lambda x, y: bare(x, y) > 0.3)
    bananas([(2.7, 2.6, isl.at(2.7, 2.6), 2.8), (3.6, 2.1, isl.at(3.6, 2.1), 2.1), (-3.6, 2.5, isl.at(-3.6, 2.5), 2.5)])
    isl.water(near=4.4, far=0.6, side=2.8)
    island_view(isl, 16.6, (-0.1, 0, 2.75))
