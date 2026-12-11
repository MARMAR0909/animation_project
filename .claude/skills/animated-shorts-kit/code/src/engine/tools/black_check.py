#!/usr/bin/env python3
"""ENGINE tool: BLACK gate analysis. usage: python black_check.py <still.png> [<still.png> ...]   (all = repeats of the SAME frame)
One JSON line per still: mean luma, live = share of picture tiles that hold a picture (not black, not flat, not just grain), diff = mean abs difference to the
per-pixel median of all repeats, blob = the largest tile difference (a missing model / texture moves one area, not the mean).
Tiles, not the whole-frame mean: a black 3D scene with a bright badge or caption on top must still read as black."""
import sys, json
import numpy as np
from PIL import Image

GX, GY = 9, 16          # 60 px tiles at 540x960
LIVE_STD = 2.0          # a tile is live if its brightness varies between 10 px blocks (blocks, not pixels: film grain over an empty scene is 'texture' too)
                        # calibrated on _template: good shots 0.85-1.0 live, black or empty scene + badge 0.15

ims = [np.asarray(Image.open(p).convert('RGB'), dtype=np.float32) for p in sys.argv[1:]]
def tiles(a):
    h, w = a.shape[:2]; th, tw = h // GY, w // GX
    return a[:th * GY, :tw * GX].reshape(GY, th, GX, tw).transpose(0, 2, 1, 3).reshape(GY * GX, th * tw)
def luma(a): return a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
def liveness(a):
    L = luma(a); b = L.shape[1] // (GX * 6); L = L[:L.shape[0] // b * b, :L.shape[1] // b * b]
    return tiles(L.reshape(L.shape[0] // b, b, L.shape[1] // b, b).mean(axis=(1, 3))).std(axis=1) > LIVE_STD
good = [a for a in ims if liveness(a).mean() >= 0.5] or ims   # black repeats must not drag the reference picture with them
med = np.median(np.stack(good), axis=0) if len(good) > 2 else good[0]
for p, a in zip(sys.argv[1:], ims):
    L = luma(a); live = liveness(a); d = np.abs(a - med).mean(axis=2)
    print(json.dumps({'file': p, 'mean': round(float(L.mean()), 1), 'live': round(float(live.mean()), 3),
                      'diff': round(float(d.mean()), 2), 'blob': round(float(tiles(d).mean(axis=1).max()), 2)}))
