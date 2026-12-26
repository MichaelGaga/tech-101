"""Turns the pictures from laptop.py into what the app loads: assets/ui/r3/*.webp and r3.js.

    python tools/render3d/pack.py PICTURES assets/ui/r3
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ORDER = ["screen", "chip", "memory", "storage", "fan", "battery", "keyboard"]
TURNS, COLS, CELL = 30, 6, 480


def hull(im):
    """The outline round a cut-out part, as a few corners."""
    a = im.getchannel("A").point(lambda v: 255 if v > 60 else 0)
    pts = []
    for y in range(0, a.height, 3):
        row = a.crop((0, y, a.width, y + 1)).getbbox()
        if row:
            pts += [(row[0], y), (row[2], y)]
    pts = sorted(set(pts))

    def half(ps):
        out = []
        for p in ps:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]
    ring = half(pts) + half(pts[::-1])
    keep = []
    for p in ring:                                  # drop corners that sit almost on top of each other
        if not keep or abs(p[0] - keep[-1][0]) + abs(p[1] - keep[-1][1]) > 14:
            keep.append(p)
    return keep


def soften(im, fade):
    """Makes the shadow lighter, and lets it fade out where the mask `fade` does. The thing itself stays as it is."""
    a = im.getchannel("A")
    soft = ImageChops.multiply(a.point(lambda v: max(0, int(v * 0.72) - 5)), fade)
    im.putalpha(Image.composite(a, soft, a.point(lambda v: 255 if v > 245 else 0)))


def sheets(src, out, k):
    """The turning views of one thing: a sheet of 30 pictures for each of the three heights."""
    for h in range(3):
        sheet = Image.new("RGBA", (COLS * CELL, -(-TURNS // COLS) * CELL))
        for f in range(TURNS):
            im = Image.open(src / f"spin-{k}-{h}-{f:02d}.png").convert("RGBA")
            sheet.paste(im.resize((CELL, CELL)) if im.width != CELL else im, (f % COLS * CELL, f // COLS * CELL))
        sheet.save(out / f"spin-{k}-{h}.webp", quality=84, alpha_quality=88, method=5)


def main(src: Path, out: Path):
    out.mkdir(parents=True, exist_ok=True)
    cuts = {k: Image.open(src / f"cut-{k}.png").convert("RGBA") for k in ORDER}
    full = Image.open(src / f"stage-{len(ORDER)}.png").convert("RGBA")
    solid = full.getchannel("A").point(lambda v: 255 if v > 245 else 0).getbbox()
    m = 46
    x0, y0, x1, y1 = max(0, solid[0] - m), max(0, solid[1] - 12), min(full.width, solid[2] + m), min(full.height, solid[3] + m)
    W, H = x1 - x0, y1 - y0
    # let the soft shadow fade out before the edge of the picture
    fade = Image.new("L", (W, H), 0)
    ImageDraw.Draw(fade).rounded_rectangle((26, 0, W - 26, H - 26), 60, fill=255)
    fade = fade.filter(ImageFilter.GaussianBlur(17))
    for n in range(len(ORDER) + 1):
        im = Image.open(src / f"stage-{n}.png").convert("RGBA").crop((x0, y0, x1, y1))
        soften(im, fade)
        im.save(out / f"laptop-{n}.webp", quality=88, alpha_quality=90, method=6)
    bare = Image.open(src / f"stage-{len(ORDER) - 1}.png").convert("RGBA").getchannel("A").point(lambda v: 255 if v > 245 else 0).getbbox()
    parts = {}
    for k, im in cuts.items():
        b = im.getchannel("A").getbbox()
        c = im.crop(b)
        c.save(out / f"cut-{k}.webp", quality=88, alpha_quality=92, method=6)
        x, y = b[0] - x0, b[1] - y0
        ring = [(px + x, py + y) for px, py in hull(c)]
        corner = max(ring, key=lambda p: p[0] - p[1])
        parts[k] = {"x": x, "y": y, "w": c.width, "h": c.height, "hull": ring, "badge": [min(W - 34, corner[0] - 14), max(34, corner[1] + 14)]}
    for k in ORDER:
        sheets(src, out, k)
    data = {"w": W, "h": H, "lap": min(W, bare[2] - x0 + 60), "cell": CELL, "turns": TURNS, "cols": COLS, "order": ORDER, "parts": parts}
    (out / "r3.js").write_text("// Made by tools/render3d/pack.py: where each part sits in the big picture of the laptop.\nconst R3 = " + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(W, H, f"{sum(f.stat().st_size for f in out.iterdir()) / 1e6:.1f} MB in {len(list(out.iterdir()))} files")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
