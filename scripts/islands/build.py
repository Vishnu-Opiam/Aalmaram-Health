"""An island building itself, part by part, from the same model as the still.

  blender -b --factory-startup -P scripts/islands/build.py -- <asset> <frames> <spp> <scale> [frame ...]
  frame list "mask" renders where the water is (white) instead.

Every tile, stone, block, branch and blade has its own start time. At the last frame every
part is exactly where the still has it, so the film ends on the still.
"""
import importlib
import re
import sys

import os

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from lib import *

# ---- Record the parts while the scene is built (before the scene modules copy these names).
METAS = []
_add, _build, _tube = Geo.add, Geo.build, lib.tube


def add(self, v, faces, uv=None, val=0.5, flow=None, mat=0):
    _add(self, v, faces, uv, val, flow, mat)
    self.__dict__.setdefault("parts", []).append([None, mat])
    return self


def build(self, name, *a, **k):
    ob = _build(self, name, *a, **k)
    METAS.append([(len(v), c, m) for v, (c, m) in zip(self.v, self.parts)])
    ob.data["meta"] = len(METAS) - 1
    return ob


def tube(g, p, r, sides=8, *a, **k):
    _tube(g, p, r, sides, *a, **k)
    g.parts[-1][0] = np.repeat(np.asarray(p, float), sides, 0)
    return g


Geo.add, Geo.build, lib.tube = add, build, tube

# ---- When and how. name[:material] -> start, end, length of one part's move, order, move, height
#   move  grow: thickens along its own line   wall: rises from its foot   pop: opens from its foot
#         drop: is set down from above        rise: comes up from below   open: unfurls from the top
#         flow: runs up through the ground    loft: ribs open along x
PLAN = {
    "land": (0.0, 0.2, 0.55, "r", "land", 2.2),
    "shore": (0.1, 0.28, 0.2, "a", "rise", 0.9),
    "grass": (0.14, 0.5, 0.12, "r", "pop", 0),
    "ferns|herb|plants|tulsi": (0.36, 0.66, 0.25, "rnd", "pop", 0),
    "shrub_stems": (0.26, 0.46, 0.4, "z", "grow", 0),
    "shrub": (0.36, 0.62, 0.3, "z", "pop", 0),
    "shrub_fl": (0.62, 0.8, 0.3, "rnd", "pop", 0),
    "palmtrunk": (0.16, 0.42, 0.25, "z", "grow", 0),
    r"palm\d.*": (0.42, 0.66, 0.5, "seq", "pop", 0),
    "boots": (0.42, 0.5, 0.4, "seq", "grow", 0),
    "nuts": (0.62, 0.7, 0.4, "seq", "pop", 0),
    "branches": (0.32, 0.54, 0.25, "path", "grow", 0),
    "fr_leaf": (0.48, 0.72, 0.3, "z", "pop", 0),
    "fr_fl": (0.7, 0.86, 0.3, "rnd", "pop", 0),
    "fallen": (0.8, 0.97, 0.5, "rnd", "drop", 2.4),
    # heritage
    "house:2": (0.13, 0.28, 0.25, "x", "drop", 1.6),
    "house:3": (0.24, 0.3, 1.0, "z", "pop", 0),
    "house:4": (0.27, 0.34, 0.6, "-z", "drop", 1.2),
    "house:0": (0.26, 0.5, 0.3, "z", "wall", 0),
    "house:1": (0.44, 0.58, 0.3, "x", "pop", 0),
    "rafters": (0.5, 0.64, 0.25, "x", "drop", 1.4),
    "tiles": (0.58, 0.8, 0.13, "roof", "drop", 1.5),
    "ridge": (0.78, 0.86, 0.25, "x", "drop", 1.0),
    "cheena": (0.12, 0.44, 0.3, "seq", "grow", 0),
    "net|netrope": (0.42, 0.6, 1.0, "z", "open", 0),
    "sack|pot": (0.7, 0.8, 0.8, "z", "drop", 1.4),
    "fill": (0.78, 0.88, 0.3, "rnd", "pop", 0),
}
DEFAULT = (0.5, 0.86, 0.3, "z", "pop", 0)


def ease(x, back=0.0):
    x = np.clip(x, 0, 1)
    return 1 + (back + 1) * (x - 1) ** 3 + back * (x - 1) ** 2


def unit(x):
    x = np.asarray(x, float)
    return (x - x.min()) / max(np.ptp(x), 1e-6)


