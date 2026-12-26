"""Turns the pictures from things.py into what the app loads: assets/ui/r3/*.webp and things.js.

    python tools/render3d/pack_things.py PICTURES assets/ui/r3
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
from pack import hull, sheets, soften  # noqa: E402

ROOM = ["car", "lamp", "phone", "card", "cat", "book", "tv", "microwave", "kettle", "washer"]
ICONS = ROOM + ["tablet", "laptop", "mouse", "speaker", "cupboard", "server", "wifi", "website", "list", "fine", "fishy", "owner", "manager", "cable",
                "camera", "maps", "clock", "torch", "messages", "calculator"]
PLAY = ["star", "balloon0", "balloon1", "balloon2", "balloon3", "apple", "basket", "flower"]
HINTS = ["hint", "hintleft", "hintright"]
GIFT = ["giftbox", "giftlid", "treat0", "treat1", "treat2"]
SCENES = [["sign-on", "sign-off"], ["robot-flat", "robot-flood", "robot-good"], ["house-ok", "house-cable", "house-box"], ["kitchen"]]


def light(im):
    """See-through things that are not shadow, such as steam and the torch's beam: shadow is black."""
    return ImageChops.multiply(im.convert("HSV").getchannel("V").point(lambda v: 255 if v > 150 else 0), im.getchannel("A").point(lambda v: 255 if v > 24 else 0))


def solid(im):
    return ImageChops.lighter(im.getchannel("A").point(lambda v: 255 if v > 245 else 0), light(im)).getbbox()


def union(boxes):
    return [min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)]


def cropped(ims, edge):
    """The same cut for each picture: round the thing, with room for a shadow that fades out before the edge."""
    x0, y0, x1, y1 = union([solid(im) for im in ims])
    box = (max(0, x0 - edge), max(0, y0 - 6), min(ims[0].width, x1 + edge), min(ims[0].height, y1 + edge))
    w, h = box[2] - box[0], box[3] - box[1]
    fade = Image.new("L", (w, h), 0)
    ImageDraw.Draw(fade).rounded_rectangle((edge * 0.55, edge * 0.55, w - edge * 0.55, h - edge * 0.55), edge * 1.4, fill=255)
    fade = fade.filter(ImageFilter.GaussianBlur(edge * 0.28))
    out = []
    for im in ims:
        c = im.crop(box)
        a, see = c.getchannel("A"), light(c)
        soften(c, fade)
        c.putalpha(Image.composite(a, c.getchannel("A"), see))
        out.append(c)
    return out, box


def main(src: Path, out: Path):
    got = {}
    load = lambda k: Image.open(src / f"{k}.png").convert("RGBA")

    def save(k, im, quality=88):
        im.save(out / f"t-{k}.webp", quality=quality, alpha_quality=90, method=6)
        got[k] = [im.width, im.height]
    for k in ICONS:
        save(k, cropped([load(k)], 30)[0][0])
    for k in PLAY:
        im = load(k)
        save(k, im.crop(im.getbbox()))
    ims = [load(k) for k in HINTS]
    box = union([im.getbbox() for im in ims])
    for k, im in zip(HINTS, ims):
        save(k, im.crop(box))
    # the present: the box, what is inside, the front of the box again, and the lid, all on top of one another
    ims = {k: load(k) for k in GIFT}
    box = union([im.getbbox() for im in ims.values()])
    pts = json.loads((src / "giftbox.json").read_text())
    front = Image.new("L", ims["giftbox"].size, 0)
    ImageDraw.Draw(front).polygon([tuple(pts["back"]), tuple(pts["left"]), tuple(pts["right"]), (front.width, pts["right"][1]), (front.width, front.height), (0, front.height), (0, pts["back"][1])], fill=255)
    ims["giftfront"] = ims["giftbox"].copy()
    ims["giftfront"].putalpha(Image.composite(ims["giftbox"].getchannel("A"), Image.new("L", front.size, 0), front))
    for k, im in ims.items():
        save(k, im.crop(box))
    spots = {}
    for names in SCENES:
        ims, box = cropped([load(k) for k in names], 46 if names[0] in ("house-ok", "kitchen") else 34)
        for k, im in zip(names, ims):
            save(k, im)
        f = src / f"{names[0]}.json"
        if f.exists():
            spots[names[0].split("-")[0]] = {k: [round(x - box[0]), round(y - box[1])] for k, (x, y) in json.loads(f.read_text()).items()}
    # the living room, and each thing in it by itself
    (room,), box = cropped([load("room")], 40)
    save("room", room, 86)
    things = {}
    for k in ROOM:
        im = load(f"room-{k}").crop(box)
        b = im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
        c = im.crop(b)
        save(f"room-{k}", c)
        del got[f"room-{k}"]
        ring = [(x + b[0], y + b[1]) for x, y in hull(c)]
        corner = max(ring, key=lambda p: p[0] - p[1])
        things[k] = {"x": b[0], "y": b[1], "w": c.width, "h": c.height, "hull": ring, "mark": [min(room.width - 40, corner[0] - 6), max(40, corner[1] + 6)]}
    for k in ROOM:
        if (src / f"spin-{k}-2-29.png").exists():
            sheets(src, out, k)
        else:
            print("no turning views of", k)
    data = {"size": got, "room": things, "spots": spots}
    (out / "things.js").write_text("// Made by tools/render3d/pack_things.py: how big each picture is, and where things sit in the big ones.\nconst T3 = " + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{sum(f.stat().st_size for f in out.iterdir()) / 1e6:.1f} MB in {len(list(out.iterdir()))} files")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
