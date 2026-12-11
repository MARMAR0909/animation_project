#!/usr/bin/env python3
"""ENGINE tool: FRAME0 gate analysis. usage: python frame0_check.py <frame0.png> <frame1.png>
Prints one JSON line: mean luma (0-255), luma std, mean abs diff frame0 vs frame1, and the share of near-white / near-black pixels in the caption band
(62-74 % of the height, where Video.tsx draws captions: white fill with a black stroke)."""
import sys, json
from PIL import Image, ImageChops, ImageStat
a = Image.open(sys.argv[1]).convert('RGB'); b = Image.open(sys.argv[2]).convert('RGB')
L = a.convert('L'); st = ImageStat.Stat(L)
d = ImageStat.Stat(ImageChops.difference(a, b).convert('L')).mean[0]
w, h = a.size; band = L.crop((0, int(h * 0.62), w, int(h * 0.74))); hist = band.histogram(); n = w * (int(h * 0.74) - int(h * 0.62))
print(json.dumps({'mean': round(st.mean[0], 1), 'std': round(st.stddev[0], 1), 'diff': round(d, 2), 'white': round(sum(hist[250:]) / n, 4), 'black': round(sum(hist[:6]) / n, 4), 'size': [w, h]}))
