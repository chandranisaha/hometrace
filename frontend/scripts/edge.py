"""Make the torn right edge of the landscape and the map: a mask, and a strip of bare earth along it.

Run from the frontend folder:  python scripts/edge.py   (needs NumPy and Pillow)
"""
import numpy as np
from PIL import Image

W, H = 1000, 1100
rng = np.random.default_rng(7)


def noise(shape, cells):
    """Smooth noise between -1 and 1."""
    small = Image.fromarray((rng.random((cells[1], cells[0])) * 255).astype("uint8"))
    return np.asarray(small.resize(shape, Image.BICUBIC), dtype=float) / 127.5 - 1


y, x = np.mgrid[0:H, 0:W]
t = y / H
line = 760 + 175 * np.sin(np.clip(t * 1.25, 0, 1) * np.pi * 0.72) - 60 * np.clip(t - 0.8, 0, 1) * 5
for cells, size in (((4, 6), 45), ((14, 16), 26), ((45, 50), 15), ((150, 165), 9), ((420, 460), 6)):
    line = line + noise((W, H), cells) * size
inside = line - x  # how far each pixel is from the edge, in pixels

mask = np.zeros((H, W, 4), "uint8")
mask[..., 3] = np.clip(inside / 3 + 0.5, 0, 1) * 255
Image.fromarray(mask).save("public/edge.webp", lossless=True, method=6)

grain = noise((W, H), (330, 360)) * 34 + noise((W, H), (90, 100)) * 22
earth = np.stack([np.clip(c + grain, 0, 255) for c in (128, 98, 70)], -1)
depth = 34 + noise((W, H), (30, 34)) * 24
alpha = np.clip((depth - inside) / 14, 0, 1) * (inside > 0) * 225
Image.fromarray(np.dstack([earth, alpha]).astype("uint8")).save("public/earth.webp", quality=70, method=6)
