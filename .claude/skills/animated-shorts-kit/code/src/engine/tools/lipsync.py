"""STUDIO V5 lip sync:  audio.cmd <video_id> --from lipsync      (also runs automatically after 'timeline' in a full audio.cmd run)
Reads the finished voice (public/<id>/voice.wav) + its words (src/videos/<id>/words.json), runs Rhubarb Lip Sync (offline, MIT licence,
github.com/DanielSWolf/rhubarb-lip-sync) and writes src/videos/<id>/mouth.ts = the mouth shape for every moment of the voice.
Characters with `talk: true` then move their mouths to the real words (closed on M/B/P, round on O/W, shut in every pause)
instead of the old random flapping. No Rhubarb installed -> prints how to get it and leaves mouth.ts as it is (old behaviour).

Rhubarb is looked up in: $RHUBARB, code/tools/rhubarb/rhubarb(.exe), then PATH.
One-time install (Windows):  python src/engine/tools/lipsync.py --install     (downloads the official v1.14.0 release zip from GitHub
into code/tools/rhubarb/ after you confirm; nothing else is downloaded)."""
import json, os, shutil, subprocess, sys, tempfile, zipfile, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _audio_common import CODE, paths

VER = '1.14.0'
URL = {'win32': f'https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v{VER}/Rhubarb-Lip-Sync-{VER}-Windows.zip',
       'darwin': f'https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v{VER}/Rhubarb-Lip-Sync-{VER}-macOS.zip',
       'linux': f'https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v{VER}/Rhubarb-Lip-Sync-{VER}-Linux.zip'}
HOME = os.path.join(CODE, 'tools', 'rhubarb')
EXE = 'rhubarb.exe' if sys.platform == 'win32' else 'rhubarb'


def find():
    if os.environ.get('RHUBARB') and os.path.exists(os.environ['RHUBARB']): return os.environ['RHUBARB']
    for r, _, fs in os.walk(HOME):
        if EXE in fs: return os.path.join(r, EXE)
    return shutil.which('rhubarb')


def install():
    url = URL['win32' if sys.platform == 'win32' else 'darwin' if sys.platform == 'darwin' else 'linux']
    print(f'This downloads Rhubarb Lip Sync v{VER} (~85 MB, MIT licence) from\n  {url}\ninto {HOME}')
    if input('Continue? [y/N] ').strip().lower() != 'y': raise SystemExit('cancelled')
    os.makedirs(HOME, exist_ok=True); z = os.path.join(HOME, 'rhubarb.zip')
    urllib.request.urlretrieve(url, z)
    with zipfile.ZipFile(z) as f: f.extractall(HOME)
    os.remove(z); exe = find()
    if exe and sys.platform != 'win32': os.chmod(exe, 0o755)
    print('installed:', exe)


# Rhubarb shapes -> the kit's mouth visemes (M closed, E slightly open, A open, O round). X = rest (closed).
MAP = {'A': 'M', 'B': 'E', 'C': 'A', 'D': 'A', 'E': 'O', 'F': 'O', 'G': 'E', 'H': 'E', 'X': 'M'}


def close_pauses(cues, wav, min_s=0.10, thr=330):
    """Rhubarb often keeps a half-open B through a short pause: every truly quiet run >= min_s of the voice becomes X (rest, closed)"""
    from _audio_common import read_wav, SR
    a, ch = read_wav(wav); a = a[::ch]; n = SR // 100
    q = [max(map(abs, a[i:i + n]), default=0) < thr for i in range(0, len(a), n)]
    runs, i = [], 0
    while i < len(q):
        j = i
        while j < len(q) and q[j] == q[i]: j += 1
        if q[i] and (j - i) / 100 >= min_s: runs.append((i / 100, j / 100))
        i = j
    out = []
    for s, e, v, sh in cues:
        for x, y in runs:
            if y <= s or x >= e: continue
            if x > s: out.append([s, x, v, sh])
            s = min(e, y)
        if e - s > 0.011: out.append([round(s, 3), e, v, sh])
    out += [[x, y, 'M', 'X'] for x, y in runs]
    out.sort(); m = []
    for c in out:
        if m and m[-1][3] == 'X' == c[3] and c[0] - m[-1][1] < 0.02: m[-1][1] = max(m[-1][1], c[1])
        else: m.append(c)
    return m


def loudness(wav):
    from _audio_common import read_wav, SR
    import math
    a, ch = read_wav(wav); a = a[::ch]; n = SR // 30
    r = [math.sqrt(sum(x * x for x in a[i:i + n:4]) / max(1, len(a[i:i + n:4]))) for i in range(0, len(a), n)]
    top = sorted(r)[int(0.97 * len(r))] or 1
    return [round(min(1.0, x / top) ** 0.7, 2) for x in r]


def run(vid, quiet=False):
    P = paths(vid); exe = find(); out = os.path.join(P['vdir'], 'mouth.ts')
    if not exe:
        print('lipsync: Rhubarb not found -> skipped (mouths keep the old random shapes). Install once with:\n'
              '  python src/engine/tools/lipsync.py --install'); return False
    if not os.path.exists(P['voice']): print(f'lipsync: {P["voice"]} missing -> skipped'); return False
    W = json.load(open(P['words'], encoding='utf-8')) if os.path.exists(P['words']) else []
    text = ' '.join((w.get('w') or w.get('word') or '').strip() for w in W).strip()
    with tempfile.TemporaryDirectory() as td:
        dlg, js = os.path.join(td, 'dialog.txt'), os.path.join(td, 'mouth.json')
        open(dlg, 'w', encoding='utf-8').write(text)
        cmd = [exe, '-f', 'json', '-o', js, '--extendedShapes', 'GHX', '-q'] + (['--dialogFile', dlg] if text else []) + [P['voice']]
        print('lipsync:', os.path.basename(exe), f'on {P["voice"]} ({len(W)} words of dialog)')
        r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if r.returncode: raise RuntimeError('rhubarb failed:\n' + r.stderr[-1500:])
        C = json.load(open(js, encoding='utf-8'))['mouthCues']
    cues = [[round(c['start'], 3), round(c['end'], 3), MAP.get(c.get('value', c.get('shape')), 'M'), c.get('value', c.get('shape'))] for c in C]   # Rhubarb JSON: 'value'
    cues = close_pauses(cues, P['voice'])
    talk = sum(c[1] - c[0] for c in cues if c[3] != 'X')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// GENERATED by engine/tools/lipsync.py from public/%s/voice.wav (Rhubarb Lip Sync %s). Do not hand-edit: re-run audio.cmd %s --from lipsync.\n' % (vid, VER, vid))
        f.write('// [start s, end s, kit viseme M|E|A|O, Rhubarb shape A-H|X] on the REAL voice clock.\n')
        f.write('export const MOUTH: [number, number, string, string][] = [\n')
        for c in cues: f.write('  [%.3f, %.3f, %s, %s],\n' % (c[0], c[1], json.dumps(c[2]), json.dumps(c[3])))
        f.write('];\n')
        f.write('/** voice loudness 0..1 per frame (30 fps): opens the mouth with the syllables (setMouthCues 4th argument; optional) */\nexport const JAW: number[] = %s;\n' % json.dumps(loudness(P['voice'])))
    print(f'lipsync: {len(cues)} mouth cues, {talk:.1f} s of speech -> {out}')
    return True


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--install' in a: install()
    elif a: run(a[0])
    else: print(__doc__)