def order(kind, c, rng, root=None):
    """0..1 place in the queue for points c (n, 3)."""
    n = len(c)
    k = {
        "x": lambda: c[:, 0], "z": lambda: c[:, 2], "-z": lambda: -c[:, 2], "seq": lambda: np.arange(n),
        "r": lambda: np.hypot(c[:, 0], c[:, 1]), "a": lambda: np.arctan2(c[:, 1], c[:, 0]), "rnd": lambda: rng.uniform(size=n),
        "roof": lambda: np.round(c[:, 2] / 0.12) * 0.12 + 0.05 * unit(c[:, 0]),
        "crown": lambda: np.linalg.norm((c - (0, 0, 5)) * (1, 1, 1.3), axis=1),
        "path": lambda: np.linalg.norm(c - c[np.argmin(c[:, 2])], axis=1),
    }[kind]()
    return unit(unit(k) + (0 if kind in ("seq", "roof", "path") else 0.06) * rng.uniform(size=n))


def plan(name, mat=None):
    name = re.sub(r"\.\d+$", "", name)
    for key in ([f"{name}:{mat}"] if mat is not None else []) + [name]:
        for pat, p in {**PLAN, **EXTRA}.items():
            if re.fullmatch(pat, key):
                return p
    return DEFAULT


EXTRA = {}  # per-asset timings, filled from TIMES
ROOF = {"timber|pavilion": (0.34, 0.54, 0.25, "z", "drop", 1.6), "hipwood": PLAN["rafters"], "folded": (0.74, 0.9, 0.35, "z", "drop", 0.8), "banana:0": (0.24, 0.46, 0.35, "z", "grow", 0), "banana:1": (0.4, 0.64, 0.35, "rnd", "pop", 0), "bananadry": (0.6, 0.7, 0.4, "rnd", "pop", 0)}
TIMES = {
    "isle-nature": {
        "land": (0.0, 0.26, 0.55, "r", "land", 6.0),
        "teas": (0.2, 0.56, 0.14, "z", "pop", 0),
        "gorge": (0.2, 0.36, 0.3, "z", "pop", 0),
        "falls": (0.36, 0.54, 0.25, "-z", "flow", 0.7),
        "oakwood": (0.4, 0.62, 0.3, "path", "grow", 0),
        "oak": (0.54, 0.8, 0.25, "z", "pop", 0),
        "hull": (0.42, 0.6, 0.35, "x", "loft", 0),
        "stitch": (0.58, 0.66, 0.3, "x", "pop", 0),
        "cabin": (0.58, 0.88, 0.25, "x", "pop", 0),
        "bollard": (0.4, 0.46, 1.0, "z", "drop", 1.0),
    },
    "isle-fun": {
        "stall": (0.34, 0.52, 0.3, "z", "drop", 1.4),
        "pole": (0.4, 0.54, 0.4, "z", "grow", 0),
        "cloth": (0.5, 0.68, 0.5, "z", "open", 0),
        "jar|jarfill": (0.62, 0.8, 0.3, "z", "drop", 0.7),
        "kettle|tumblers": (0.76, 0.86, 0.5, "x", "drop", 0.7),
        "stool": (0.6, 0.7, 0.5, "z", "drop", 1.0),
        "kayak": (0.66, 0.8, 0.5, "x", "loft", 0),
        "paddle": (0.78, 0.86, 0.8, "x", "drop", 1.0),
        "nut": (0.82, 0.92, 0.6, "z", "drop", 2.5),
        "shells": (0.76, 0.94, 0.3, "x", "pop", 0),
        "beachplants": (0.4, 0.62, 0.35, "rnd", "pop", 0),
    },
    "isle-refresh": {
        **ROOF,
        "plinth": (0.13, 0.34, 0.2, "x", "drop", 1.4),
        "back": (0.3, 0.44, 0.9, "z", "wall", 0),
        "bolts": (0.78, 0.86, 0.6, "x", "drop", 0.8),
        "form|mirrorwood": (0.62, 0.74, 0.4, "z", "drop", 0.9),
        "silver": (0.72, 0.78, 1.0, "z", "pop", 0),
        "cloth": (0.72, 0.82, 1.0, "z", "open", 0),
        "potted": (0.76, 0.88, 0.6, "z", "pop", 0),
        "linepole": (0.4, 0.5, 0.5, "x", "grow", 0),
        "line": (0.5, 0.58, 0.4, "x", "grow", 0),
        "drying": (0.56, 0.76, 0.4, "x", "open", 0),
    },
    "isle-ayurveda": {
        **ROOF,
        "base:3": (0.32, 0.4, 0.5, "x", "pop", 0),
        "base:[012]": (0.13, 0.36, 0.18, "x", "drop", 1.4),
        "bottle|cork": (0.68, 0.86, 0.3, "x", "drop", 0.6),
        "uruli|cloth|mat|straps": (0.7, 0.8, 0.7, "z", "drop", 1.0),
        "bw": (0.8, 0.85, 1.0, "z", "pop", 0),
        "jasmine": (0.84, 0.95, 0.3, "rnd", "pop", 0),
        "tulsi|turm|lemon": (0.44, 0.72, 0.25, "x", "pop", 0),
    },
    "hero-island": {
        "land": (0.0, 0.2, 0.55, "r", "land", 2.6),
        "seat:0": (0.13, 0.34, 0.18, "a", "drop", 1.6),
        "seat:1": (0.28, 0.42, 0.25, "a", "drop", 1.4),
        "seat:2": (0.13, 0.28, 1.0, "z", "wall", 0),
        "fill": (0.26, 0.36, 1.0, "z", "rise", 1.0),
        "steps": (0.38, 0.46, 0.5, "z", "drop", 1.2),
        "trunk": (0.22, 0.56, 0.3, "path", "grow", 0),
        "limbs": (0.34, 0.68, 0.25, "path", "grow", 0),
        "canopy": (0.46, 0.84, 0.16, "crown", "pop", 0),
        "aerial": (0.62, 0.92, 0.35, "rnd", "grow", 0),
        "jetty": (0.36, 0.58, 0.2, "x", "drop", 1.3),
        "canoe": (0.54, 0.7, 0.4, "x", "loft", 0),
        "stitch": (0.68, 0.76, 0.3, "x", "pop", 0),
        "paddle": (0.76, 0.84, 1.0, "z", "drop", 0.8),
        "coil|rope": (0.78, 0.9, 0.5, "seq", "grow", 0),
        "lantern|chimney": (0.76, 0.86, 0.6, "z", "drop", 1.0),
    },
}


