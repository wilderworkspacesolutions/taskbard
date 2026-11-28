"""Animated GIFs of the typewriter monkey for itch.io and the website.

Usage: python tools/make_gifs.py
Writes:
  itch/monkey-typing.gif     transparent loop, monkey only (for sitting on a line on a web page)
  itch/taskbard-raven.gif    banner: a word counter ticks up as he types, hits 1,075 (The Raven),
                             a Taskbard toast pops up and he proudly holds up the page.
Text uses Windows system fonts rendered into the image (no fonts bundled).
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FR = ROOT / "renderer" / "monkey"
OUT = ROOT / "itch"
OUT.mkdir(exist_ok=True)
FONTS = Path("C:/Windows/Fonts")
NAVY = (15, 29, 61)
GOLD = (217, 154, 30)
CREAM = (246, 239, 226)

frames = {p.stem: Image.open(p).convert("RGBA") for p in FR.glob("*.png")}
SCALE = 2  # crisp 2x pixel upscale


def big(name, scale=SCALE):
    f = frames[name]
    return f.resize((f.width * scale, f.height * scale), Image.NEAREST)


# one loop: type a line, space, type, carriage return ding, a blink, type again, cheer and show the page
SEQ = []
def add(name, ms):
    SEQ.append((name, ms))

add("idle", 600); add("blink", 140); add("idle", 400)
for _ in range(3):
    add("typeL", 110); add("typeR", 110)
add("space", 160)
for _ in range(3):
    add("typeL", 110); add("typeR", 110)
add("enter1", 160); add("enter2", 320)
add("idle", 300)
for _ in range(2):
    add("typeL", 110); add("typeR", 110)
add("space", 160)
for _ in range(2):
    add("typeL", 110); add("typeR", 110)
add("cheer", 500); add("page", 1300); add("cheer", 400); add("idle", 700); add("ear", 220); add("idle", 500)


def save_gif(images, durations, path, transparent):
    if transparent:
        # GIF has 1-bit transparency; our frames already have hard alpha edges
        pal = []
        for im in images:
            alpha = im.getchannel("A")
            p = im.convert("RGB").quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
            p.putpalette(p.getpalette()[:765] + [0, 0, 0])
            mask = alpha.point(lambda a: 255 if a < 128 else 0)
            p.paste(255, mask=mask)
            p.info["transparency"] = 255
            pal.append(p)
        pal[0].save(path, save_all=True, append_images=pal[1:], duration=durations, loop=0,
                    transparency=255, disposal=2, optimize=False)
    else:
        q = [im.convert("RGB").quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for im in images]
        q[0].save(path, save_all=True, append_images=q[1:], duration=durations, loop=0, optimize=False)


# ---------- 1. monkey only, transparent ----------
w = max(big(n).width for n, _ in SEQ)
h = max(big(n).height for n, _ in SEQ)
imgs, durs = [], []
for name, ms in SEQ:
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    f = big(name)
    c.alpha_composite(f, ((w - f.width) // 2, h - f.height))
    imgs.append(c); durs.append(ms)
save_gif(imgs, durs, OUT / "monkey-typing.gif", transparent=True)
print("monkey-typing.gif", (w, h), len(imgs), "frames", sum(durs), "ms")

# ---------- 2. itch banner: counter ticks to The Raven, toast pops ----------
BW, BH = 620, 250
f_small = ImageFont.truetype(str(FONTS / "segoeui.ttf"), 15)
f_label = ImageFont.truetype(str(FONTS / "segoeui.ttf"), 14)
f_count = ImageFont.truetype(str(FONTS / "georgiab.ttf"), 44)
f_title = ImageFont.truetype(str(FONTS / "seguisb.ttf"), 16)
f_body = ImageFont.truetype(str(FONTS / "segoeui.ttf"), 14)
icon = Image.open(ROOT / "branding" / "icon-1024.png").convert("RGBA").resize((44, 44), Image.LANCZOS)
icon_s = icon.resize((14, 14), Image.LANCZOS)

START, TARGET = 1060, 1075
mk_w = max(big(n).width for n, _ in SEQ)
mk_h = max(big(n).height for n, _ in SEQ)
mx, my = BW - mk_w - 18, BH - 22 - mk_h  # monkey sits on the taskbar line


def banner(name, words, toast_t, gold):
    im = Image.new("RGBA", (BW, BH), NAVY + (255,))
    d = ImageDraw.Draw(im)
    # a little taskbar along the bottom
    d.rectangle((0, BH - 22, BW, BH), fill=(10, 18, 40))
    d.line((0, BH - 22, BW, BH - 22), fill=(40, 56, 96), width=1)
    for i, x in enumerate((14, 34, 54)):
        d.ellipse((x, BH - 15, x + 8, BH - 7), fill=GOLD)
    d.rounded_rectangle((BW - 120, BH - 15, BW - 30, BH - 8), radius=4, fill=GOLD)
    # word counter
    d.text((24, 24), "WORDS TYPED", font=f_label, fill=(150, 165, 200))
    d.text((22, 40), f"{words:,}", font=f_count, fill=GOLD if gold else CREAM)
    d.text((24, 96), "The Raven is 1,075 words.", font=f_small, fill=(190, 200, 225))
    # toast, sliding in from the right toward the monkey
    if toast_t > 0:
        tw, th = 330, 104
        x_end = mx - tw - 10
        x = int(x_end + (1 - min(1, toast_t)) * 160)
        y = BH - 22 - th - 8
        card = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
        cd = ImageDraw.Draw(card)
        cd.rounded_rectangle((0, 0, tw - 1, th - 1), radius=8, fill=(32, 32, 32, 255), outline=(58, 58, 58, 255))
        card.alpha_composite(icon_s, (12, 9))
        cd.text((32, 6), "Taskbard", font=f_label, fill=(200, 200, 200))
        card.alpha_composite(icon, (12, 32))
        cd.text((66, 30), "You've typed as many words", font=f_title, fill=(245, 245, 245))
        cd.text((66, 50), "as Edgar Allan Poe's Raven!", font=f_title, fill=(245, 245, 245))
        cd.text((66, 74), "Quoth the keyboard: keep going!", font=f_body, fill=(210, 210, 210))
        im.alpha_composite(card, (x, y))
    f = big(name)
    im.alpha_composite(f, (mx + (mk_w - f.width) // 2, my + mk_h - f.height))
    return im


imgs, durs = [], []
words = START
typed_before_cheer = sum(1 for n, _ in SEQ[:SEQ.index(("cheer", 500))] if n in ("typeL", "typeR", "space"))
step = (TARGET - START) / max(1, sum(1 for n, _ in SEQ if n == "space") + 2)
spaces_seen = 0
toast_t = 0.0
for i, (name, ms) in enumerate(SEQ):
    if name == "space":
        spaces_seen += 1
    if name in ("enter2",):
        spaces_seen += 1
    cheering = name in ("cheer", "page") or (i > 0 and SEQ[i - 1][0] in ("cheer", "page") and name != "idle")
    reached = any(n == "cheer" for n, _ in SEQ[:i + 1])
    words = TARGET if reached else min(TARGET - 1, START + int(spaces_seen * 5))
    if reached:
        # slide the toast in over a few frames
        for k in (0.35, 0.7, 1.0) if toast_t < 1 else (1.0,):
            toast_t = k
            imgs.append(banner(name, words, toast_t, True)); durs.append(max(40, ms // 3) if k < 1 else ms)
        continue
    imgs.append(banner(name, words, 0, False)); durs.append(ms)
save_gif(imgs, durs, OUT / "taskbard-raven.gif", transparent=False)
print("taskbard-raven.gif", (BW, BH), len(imgs), "frames", sum(durs), "ms")
