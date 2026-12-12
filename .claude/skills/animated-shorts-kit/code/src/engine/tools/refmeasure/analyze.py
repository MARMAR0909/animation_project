# Per-frame measurement of a reference Short: edits (hard cuts, dissolves) + camera motion + look.
import sys, json, cv2, numpy as np
from skimage.metrics import structural_similarity as ssim
path, out = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(path); fps = cap.get(cv2.CAP_PROP_FPS)
W, H = 180, 320
frames, cols = [], []
while True:
    ok, fr = cap.read()
    if not ok: break
    sm = cv2.resize(fr, (W, H), interpolation=cv2.INTER_AREA)
    cols.append(sm); frames.append(cv2.cvtColor(sm, cv2.COLOR_BGR2GRAY))
n = len(frames)
def hist(c):
    h = cv2.calcHist([cv2.cvtColor(c, cv2.COLOR_BGR2HSV)], [0, 1], None, [30, 32], [0, 180, 0, 256])
    return cv2.normalize(h, h).flatten()
hs = [hist(c) for c in cols]
def flow_res(a, b):
    f = cv2.calcOpticalFlowFarneback(b, a, None, 0.5, 3, 15, 3, 5, 1.2, 0)  # b -> a
    gx, gy = np.meshgrid(np.arange(W), np.arange(H))
    warped = cv2.remap(a, (gx + f[..., 0]).astype(np.float32), (gy + f[..., 1]).astype(np.float32), cv2.INTER_LINEAR)
    return float(np.mean(np.abs(warped.astype(np.float32) - b.astype(np.float32))))
rec = []
for i in range(n):
    r = dict(f=i)
    c = cols[i]; hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV)
    r['luma'] = float(frames[i].mean()); r['lstd'] = float(frames[i].std()); r['sat'] = float(hsv[..., 1].mean())
    if i == 0:
        r.update(mad=0, ssim=1, hc=1, res=0, tx=0, ty=0, sc=1, rot=0, inl=0); rec.append(r); continue
    a, b = frames[i - 1], frames[i]
    r['mad'] = float(np.mean(cv2.absdiff(a, b)))
    r['ssim'] = float(ssim(a, b))
    r['hc'] = float(cv2.compareHist(hs[i - 1], hs[i], cv2.HISTCMP_CORREL))
    r['res'] = flow_res(a, b)
    p0 = cv2.goodFeaturesToTrack(a, 300, 0.01, 6)
    tx = ty = rot = 0.0; sc = 1.0; inl = 0
    if p0 is not None and len(p0) >= 8:
        p1, st, _ = cv2.calcOpticalFlowPyrLK(a, b, p0, None, winSize=(21, 21), maxLevel=3)
        g = st.flatten() == 1
        if g.sum() >= 8:
            M, mask = cv2.estimateAffinePartial2D(p0[g], p1[g], method=cv2.RANSAC, ransacReprojThreshold=2.0)
            if M is not None:
                sc = float(np.hypot(M[0, 0], M[1, 0])); rot = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
                # translation of the frame centre
                cx, cy = W / 2, H / 2
                tx = float(M[0, 0] * cx + M[0, 1] * cy + M[0, 2] - cx); ty = float(M[1, 0] * cx + M[1, 1] * cy + M[1, 2] - cy)
                inl = float(mask.mean())
    r.update(tx=tx, ty=ty, sc=sc, rot=rot, inl=inl)
    rec.append(r)
# dissolve test: F(f) ~ a F(f-3) + (1-a) F(f+3)
for i in range(3, n - 3):
    A = frames[i - 3].astype(np.float32); B = frames[i + 3].astype(np.float32); F = frames[i].astype(np.float32)
    d = A - B; den = float((d * d).sum())
    ends = float(np.mean(np.abs(d)))
    if den < 1 or ends < 8: continue
    al = float(((F - B) * d).sum() / den)
    resid = float(np.mean(np.abs(F - (al * A + (1 - al) * B))))
    rec[i].update(dis_a=al, dis_r=resid, dis_ends=ends,
                  dis_fa=float(np.mean(np.abs(F - A))), dis_fb=float(np.mean(np.abs(F - B))))
json.dump(dict(fps=fps, n=n, W=W, H=H, rec=rec), open(out, 'w'))
print(path, n, 'frames', fps)
