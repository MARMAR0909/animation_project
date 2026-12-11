#!/usr/bin/env python3
"""ENGINE tool: contact sheet of still images. usage: python grid.py <out.jpg> <img1> <img2> ...  (labels = file names, 270 px thumbnails, 6 per row)"""
import sys, os
from PIL import Image, ImageDraw
out, ims = sys.argv[1], sys.argv[2:]
if not ims: sys.exit('no images')
tw, th, cols = 270, 480, 6
rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * tw, rows * th), 'black'); d = ImageDraw.Draw(S)
for i, p in enumerate(ims):
    x, y = (i % cols) * tw, (i // cols) * th
    S.paste(Image.open(p).convert('RGB').resize((tw, th)), (x, y)); d.rectangle([x, y, x + 64, y + 14], fill='black'); d.text((x + 2, y + 1), os.path.splitext(os.path.basename(p))[0], fill='yellow')
S.save(out, quality=85); print(out)
