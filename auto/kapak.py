#!/usr/bin/env python3
"""Uzun video kapağı (1280x720): iki kare yan yana + büyük, kalın, iki renkli başlık.
kullanım: python3 auto/kapak.py sol.jpg sag.jpg "ÜST SATIR" "ALT SATIR" çıktı.jpg"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/System/Library/Fonts/Supplemental/Arial Black.ttf", "C:/Windows/Fonts/ariblk.ttf"):
        if os.path.exists(f): return ImageFont.truetype(f, size)
    return ImageFont.load_default()

sol, sag, ust, alt, out = sys.argv[1:6]
W, H = 1280, 720
im = Image.new("RGB", (W, H))
for i, p in enumerate((sol, sag)):
    f = Image.open(p).convert("RGB").resize((W, H))
    f = ImageEnhance.Color(f).enhance(1.35); f = ImageEnhance.Contrast(f).enhance(1.12)
    c = f.crop((W // 4, 0, W // 4 + W // 2, H))
    im.paste(c, (i * W // 2, 0))
d = ImageDraw.Draw(im)
d.polygon([(W // 2 - 14, 0), (W // 2 + 14, 0), (W // 2 + 14, H), (W // 2 - 14, H)], fill="#111")
def yaz(t, y, col, maxw=1220, size=118):
    while size > 40 and d.textlength(t, font=font(size)) > maxw: size -= 4
    fn = font(size); w = d.textlength(t, font=fn)
    d.text(((W - w) / 2, y), t, font=fn, fill=col, stroke_width=max(6, size // 12), stroke_fill="#000")
    return size
tr = lambda t: t.replace("i", "İ").replace("ı", "I").upper()
yaz(tr(ust), 22, "#ffffff", size=96)
yaz(tr(alt), H - 170, "#ffd23a", size=128)
im.save(out, quality=92)
print("kapak:", out)
