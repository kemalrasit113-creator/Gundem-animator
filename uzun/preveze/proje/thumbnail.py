#!/usr/bin/env python3
"""9:16 thumbnail from a rendered frame + a 2-3 word hook on top (same style as the video, no image generator needed).

usage:  python thumbnail.py <frame.jpg> "HOOK TEXT" [--out out/thumbnail.jpg] [--color #ffd23a]
Pick the frame with the funniest / most dramatic expression (render it alone at full quality:  node render.mjs stills/t "123").
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter


def font(size):
    for f in ("C:/Windows/Fonts/ariblk.ttf", "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Black.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/Library/Fonts/Arial Bold.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if len(a) < 2:
        print(__doc__); sys.exit(1)
    out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "out/thumbnail.jpg"
    col = sys.argv[sys.argv.index("--color") + 1] if "--color" in sys.argv else "#ffd23a"
    im = Image.open(a[0]).convert("RGB").resize((1080, 1920))
    text = a[1].upper()
    words = text.split(); lines = [" ".join(words[: (len(words) + 1) // 2]), " ".join(words[(len(words) + 1) // 2:])] if len(words) > 2 else [text]
    d = ImageDraw.Draw(im)
    size = 170
    while size > 60 and max(d.textlength(l, font=font(size)) for l in lines) > 960:
        size -= 6
    F = font(size); y = 170
    shadow = Image.new("RGBA", im.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(shadow)
    for l in lines:
        w = d.textlength(l, font=F); sd.text(((1080 - w) / 2 + 8, y + 10), l, font=F, fill=(0, 0, 0, 170)); y += int(size * 1.08)
    im.paste(shadow.filter(ImageFilter.GaussianBlur(6)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(im); y = 170
    for i, l in enumerate(lines):
        w = d.textlength(l, font=F)
        d.text(((1080 - w) / 2, y), l, font=F, fill=col if i == len(lines) - 1 else "#ffffff", stroke_width=max(6, size // 14), stroke_fill="#000000")
        y += int(size * 1.08)
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    im.save(out, quality=93); print(out)


if __name__ == "__main__":
    main()
