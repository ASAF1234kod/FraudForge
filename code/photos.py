"""Crop and tone the stock photos to graphite greyscale for the Forensic Ledger deck."""
import os, sys
from PIL import Image, ImageOps, ImageEnhance
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(ROOT, "design", "photos", "raw"), os.path.join(ROOT, "design", "photos")
# name: (target w, target h in inches, focal x, focal y)
SPEC = {"chip": (3.9, 5.625, 0.30, 0.48), "pinpad": (1.6, 3.6, 0.45, 0.55), "padlock": (2.85, 1.3, 0.47, 0.55),
        "banknote": (2.7, 1.35, 0.50, 0.25), "magnifier": (4.2, 1.2, 0.55, 0.50)}
for n, (w, h, fx, fy) in SPEC.items():
    im = Image.open(os.path.join(RAW, n + ".jpg")); im = ImageOps.exif_transpose(im).convert("RGB")
    W, H = im.size; ar = w / h
    cw, ch = (W, int(W / ar)) if W / H < ar else (int(H * ar), H)
    x0 = min(max(int(fx * W - cw / 2), 0), W - cw); y0 = min(max(int(fy * H - ch / 2), 0), H - ch)
    im = im.crop((x0, y0, x0 + cw, y0 + ch)).resize((int(w * 300), int(h * 300)), Image.LANCZOS)
    g = ImageOps.grayscale(im); g = ImageOps.autocontrast(g, cutoff=1)
    g = ImageEnhance.Contrast(g).enhance(1.12)
    # graphite tone: map black to ink 0E1116, white to paper
    toned = ImageOps.colorize(g, black=(14, 17, 22), white=(250, 250, 249), mid=(128, 131, 137))
    toned.save(os.path.join(OUT, n + ".jpg"), quality=88)
    print(n, toned.size)
