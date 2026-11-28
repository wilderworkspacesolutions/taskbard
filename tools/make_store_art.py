"""Build itch.io store art: cover (630x500) and a toast illustration.

Usage: python tools/make_store_art.py
Uses the Windows system fonts already on this PC to render text into images.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "itch"
OUT.mkdir(exist_ok=True)
FONTS = Path("C:/Windows/Fonts")
NAVY = (15, 29, 61)
CREAM = (246, 239, 226)
GOLD = (217, 154, 30)


def transparent(path):
    """White background to alpha, keeping colours exact."""
    a = np.asarray(Image.open(path).convert("RGB")).astype(float)
    alpha = ((255 - a) / 255).max(axis=2)
    alpha = np.where(alpha < 0.06, 0, alpha)
    safe = np.where(alpha == 0, 1, alpha)
    rgb = 255 - (255 - a) / safe[..., None]
    img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype("uint8"), "RGBA")
    return img.crop(img.getbbox())


def cream_letters(img):
    a = np.asarray(img).astype(float)
    navy = a[..., 2] >= a[..., 0]
    for i, c in enumerate(CREAM):
        a[..., i] = np.where(navy, c, a[..., i])
    return Image.fromarray(a.astype("uint8"), "RGBA")


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


# ---------- cover 630x500 ----------
cover = Image.new("RGBA", (630, 500), NAVY + (255,))
d = ImageDraw.Draw(cover)
mark = cream_letters(transparent(ROOT / "branding" / "wordmark-inkwell-v2.png"))
w = 520
mark = mark.resize((w, round(mark.height * w / mark.width)), Image.LANCZOS)
cover.alpha_composite(mark, ((630 - w) // 2, 120))
tag = "The bard in your taskbar."
f = font("georgiai.ttf", 30)
tw = d.textlength(tag, font=f)
d.text(((630 - tw) / 2, 120 + mark.height + 34), tag, font=f, fill=GOLD)
sub = "Type a classic. Keep going."
f2 = font("segoeui.ttf", 20)
sw = d.textlength(sub, font=f2)
d.text(((630 - sw) / 2, 120 + mark.height + 84), sub, font=f2, fill=CREAM)
cover.convert("RGB").save(OUT / "cover-630x500.png")

# ---------- toast illustration (matches the real Windows toast layout) ----------
W, H = 740, 222
toast = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(toast)
d.rounded_rectangle((0, 0, W - 1, H - 1), radius=14, fill=(32, 32, 32, 255), outline=(58, 58, 58, 255))
icon = Image.open(ROOT / "branding" / "icon-1024.png").convert("RGBA")
toast.alpha_composite(icon.resize((22, 22), Image.LANCZOS), (24, 20))
d.text((56, 19), "Taskbard", font=font("segoeui.ttf", 17), fill=(205, 205, 205))
d.text((W - 92, 14), "\u00b7\u00b7\u00b7", font=font("segoeui.ttf", 22), fill=(205, 205, 205))
d.text((W - 44, 16), "\u2715", font=font("seguisym.ttf", 18), fill=(205, 205, 205))
toast.alpha_composite(icon.resize((88, 88), Image.LANCZOS), (24, 74))
x = 132
d.text((x, 70), "You've typed as many words as Homer's Iliad!", font=font("seguisb.ttf", 22), fill=(245, 245, 245))
d.text((x, 104), "633,833 letters / 152,757 words", font=font("segoeui.ttf", 20), fill=(214, 214, 214))
d.text((x, 134), "Shelf space secured. Keep going!", font=font("segoeui.ttf", 20), fill=(214, 214, 214))
d.text((x, 176), "Epics and Myth \u00b7 64 of 164 books on your shelf", font=font("segoeui.ttf", 16), fill=(150, 150, 150))
toast.save(OUT / "screenshots" / "toast-iliad.png")
print("ok")
