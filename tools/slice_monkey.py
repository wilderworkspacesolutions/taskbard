"""Slice the ChatGPT monkey sprite sheet (4 x 3 grid on flat green) into frames.

Usage: python tools/slice_monkey.py [sheet.png]
Writes renderer/monkey/<frame>.png (transparent, 96 px tall for crisp 48 px display
on high-DPI screens) and branding/monkey-frames-preview.png.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "branding" / "monkey-sheet-chatgpt-v1.png"
OUT = ROOT / "renderer" / "monkey"
OUT.mkdir(parents=True, exist_ok=True)
NAMES = ["idle", "blink", "ear", "typeL", "typeR", "space", "enter1", "enter2", "cheer", "page", "doze", "sleep"]
COLS, ROWS = 4, 3
HEIGHT = 96

im = np.asarray(Image.open(SHEET).convert("RGB")).astype(int)
H, W, _ = im.shape
bg = np.median(np.concatenate([im[:8, :8].reshape(-1, 3), im[-8:, -8:].reshape(-1, 3)]), axis=0)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
# "green screen": clearly green-dominant pixels close to the sampled background
dist = np.sqrt(((im - bg) ** 2).sum(axis=2))
is_bg = (dist < 90) | ((g > 150) & (g > r + 50) & (g > b + 60))

cw, ch = W / COLS, H / ROWS
boxes = []
for i in range(COLS * ROWS):
    cx, cy = i % COLS, i // COLS
    x0, y0, x1, y1 = int(cx * cw), int(cy * ch), int((cx + 1) * cw), int((cy + 1) * ch)
    fg = ~is_bg[y0:y1, x0:x1]
    # ignore specks: keep rows/cols with a few foreground pixels
    ys = np.where(fg.sum(axis=1) > 2)[0]
    xs = np.where(fg.sum(axis=0) > 2)[0]
    boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

# one shared crop box (in cell coordinates) so the monkey never jumps between frames
bx0 = min(b[0] for b in boxes); by0 = min(b[1] for b in boxes)
bx1 = max(b[2] for b in boxes); by1 = max(b[3] for b in boxes)
print("shared box", bx0, by0, bx1, by1)

frames = []
for i, name in enumerate(NAMES):
    cx, cy = i % COLS, i // COLS
    x0, y0 = int(cx * cw), int(cy * ch)
    rgb = im[y0 + by0:y0 + by1, x0 + bx0:x0 + bx1].astype(np.uint8)
    alpha = np.where(is_bg[y0 + by0:y0 + by1, x0 + bx0:x0 + bx1], 0, 255).astype(np.uint8)
    # remove green spill on edge pixels
    rgbf = rgb.astype(int)
    spill = rgbf[..., 1] > np.maximum(rgbf[..., 0], rgbf[..., 2]) + 20
    rgbf[..., 1] = np.where(spill, np.maximum(rgbf[..., 0], rgbf[..., 2]), rgbf[..., 1])
    img = Image.fromarray(np.dstack([rgbf.astype(np.uint8), alpha]), "RGBA")
    w = round(img.width * HEIGHT / img.height)
    small = img.resize((w, HEIGHT), Image.LANCZOS)
    a = np.asarray(small).copy()
    a[..., 3] = np.where(a[..., 3] > 110, 255, 0)  # hard pixel edges
    frames.append(Image.fromarray(a, "RGBA"))


def base_center(img):
    """x centre and bottom row of the typewriter base (the lowest solid rows)."""
    al = np.asarray(img)[..., 3] > 0
    rows = np.where(al.any(axis=1))[0]
    bottom = rows.max()
    band = al[bottom - 5:bottom + 1]
    xs = np.where(band.any(axis=0))[0]
    return (xs.min() + xs.max()) / 2, bottom


# line every frame up on the typewriter base so the monkey never hops sideways
ref_cx, ref_bottom = base_center(frames[0])
pad = 8
aligned = []
for name, f in zip(NAMES, frames):
    cx, bottom = base_center(f)
    dx, dy = round(ref_cx - cx), ref_bottom - bottom
    canvas = Image.new("RGBA", (f.width + pad * 2, HEIGHT), (0, 0, 0, 0))
    canvas.alpha_composite(f, (pad + dx, dy))
    aligned.append((name, canvas, dx, dy))
# trim to the union of all frames so they stay the same size
union = None
for _, c, _, _ in aligned:
    bb = c.getbbox()
    union = bb if union is None else (min(union[0], bb[0]), 0, max(union[2], bb[2]), HEIGHT)
frames = []
for name, c, dx, dy in aligned:
    c = c.crop(union)
    c.save(OUT / f"{name}.png")
    frames.append(c)
    if dx or dy:
        print(f"aligned {name}: dx={dx} dy={dy}")

# preview strip on a taskbar-dark and a light background
pw = sum(f.width for f in frames) + 10 * (len(frames) + 1)
prev = Image.new("RGBA", (pw, HEIGHT * 2 + 30), (32, 32, 32, 255))
prev.paste((243, 243, 243, 255), (0, HEIGHT + 15, pw, HEIGHT * 2 + 30))
x = 10
for f in frames:
    prev.alpha_composite(f, (x, 5))
    prev.alpha_composite(f, (x, HEIGHT + 20))
    x += f.width + 10
prev.save(ROOT / "branding" / "monkey-frames-preview.png")
print("frames:", frames[0].size, "->", OUT)
