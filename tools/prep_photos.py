"""Kings Inn photo prep: honest, light-touch cleanup for the website.

What it does to each photo (and nothing else):
  1. Turns it upright (phone rotation tag).
  2. Fixes color cast a little (gray-world white balance, half strength).
  3. Evens out exposure a little (auto levels, clipped 0.5%, blended 60%).
  4. Lifts dark shadows slightly.
  5. Crops to 3:2 landscape and resizes to 1800x1200 (the site's slot size).
  6. Sharpens lightly for screens.
  7. Removes ALL metadata, including the phone's GPS location.
It never adds, removes or moves anything in the picture.

Setup (Windows, once):  py -m pip install pillow
Run:                    py prep_photos.py  INPUT_FOLDER  OUTPUT_FOLDER
Options:                --anchor top|center|bottom   where to keep when cropping (default center)
                        --strength 0..1               how much correction (default 1.0 = the light settings above)

Name your picks after the site slot before you run it, so the output drops straight in:
  exterior, sign, lobby, king-room, double-room, bathroom, pool, pool-wide
Originals are never changed. A side-by-side BEFORE | AFTER image for each photo goes in
OUTPUT_FOLDER/compare/ so you can check nothing looks fake.
"""
import argparse
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps, ImageFilter, ImageEnhance, ImageChops
except ImportError:
    sys.exit("Pillow is missing. Run:  py -m pip install pillow")
try:  # iPhone HEIC support, optional:  py -m pip install pillow-heif
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

SLOTS = {"exterior", "sign", "lobby", "king-room", "double-room", "bathroom", "pool", "pool-wide"}
W, H = 1800, 1200
EXTS = {".jpg", ".jpeg", ".png", ".heic", ".webp", ".tif", ".tiff"}


def white_balance(img, k):
    r, g, b = img.split()
    means = [sum(i * c for i, c in enumerate(ch.histogram())) / max(1, sum(ch.histogram())) for ch in (r, g, b)]
    gray = sum(means) / 3
    out = []
    for ch, m in zip((r, g, b), means):
        gain = 1 + k * ((gray / m if m else 1) - 1)
        gain = max(0.85, min(1.15, gain))  # never more than a 15% shift per channel
        out.append(ch.point(lambda v, g_=gain: min(255, int(v * g_))))
    return Image.merge("RGB", out)


def levels(img, k):
    auto = ImageOps.autocontrast(img, cutoff=0.5)
    return Image.blend(img, auto, 0.6 * k)


def lift_shadows(img, k):
    gamma = 1 - 0.12 * k  # brightens darks, leaves highlights alone
    lut = [min(255, int(255 * ((i / 255) ** gamma))) for i in range(256)]
    return img.point(lut * 3)


def crop_32(img, anchor):
    w, h = img.size
    target = W / H
    if w / h > target:  # too wide: trim sides
        nw = int(h * target)
        x = (w - nw) // 2
        return img.crop((x, 0, x + nw, h))
    nh = int(w / target)  # too tall: trim top/bottom
    y = {"top": 0, "center": (h - nh) // 2, "bottom": h - nh}[anchor]
    return img.crop((0, y, w, y + nh))


def process(src, dst_dir, anchor, k):
    img = Image.open(src)
    img = ImageOps.exif_transpose(img).convert("RGB")
    before = img.copy()
    w, h = img.size
    notes = []
    if h > w:
        notes.append("PORTRAIT photo: cropping to landscape cuts a lot. Reshoot sideways if you can.")
    img = white_balance(img, 0.5 * k)
    img = levels(img, k)
    img = lift_shadows(img, k)
    img = ImageEnhance.Color(img).enhance(1 + 0.05 * k)
    img = crop_32(img, anchor)
    if img.size[0] < W:
        notes.append(f"Only {img.size[0]}px wide after crop; upscaling will look soft. Use the original full-size file.")
    img = img.resize((W, H), Image.LANCZOS)
    img = img.filter(ImageFilter.UnsharpMask(radius=1.2, percent=int(60 * k), threshold=3))

    out = dst_dir / (src.stem.lower() + ".jpg")
    img.save(out, "JPEG", quality=84, optimize=True, progressive=True)  # no exif= : metadata/GPS dropped

    b = crop_32(before, anchor).resize((W // 2, H // 2), Image.LANCZOS)
    a = img.resize((W // 2, H // 2), Image.LANCZOS)
    board = Image.new("RGB", (W, H // 2), "white")
    board.paste(b, (0, 0)); board.paste(a, (W // 2, 0))
    (dst_dir / "compare").mkdir(exist_ok=True)
    board.save(dst_dir / "compare" / (src.stem.lower() + "-before-after.jpg"), quality=80)

    tag = "" if src.stem.lower() in SLOTS else "  (name is not a site slot; rename before dropping in)"
    print(f"OK  {src.name} -> {out.name}{tag}")
    for n in notes:
        print("    !", n)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("output")
    ap.add_argument("--anchor", default="center", choices=["top", "center", "bottom"])
    ap.add_argument("--strength", type=float, default=1.0)
    a = ap.parse_args()
    src_dir, dst_dir = Path(a.input), Path(a.output)
    if src_dir.resolve() == dst_dir.resolve():
        sys.exit("Use a different OUTPUT folder so originals are never overwritten.")
    dst_dir.mkdir(parents=True, exist_ok=True)
    k = max(0.0, min(1.0, a.strength))
    files = [p for p in sorted(src_dir.iterdir()) if p.suffix.lower() in EXTS]
    if not files:
        sys.exit("No photos found in " + str(src_dir))
    for p in files:
        try:
            process(p, dst_dir, a.anchor, k)
        except Exception as e:  # HEIC needs: py -m pip install pillow-heif  (or set the phone to "Most Compatible"/JPEG)
            print(f"FAIL {p.name}: {e}")


if __name__ == "__main__":
    main()