class Mover:
    """Rest shape of one object plus the queue each of its parts stands in."""

    def __init__(self, ob, rng, turn=None):
        """turn 0..1: its place among the objects of the same kind, which start one after another."""
        self.ob, me = ob, ob.data
        n = len(me.vertices)
        self.v = np.zeros(n * 3, np.float32)
        me.vertices.foreach_get("co", self.v)
        self.v = self.v.reshape(-1, 3).astype(float)
        self.inst = "scl" in me.attributes
        self.groups = []  # (vertex index, core, queue place, plan)
        if self.inst:
            self.s = np.zeros(n * 3, np.float32)
            me.attributes["scl"].data.foreach_get("vector", self.s)
            self.s = self.s.reshape(-1, 3)
            p = plan(ob.name)
            self.groups.append((slice(None), self.v, order(p[3], self.v, rng), p))
        elif "core" in me.attributes:  # the fused trunk: every strand climbs
            c = np.zeros(n * 3, np.float32)
            me.attributes["core"].data.foreach_get("vector", c)
            c = c.reshape(-1, 3).astype(float)
            # Up to the fork the trunk swells from its middle; above it, each limb from its own strands.
            up = smooth(2.6, 4.4, self.v[:, 2])[:, None]
            c = c * up + self.v * (0, 0, 1) * (1 - up)
            p = plan(ob.name)
            # What has not started is left out: a fused skin cannot shrink to nothing.
            self.gate = ob.vertex_groups.new(name="gate")
            ob.modifiers.new("gate", "MASK").vertex_group = "gate"
            self.groups.append((slice(None), c, order(p[3], c, rng), p))
        elif ob.name.startswith("land"):
            self.groups.append((slice(None), self.v, unit(np.hypot(self.v[:, 0], self.v[:, 1])), plan("land")))
        elif plan(ob.name)[4] == "flow":
            self.groups.append((slice(None), self.v, order(plan(ob.name)[3], self.v, rng), plan(ob.name)))
        else:
            meta = METAS[me["meta"]]
            at = np.concatenate([[0], np.cumsum([m[0] for m in meta])])
            by = {}
            for i, (k, core, mat) in enumerate(meta):
                by.setdefault(plan(ob.name, mat), []).append((i, core))
            for p, parts in by.items():
                idx = np.concatenate([np.arange(at[i], at[i + 1]) for i, _ in parts])
                foot = []
                for i, core in parts:
                    q = self.v[at[i] : at[i + 1]]
                    foot.append(core[0] if core is not None else np.append(q[:, :2].mean(0), q[:, 2].min()))
                foot = np.array(foot)
                if p[4] == "open":  # the net from the mast head, any other cloth from its own top edge
                    q = self.v[idx]
                    core = np.tile(OPEN, (len(idx), 1)) if ob.name.startswith("net") else np.stack([q[:, 0], 0 * q[:, 1] + q[np.argmax(q[:, 2]), 1], 0 * q[:, 2] + q[:, 2].max()], 1)
                    key = np.zeros(len(idx))
                elif p[4] == "loft":
                    core = np.concatenate([np.stack([self.v[at[i] : at[i + 1], 0], np.full(at[i + 1] - at[i], f[1]), np.full(at[i + 1] - at[i], f[2])], 1) for (i, _), f in zip(parts, foot)])
                    key = unit(self.v[idx][:, 0])
                elif p[4] == "grow":
                    core = np.concatenate([c if c is not None else np.tile(f, (at[i + 1] - at[i], 1)) for (i, c), f in zip(parts, foot)])
                    if p[3] in ("z", "-z", "path", "r"):
                        key = order(p[3], core, np.random.default_rng(0))
                    else:  # one after another, each along its own length
                        k = order(p[3], foot, rng)
                        along = np.concatenate([unit(np.linalg.norm(c - c[0], axis=1)) if c is not None else np.zeros(at[i + 1] - at[i]) for i, c in parts])
                        key = np.concatenate([np.full(at[i + 1] - at[i], q) for (i, _), q in zip(parts, k)]) * 0.6 + 0.4 * along
                else:
                    core = np.concatenate([np.tile(f, (at[i + 1] - at[i], 1)) for (i, _), f in zip(parts, foot)])
                    k = order(p[3], foot, rng)
                    key = np.concatenate([np.full(at[i + 1] - at[i], q) for (i, _), q in zip(parts, k)])
                self.groups.append((idx, core, key, p))

        if turn is not None:
            self.groups = [(i, c, 0.6 * turn + 0.4 * k, p) for i, c, k, p in self.groups]

    def set(self, t):
        v = self.v.copy()
        if hasattr(self, "gate"):
            _, _, key, (t0, t1, d, *_) = self.groups[0]
            on = t - t0 - key * (t1 - t0) * (1 - d) > 0
            self.gate.remove(np.nonzero(~on)[0].tolist())
            self.gate.add(np.nonzero(on)[0].tolist(), 1.0, "REPLACE")
        s = self.s.copy() if self.inst else None
        for idx, core, key, (t0, t1, d, _, move, h) in self.groups:
            length = (t1 - t0) * d
            x = np.clip((t - t0 - key * (t1 - t0 - length)) / length, 0, 1)
            here = np.clip(x * 5, 0, 1)
            lift = 0 * x
            if move == "land":
                k, lift = 1 + 0 * x, -h * (1 - ease(x))
            elif move in ("rise", "flow"):
                k, lift = np.ones_like(x) if move == "flow" else np.clip(x * 3, 0, 1), -h * (1 - ease(x))
            elif move == "drop":
                k, lift = here, h * (1 - ease(x, 0.0))
            elif move == "pop":
                k = ease(x, 1.4)
            else:
                k = ease(x)
            k = np.maximum(np.where(x >= 1, 1, k), 1e-4)[:, None]
            if self.inst:
                s[idx] = self.s[idx] * k
                v[idx] = self.v[idx]
            else:
                a = np.concatenate([np.clip(x * 6, 1e-4, 1)[:, None]] * 2 + [k], 1) if move == "wall" else k
                v[idx] = np.where(x[:, None] >= 1, self.v[idx], core + (self.v[idx] - core) * a)
            v[idx, 2] += lift
            # Not begun: out of sight. Parts that move as one can go at once, lines and sheets only as a whole.
            if move not in ("land", "grow", "loft"):
                v[idx, 2] -= np.where(x <= 0, 40, 0)
            elif move != "land" and x.max() <= 0:
                v[idx, 2] -= 40
        me = self.ob.data
        me.vertices.foreach_set("co", v.astype(np.float32).ravel())
        if self.inst:
            me.attributes["scl"].data.foreach_set("vector", s.astype(np.float32).ravel())
        me.update()
        self.ob.data.update_tag()


