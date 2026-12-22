"""blender -b --factory-startup -P scripts/islands/run.py -- <asset> [spp] [scale] [frame]"""
import importlib
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

a = sys.argv[sys.argv.index("--") + 1 :]
lib.reset()
getattr(importlib.import_module("hero" if a[0] == "hero-island" else "stories" if a[0].startswith("isle") else "objects"), a[0].replace("-", "_"))()
spp = int(a[1]) if len(a) > 1 else 32
if not spp:  # 0 = build check only, no GPU
    print("RENDERED nothing, built", a[0])
    sys.exit(0)
lib.render(a[0], spp, float(a[2]) if len(a) > 2 else 0.34, int(a[3]) if len(a) > 3 else 1)
