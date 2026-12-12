# Strips around each candidate edit: frames c-2, c-1, c, c+1 (cut) — for checking by eye.
import sys, json, cv2, numpy as np
clip, kind, src = sys.argv[1], sys.argv[2], sys.argv[3]  # clip name, cuts or dis, folder holding the mp4
o = [json.loads(l) for l in open('stats.jsonl') if json.loads(l)['clip'] == clip][0]
ts = o['cuts'] if kind == 'cuts' else o['dissolves']
cap = cv2.VideoCapture(f'{src}/{clip}.mp4'); fr = []
while True:
    ok, f = cap.read()
    if not ok: break
    fr.append(cv2.resize(f, (90, 160)))
offs = [-2, -1, 0, 1] if kind == 'cuts' else [-5, -3, 0, 3, 5]
tiles = []
for t in ts:
    c = int(round(t * 30)); row = []
    for k in offs:
        im = fr[min(max(c + k, 0), len(fr) - 1)].copy(); row.append(im)
    r = np.hstack(row); cv2.rectangle(r, (0, 0), (60, 14), (0, 0, 0), -1)
    cv2.putText(r, f'{t:.2f}', (2, 11), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (0, 255, 255), 1)
    tiles.append(np.pad(r, ((2, 2), (2, 6), (0, 0))))
per = 3; rows = []
for i in range(0, len(tiles), per):
    g = tiles[i:i + per]
    while len(g) < per: g.append(np.zeros_like(tiles[0]))
    rows.append(np.hstack(g))
for p in range(0, len(rows), 8):
    cv2.imwrite(f'verify/{clip}_{kind}_{p//8}.jpg', np.vstack(rows[p:p + 8]))