def water_mask():
    """Second output of the water shader: 1 on water, so the page knows what may ripple."""
    sc = bpy.context.scene
    t = bpy.data.materials["water"].node_tree
    a = sc.view_layers[0].aovs.add()
    a.name, a.type = "wet", "VALUE"
    n = t.nodes.new("ShaderNodeOutputAOV")
    n.aov_name = "wet"
    n.inputs["Value"].default_value = 1
    c = bpy.data.node_groups.new("wet", "CompositorNodeTree")
    c.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl, go = c.nodes.new("CompositorNodeRLayers"), c.nodes.new("NodeGroupOutput")
    c.links.new(rl.outputs["wet"], go.inputs[0])
    sc.compositing_node_group = c
    sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = "Raw", "None", 0
    sc.cycles.use_denoising = False


if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1 :]
    name, frames_, spp, scale, only = a[0], int(a[1]), int(a[2]), float(a[3]), a[4:]
    EXTRA.update(TIMES.get(name, {}))
    lib.reset()
    getattr(importlib.import_module("hero" if name == "hero-island" else "stories" if name.startswith("isle") else "objects"), name.replace("-", "_"))()
    sc = bpy.context.scene
    out = "D:/f1/renders/aalcare-islands/" + os.environ.get("BUILD_OUT", f"{name}-build")
    os.makedirs(out, exist_ok=True)
    sc.cycles.samples, sc.render.resolution_percentage = spp, round(scale * 100)
    obs = [o for o in sc.collection.all_objects if o.type == "MESH" and not o.name.startswith("water")]
    if "netrope" in bpy.data.objects:
        q = np.array([v.co for v in bpy.data.objects["cheena"].data.vertices])
        far = q[q[:, 0] < q[:, 0].mean()]
        OPEN = far[np.argmax(far[:, 2])]
    if only == ["list"]:  # what there is to choreograph; no GPU
        for o in obs:
            c = np.array([list(o.matrix_world @ Vector(q)) for q in o.bound_box]) if "scl" not in o.data.attributes else np.array([v.co for v in o.data.vertices])
            m = METAS[o.data["meta"]] if "meta" in o.data and "scl" not in o.data.attributes else []
            print(f"  {o.name:16} n={len(m) or len(o.data.vertices):6} mats={dict(sorted({k: sum(q[2] == k for q in m) for k in {q[2] for q in m}}.items()))} at={c.min(0).round(1).tolist()}..{c.max(0).round(1).tolist()} {'moved' if any(o.location) else ''}")
        sys.exit(0)
    if only == ["mask"]:
        water_mask()
        sc.render.filepath = f"{out}/mask.png"
        bpy.ops.render.render(write_still=True)
        print("RENDERED", sc.render.filepath)
        sys.exit(0)
    kin = {}
    for o in obs:
        kin.setdefault(re.sub(r"\.\d+$", "", o.name), []).append(o.name)
    turn = {n: i / (len(k) - 1) if len(k) > 1 else None for k in kin.values() for i, n in enumerate(k)}
    movers = [Mover(o, np.random.default_rng(i), turn[o.name]) for i, o in enumerate(obs)]
    print("PARTS", sum(len(METAS[o.data["meta"]]) if "meta" in o.data and "scl" not in o.data.attributes else len(o.data.vertices) for o in obs), sorted({re.sub(r"\.\d+$", "", o.name) for o in obs}))
    fade_pass()
    todo = [int(f) for f in only] or range(frames_)
    with open(f"{out}/_job.json", "w") as f:
        json.dump({"name": f"aalcare-islands/{name}-build", "out_dir": out, "start": min(todo) + 1, "end": max(todo) + 1, "mode": "anim", "pid": os.getpid(), "started": time.time()}, f)
    for i in todo:
        path = f"{out}/{i + 1:04d}.png"
        if not only and os.path.exists(path):
            continue
        t0 = time.time()
        for m in movers:
            m.set(i / (frames_ - 1))
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED {path} {time.time() - t0:.0f}s", flush=True)
    if not only:  # the finished scene once more, as the water mask
        for m in movers:
            m.set(1)
        water_mask()
        sc.render.filepath = f"{out}/mask.png"
        bpy.ops.render.render(write_still=True)
