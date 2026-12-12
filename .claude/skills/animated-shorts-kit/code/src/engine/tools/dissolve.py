"""Cross-dissolves after the render (Ricks Clips grammar: 3-6 frame dissolves at a change of place or time, see
references/09_REFERENCE_SCORECARD.md). render.ps1 runs it when takes.ts uses crossDissolve().

usage: python dissolve.py in.mp4 out.mp4 dissolves.json [ffmpeg] [--crf N]
dissolves.json = [{"at": frame, "len": n}, ...]   at = first frame of the incoming take.

Centred on the cut: frames at-h .. at-h+len-1 (h = len // 2) become (1-w)*A + w*B with w = (i+1)/(len+1),
A = the outgoing take (live before the cut, its last frame held after it), B = the incoming take (its first frame held
before the cut, live after it). Each side is held for at most h+1 frames. The cut is first located to the frame (the
largest picture change within +-2 frames of `at`). Frame count, timing and audio do not change (audio is copied)."""
import sys, json, subprocess, collections
import numpy as np

args = [a for a in sys.argv[1:] if not a.startswith('--')]
crf = int(sys.argv[sys.argv.index('--crf') + 1]) if '--crf' in sys.argv else 16
if '--crf' in sys.argv: args.remove(str(crf))
src, dst, lst = args[0], args[1], args[2]
ff = args[3] if len(args) > 3 else 'ffmpeg'
D = sorted(json.load(open(lst)), key=lambda d: d['at'])

def probe():
    p = subprocess.run([ff, '-hide_banner', '-i', src], capture_output=True, text=True).stderr
    import re
    m = re.search(r'Video:.*?(\d{2,5})x(\d{2,5})', p)
    if not m: sys.exit('dissolve.py: cannot read the video size of ' + src)
    return int(m.group(1)), int(m.group(2))
W, H = probe()

# 1. locate each cut exactly (small grey decode)
sw, sh = 90, 160
p = subprocess.Popen([ff, '-v', 'error', '-i', src, '-vf', f'scale={sw}:{sh}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], stdout=subprocess.PIPE)
small = []
while True:
    b = p.stdout.read(sw * sh)
    if len(b) < sw * sh: break
    small.append(np.frombuffer(b, np.uint8).astype(np.int16))
p.wait()
N = len(small)
diff = [0.0] + [float(np.abs(small[i] - small[i - 1]).mean()) for i in range(1, N)]
win = {}
for d in D:
    a = d['at']
    best = max(range(max(1, a - 2), min(N - 1, a + 2) + 1), key=lambda i: diff[i])
    if best != a: print(f'dissolve at f{a}: the cut is on f{best}, using that')
    med = float(np.median(diff[max(1, best - 6):best - 1] + diff[best + 2:best + 8])) if N > best + 8 else 0
    if diff[best] < max(4.0, 2.5 * med): print(f'warning: no clear cut near f{a} (change {diff[best]:.1f}, around {med:.1f})')
    L = d['len']; h = L // 2
    for i in range(L):
        win[best - h + i] = (best, (i + 1) / (L + 1))

# 2. full-size blend, streaming with a short look-ahead
fs = W * H * 3
dec = subprocess.Popen([ff, '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen([ff, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-',
                        '-i', src, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', str(crf), '-preset', 'medium',
                        '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                        '-c:a', 'copy', '-movflags', '+faststart', dst], stdin=subprocess.PIPE)
LA = 8
buf = collections.OrderedDict()
def get(i): return buf[i]
def emit(j):
    f = buf[j]
    if j in win:
        c, w = win[j]
        A = buf[min(j, c - 1)].astype(np.float32); B = buf[max(j, c)].astype(np.float32)
        f = np.clip((1 - w) * A + w * B + 0.5, 0, 255).astype(np.uint8)
    enc.stdin.write(f.tobytes())
i = 0
while True:
    b = dec.stdout.read(fs)
    if len(b) < fs: break
    buf[i] = np.frombuffer(b, np.uint8).reshape(H, W, 3)
    if i - LA >= 0: emit(i - LA)
    while len(buf) > 2 * LA + 2: buf.popitem(last=False)
    i += 1
for j in range(max(0, i - LA), i): emit(j)
dec.wait(); enc.stdin.close(); enc.wait()
if enc.returncode: sys.exit('dissolve.py: encode failed')
print(f'{len(D)} dissolve(s) blended: {", ".join(str(d["at"]) for d in D)} -> {dst} ({i} frames)')
