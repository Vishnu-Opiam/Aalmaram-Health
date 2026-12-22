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
        # Keep the rendered ripples, put their average on the page's water gradient.
        stops = [[0xD3, 0xE5, 0xE0], [0x8F, 0xBA, 0xB6], [0x6F, 0xA2, 0x9F]]
        t = np.linspace(0, 1, h)
        page = np.stack([np.interp(t, [0, 0.6, 1], [c[i] for c in stops]) for i in range(3)], -1)
        mean = im[..., :3].mean(1)
        mean = np.stack([np.polyval(np.polyfit(t, mean[:, i], 4), t) for i in range(3)], -1)
        im[..., :3] = page[:, None] + 1.6 * (im[..., :3] - mean[:, None])
        a = 255 * ramp(0.02, 0.62, np.linspace(0, 1, h))[:, None] * np.ones((1, w))
    elif id_.startswith("cloud"):  # shade never goes greyer than the sky behind it
        im[..., :3] = 255 - (255 - im[..., :3]) * (0.62, 0.47, 0.40)
    elif id_.startswith("obj"):  # contact shadow: warm, close to the object, gone well inside the frame
        im[..., :3] += np.array((58, 40, 24)) * (1 - a[..., None] / 255)
        lo = 255 * (0.30 if id_ == "obj-boat" else 0.17)
        a = np.clip((a - lo) / (255 - lo), 0, 1) * 255
    elif id_.startswith(("hero", "isle")):  # water never reaches the frame with visible alpha
        x, y = np.minimum(np.arange(w), np.arange(w)[::-1]), np.minimum(np.arange(h), np.arange(h)[::-1])
        a = a * ramp(0, w * 0.03, x)[None] * ramp(0, h * 0.03, y)[:, None]
        if id_ == "isle-nature":  # a loose tuft of leaves floats between two crowns
            from scipy import ndimage

            lab, n = ndimage.label(a > 8)
            size = ndimage.sum(a > 8, lab, range(n + 1))
            a = np.where((size < w * h * 2e-3)[lab] & (lab > 0), 0, a)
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
