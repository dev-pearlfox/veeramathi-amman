"""Cuts the page 10 gift pictures out of the five picture sheets (3 x 2 objects each, on pure white) into one small JPEG per object.
A few objects were made again on their own, one picture each (REPLACEMENTS, 28 Dec 2026): those are cut from their own file and the sheet's version is skipped.

The JPEGs are laid on the cream of the Rich Festive cards (CARD) instead of being transparent: Chrome copies a JPEG into a PDF as it is, but re-packs a transparent
picture (about 74 KB each in the PDF instead of about 6 KB). If the card colour in invitation-gifts.css (--g-card) changes, change CARD here too and run this again.

  /tmp/imgenv/bin/python scripts/cut-gift-pictures.py [sheets folder] [max side in px] [jpeg quality] [chroma subsampling 0-2]

Needs Pillow, numpy and scipy (python3 -m venv /tmp/imgenv && /tmp/imgenv/bin/pip install pillow numpy scipy).
The sheets and single pictures are NOT in the repository (only the small results are): the owner generated them in ChatGPT with the prompts of the 26 and 28 Dec 2026 sessions.
A single picture needs: pure white background, the whole object inside the frame (a few pixels of margin), one object (or one group), nothing else on it.
Objects do not always stay inside their grid cell, so the pieces of the picture are grouped by the cell their centre is in, not cut with a fixed box.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SHEETS = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "Desktop/page10-pictures"
MAX_SIDE = int(sys.argv[2]) if len(sys.argv) > 2 else 160
QUALITY = int(sys.argv[3]) if len(sys.argv) > 3 else 82
SUBSAMPLING = int(sys.argv[4]) if len(sys.argv) > 4 else 2   # 0 = full colour detail, 2 = quarter (the smaller files; the eye does not see it at this size)
OUT = Path(__file__).resolve().parent.parent / "functions-dashboard/invitation/gifts"
NAMES = {   # reading order: left to right, top row first
    1: ["breakfast", "pongal", "puliyodharai", "panchamirtham", "ghee", "lemon"],
    2: ["coconut", "sugarcane", "flowers", "banana", "kungumam", "prasada-bag"],
    3: ["crown", "saree-silk", "sarees", "pambai", "invitation", "eb-bill"],
    4: ["water", "pooja-set", "bucket", "focus-light", "stool", "coconut-stand"],
    5: ["lamp", "camphor", "milk", "fruits", "rice", "gift"],
}
SPLITS = {3: 1036}   # sheet -> x of a vertical cut in the TOP row, for two objects that touch (sheet 3: the silk saree and the saree stack; the thinnest column between them)
REPLACEMENTS = {   # owner, 28 Dec 2026: object -> its own picture file (in the sheets folder), made again with a better angle (EB lettering on it; the whole sugarcane; focus lights without stands)
    "eb-bill": "Vintage Electricity Meter and Glowing Bulb Plaque.png",
    "sugarcane": "Diagonally Bundled Purple Sugarcane with Green Leaves.png",
    "focus-light": "Symmetrical LED Floodlights on White.png",
}
CARD = (255, 250, 240)   # #fffaf0, the card colour (--g-card in invitation-gifts.css)
WHITE = 246   # a pixel whose darkest colour is at least this is background, when it can be reached from the edge of the picture


def remove_background(rgb):
    """Returns (colour, alpha) of a picture on white: the white that touches the picture's edge becomes transparent; the white INSIDE an object (rice, idli, bottles) stays."""
    darkest = rgb.min(axis=2)
    labels, _ = ndi.label(darkest >= WHITE)
    edge_labels = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0}
    pure, _ = ndi.label(darkest >= 254)   # pockets of the pure white, shut in by the object (between the legs of the stool): background too, when they are big
    sizes = ndi.sum(np.ones_like(pure), pure, index=np.arange(1, pure.max() + 1))
    big_pockets = [i + 1 for i, size in enumerate(sizes) if size >= 700]
    background = np.isin(labels, list(edge_labels)) | np.isin(pure, big_pockets)
    soft = ndi.binary_dilation(background, iterations=2) & ~background   # the 2 pixel ring around the objects: a smooth edge, no white halo
    alpha = np.where(background, 0.0, 1.0)
    ring_alpha = np.clip((WHITE + 4 - darkest) / 60.0, 0.0, 1.0)
    alpha = np.where(soft, np.minimum(alpha, ring_alpha), alpha)
    safe = np.maximum(alpha, 0.05)[..., None]
    color = np.clip((rgb - 255.0 * (1 - alpha[..., None])) / safe, 0, 255)   # take the white out of the edge colours
    return color, alpha


def save_picture(color, alpha, keep, name, where):
    """Crops to what is kept, shrinks, lays it on the card colour and saves name.jpg."""
    ys, xs = np.nonzero(keep)
    rgba = np.dstack([color, alpha * 255.0 * keep]).astype(np.uint8)
    image = Image.fromarray(rgba, "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    image.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    flat = Image.new("RGB", image.size, CARD)
    flat.paste(image, mask=image.getchannel("A"))
    target = OUT / f"{name}.jpg"
    flat.save(target, "JPEG", quality=QUALITY, optimize=True, progressive=False, subsampling=SUBSAMPLING)
    print(f"{where} {name:14} {image.size[0]}x{image.size[1]}  {target.stat().st_size / 1024:.1f} KB")


def cut_sheet(number, names):
    rgb = np.asarray(Image.open(SHEETS / f"sheet{number}.png").convert("RGB")).astype(np.float32)
    h, w, _ = rgb.shape
    color, alpha = remove_background(rgb)
    shape = ndi.binary_dilation(alpha > 0.02, iterations=2)
    if number in SPLITS: shape[: h // 2, SPLITS[number] - 1 : SPLITS[number] + 1] = False
    pieces, count = ndi.label(shape)
    cells = {}
    for index in range(1, count + 1):
        ys, xs = np.nonzero(pieces == index)
        if len(ys) < 400: continue                                  # dust
        cells.setdefault((int(ys.mean() * 2 // h), int(xs.mean() * 3 // w)), []).append(index)
    assert len(cells) == 6, f"sheet{number}: found {len(cells)} objects, not 6: {sorted(cells)}"
    for position, (cell, indexes) in zip(range(6), sorted(cells.items())):
        if names[position] in REPLACEMENTS: continue                # made again on its own: cut_single does it
        keep = ndi.binary_dilation(np.isin(pieces, indexes), iterations=2) & (alpha > 0)   # (grown back by the 2 pixels the merge step added)
        save_picture(color, alpha, keep, names[position], f"sheet{number} #{position + 1}")


def cut_single(name, filename):
    rgb = np.asarray(Image.open(SHEETS / filename).convert("RGB")).astype(np.float32)
    color, alpha = remove_background(rgb)
    pieces, count = ndi.label(ndi.binary_dilation(alpha > 0.02, iterations=2))
    sizes = ndi.sum(np.ones_like(pieces), pieces, index=np.arange(1, count + 1))
    big = [i + 1 for i, size in enumerate(sizes) if size >= 400]         # everything but dust: a bundle or a pair is several pieces
    keep = ndi.binary_dilation(np.isin(pieces, big), iterations=2) & (alpha > 0)
    save_picture(color, alpha, keep, name, "single")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for number, names in NAMES.items():
        cut_sheet(number, names)
    for name, filename in REPLACEMENTS.items():
        cut_single(name, filename)
