"""Approve renders: python scripts/islands/finish.py <id> ...  (working render -> masters/<id>.png)"""
import sys

import numpy as np
from PIL import Image

ROOT = "D:/f1/renders/aalcare-islands"


def ramp(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


for id_ in sys.argv[1:]:
    im = np.asarray(Image.open(f"{ROOT}/{id_}/0001.png").convert("RGBA")).astype(np.float32)
    h, w = im.shape[:2]
    a = im[..., 3]
    if id_ == "water-1":  # solid at the foot, gone at the top
        a = 255 * ramp(0.02, 0.62, np.linspace(0, 1, h))[:, None] * np.ones((1, w))
    elif id_.startswith(("hero", "isle")):  # water never reaches the frame with visible alpha
        x, y = np.minimum(np.arange(w), np.arange(w)[::-1]), np.minimum(np.arange(h), np.arange(h)[::-1])
        a = a * ramp(0, w * 0.03, x)[None] * ramp(0, h * 0.03, y)[:, None]
    if id_ != "under-tree":
        a = np.where(a < 3, 0, a)
        im[..., 3] = a
        im[a == 0] = 0
    out = Image.fromarray(im.round().clip(0, 255).astype(np.uint8), "RGBA")
    if id_ == "under-tree":
        out = out.convert("RGB")
    out.save(f"{ROOT}/masters/{id_}.png")
    b = out.getbbox() if out.mode == "RGB" else out.getchannel("A").getbbox()
    print(id_, out.size, "content", b)
