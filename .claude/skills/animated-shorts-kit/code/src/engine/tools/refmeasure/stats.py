import sys, json, numpy as np
d = json.load(open(sys.argv[1])); R = d['rec']; n = d['n']; fps = d['fps']; W, H = d['W'], d['H']
g = lambda k, dflt=0: np.array([r.get(k, dflt) for r in R], float)
mad, ss, hc, res = g('mad'), g('ssim', 1), g('hc', 1), g('res')
# hard cut: single-frame spike of motion-compensated residual
cuts = []
for i in range(4, n - 4):
    nb = max(np.median(res[i-3:i]), np.median(res[i+1:i+4]))
    if res[i] > 2.5 * nb and res[i] > 10 and (ss[i] < 0.6 or hc[i] < 0.85):
        if not cuts or i - cuts[-1] > 3: cuts.append(i)
# dissolve frames
dis = []
for i, r in enumerate(R):
    if 'dis_a' not in r: continue
    if 0.2 < r['dis_a'] < 0.8 and r['dis_ends'] > 12 and r['dis_r'] < 0.5 * min(r['dis_fa'], r['dis_fb']):
        dis.append(i)
# group dissolve frames into events; drop those within 3 frames of a hard cut
ev = []
for i in dis:
    if ev and i - ev[-1][-1] <= 2: ev[-1].append(i)
    else: ev.append([i])
dev = [(e[0], e[-1]) for e in ev if not any(abs(c - (e[0]+e[-1])/2) <= 4 for c in cuts)]
edits = sorted([c for c in cuts] + [int((a+b)/2) for a, b in dev])
near = np.zeros(n, bool)
for e in cuts: near[max(0,e-3):e+4] = True
for a, b in dev: near[max(0,a-4):b+5] = True
# camera speed in % frame width / s
tx, ty, sc = g('tx'), g('ty'), g('sc', 1)
zoom = np.log(np.maximum(sc, 1e-3))
spd = (np.hypot(tx, ty) + np.abs(zoom) * H / 2) / W * 100 * fps
from scipy.ndimage import median_filter
spd = median_filter(spd, 5)
ok = ~near; ok[0] = False
mv = spd > 10
out = dict(clip=sys.argv[1].split('/')[-1][:-5], dur=n/fps, cuts=[round(c/fps,2) for c in cuts],
           dissolves=[round((a+b)/2/fps,2) for a,b in dev], n_cuts=len(cuts), n_dis=len(dev))
out['shots'] = len(edits) + 1; out['asl'] = n/fps/out['shots']
out['moving'] = float(mv[ok].mean()); out['drift'] = float((spd > 2)[ok].mean()); out['fast'] = float((spd > 60)[ok].mean())
# moves
moves = []; i = 1
while i < n:
    if ok[i] and mv[i]:
        j = i
        while j + 1 < n and ok[j+1] and mv[j+1]: j += 1
        if j - i + 1 >= 6:
            Z = zoom[i:j+1].sum() * H / 2; X = tx[i:j+1].sum(); Y = ty[i:j+1].sum()
            k = max([('zoom', abs(Z)), ('x', abs(X)), ('y', abs(Y))], key=lambda t: t[1])[0]
            typ = {'zoom': 'push' if Z > 0 else 'pull', 'x': 'lateral', 'y': 'tilt'}[k]
            seg = spd[i:j+1]; pk = int(np.argmax(seg))
            moves.append(dict(t0=i/fps, len=(j-i+1)/fps, typ=typ, mean=float(seg.mean()), peak=float(seg.max()), pkpos=pk/len(seg)))
        i = j + 1
    else: i += 1
out['n_moves'] = len(moves)
out['move_every'] = n/fps/max(1,len(moves))
from collections import Counter
c = Counter(m['typ'] for m in moves); out['types'] = {k: round(v/max(1,len(moves)),2) for k, v in c.items()}
out['move_len_med'] = float(np.median([m['len'] for m in moves])) if moves else 0
out['move_mean_med'] = float(np.median([m['mean'] for m in moves])) if moves else 0
out['move_peak_med'] = float(np.median([m['peak'] for m in moves])) if moves else 0
out['pkpos_med'] = float(np.median([m['pkpos'] for m in moves])) if moves else 0
# holds between moves
holds = [moves[k+1]['t0'] - (moves[k]['t0'] + moves[k]['len']) for k in range(len(moves)-1)]
out['hold_med'] = float(np.median(holds)) if holds else 0
out['roll_frames'] = float((np.abs(g('rot')) > 0.15)[ok].mean())
out['luma'] = float(g('luma').mean()); out['contrast'] = float(g('lstd').mean()); out['sat'] = float(g('sat').mean())
print(json.dumps(out))
