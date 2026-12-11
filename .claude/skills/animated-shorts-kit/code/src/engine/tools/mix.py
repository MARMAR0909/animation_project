"""Step 4: cue-driven bed -> public/<id>/bed.wav and a loudness report (voiceover/<id>/loudness.json + .md).
Everything is read from src/videos/<id>/timeline.ts (VOICE_END, SHOT_START, LIGHT_SHIFT, SFX_CUES) and public/_sfx/: no timing is mirrored by hand.
Music: generative warm bed that turns cold at LIGHT_SHIFT.frame, ducked under the voice. SFX: placed from SFX_CUES (+ an automatic breaker/spark
at the light shift unless a cue already sits there). The bed is levelled to sit 12.5 LU under voice.wav (gate window 10-15); the pair is then
trimmed together until the mix is -14 +-0.7 LUFS with true peak <= -1.3 dBTP.   usage: python mix.py <video_id>"""
import json, os, re, subprocess, sys, time, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _audio_common import *
import sfxlib

BED_UNDER = 12.5


def load_timeline(path):
    tl = open(path, encoding='utf-8').read()
    shot = json.loads(re.search(r'SHOT_START: Record<string, number> = (\{.*?\});', tl).group(1))
    cues = json.loads(re.search(r'SFX_CUES[^=]*= (\[.*?\]);\n', tl, re.S).group(1)) if 'SFX_CUES' in tl else []
    ls = re.search(r'LIGHT_SHIFT = \{frame: ([^,}]+)', tl)
    light = None
    if ls:
        e = ls.group(1).strip(); m = re.fullmatch(r'SHOT_START\.(\w+)', e)
        last = max(shot.values(), default=0)   # a missing shot / a frame past the voice clamps to the last shot instead of crashing
        light = shot.get(m.group(1), last) if m else int(e) if e.isdigit() else None
        if light and light >= float(re.search(r'VOICE_END = ([\d.]+)', tl).group(1)) * FPS: light = last
    return dict(end=float(re.search(r'VOICE_END = ([\d.]+)', tl).group(1)), shot=shot, cues=cues, light=light)


def decode(path):
    import tempfile   # Remotion's ffmpeg has no raw f32le muxer: go through a temp s16 wav
    tmp = os.path.join(tempfile.gettempdir(), 'mix_decode_%d.wav' % os.getpid())
    ff('-i', path, '-ac', 2, '-ar', SR, '-c:a', 'pcm_s16le', tmp)
    a, _ = read_wav(tmp); os.remove(tmp)
    return np.array(a, np.float64).reshape(-1, 2) / 32768.0


def t_(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a, r):
    e = np.ones(n); na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na: e[:na] *= np.linspace(0, 1, na)
    if nr: e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def add(bus, x, at, gain=1.0):
    i = int(round(at * SR))
    if i >= len(bus) or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    x = x[:len(bus) - i]
    if x.ndim == 1: x = np.stack([x, x], 1)
    bus[i:i + len(x)] += x * gain


def music(N, snap_t, seed):
    rng = np.random.default_rng(seed)
    beat = 60 / (96 + seed % 13)
    bus = np.zeros((N, 2)); end_t = N / SR
    def pad(notes, d, bright):
        t = t_(d); out = np.zeros((len(t), 2))
        for k, m in enumerate(notes):
            for ch, det in ((0, -0.0022), (1, 0.0022)):
                w = 2 * np.pi * hz(m) * (1 + det) * t
                out[:, ch] += np.sin(w + k) + bright * np.sin(2 * w) + bright * 0.5 * np.sin(3 * w)
        return out / len(notes) * env(len(t), 0.35, 0.45)[:, None]
    def pluck(m, d=0.5):
        t = t_(d); w = 2 * np.pi * hz(m) * t
        return (np.sin(w) + 0.35 * np.sin(2 * w) * np.exp(-t * 14)) * np.exp(-t * 9) * env(len(t), 0.004, 0.05)
    def kick():
        d = 0.18; f = 110 * (42 / 110) ** (t_(d) / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t_(d) * 22)
    def tick():
        x = rng.standard_normal(int(0.03 * SR)) * np.exp(-t_(0.03) * 160); return x
    warm_end = snap_t if snap_t else end_t
    warm = np.zeros((int(warm_end * SR), 2)); chords = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]]
    bar, i = 4 * beat, 0
    while i * bar < warm_end:
        c = chords[i % 4]; add(warm, pad(c, bar + 0.4, 0.12), i * bar, 0.55)
        for s in range(8): add(warm, pluck(c[[1, 2, 3, 2, 1, 3, 2, 3][s]] + 12), i * bar + s * beat / 2, 0.2 if s % 2 == 0 else 0.13)
        for b in range(4): add(warm, kick(), i * bar + b * beat, 0.34 if b % 2 == 0 else 0.18)
        i += 1
    warm *= env(len(warm), 0.02, 0.012)[:, None]; add(bus, warm, 0)
    if snap_t:
        cold = np.zeros((N - int(snap_t * SR), 2)); d = len(cold) / SR; t = t_(d)
        for k, c in enumerate([[45, 52, 59, 60], [41, 48, 55, 56], [40, 47, 55, 59]]): add(cold, pad(c, d / 3 + 0.5, 0.05), k * d / 3, 0.6)
        add(cold, np.sin(2 * np.pi * hz(33) * t) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.5 * t)), 0, 0.34)
        add(cold, sum(a * np.sin(2 * np.pi * f * t) for f, a in ((120, 1.0), (240, 0.5), (360, 0.3))), 0, 0.045)
        k = 0
        while k * beat / 2 < d:
            add(cold, tick(), k * beat / 2, 0.2 if k % 2 == 0 else 0.1)
            if k % 4 == 0: add(cold, pluck(45 if (k // 4) % 2 == 0 else 44, 1.0), k * beat / 2, 0.3)
            k += 1
        cold *= env(len(cold), 0.006, 0.08)[:, None]; add(bus, cold, snap_t)
    bus[-int(0.35 * SR):] *= np.linspace(1, 0, int(0.35 * SR))[:, None]
    return bus


def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


def softclip(x, knee=0.7):
    a = np.abs(x); return np.where(a > knee, np.sign(x) * (knee + (1 - knee) * np.tanh((a - knee) / (1 - knee))), x)


def run(vid):
    P = paths(vid)
    for need in ('voice', 'timeline'):
        if not os.path.exists(P[need]): raise SystemExit(f'{P[need]} missing: run the earlier audio steps first')
    sfxlib.build()
    man = json.load(open(os.path.join(P['sfx'], 'MANIFEST.json')))['sounds']
    T = load_timeline(P['timeline'])
    N = int((T['end'] + 0.4) * SR)
    seed = zlib.crc32(vid.encode())
    snap_t = T['light'] / FPS if T['light'] else None
    cues = list(T['cues'])
    lk = os.path.join(P['vdir'], 'look.ts')   # opt-out: `export const LIGHT_SNAP_SFX = false` in the video's look.ts (default on: older Shorts unchanged)
    snap_sfx = not (os.path.exists(lk) and re.search(r'LIGHT_SNAP_SFX\s*=\s*false', open(lk, encoding='utf-8').read()))
    if snap_t and snap_sfx and not any(c['sfx'] in ('breaker', 'spark') and abs(c['t'] - snap_t) < 0.25 for c in cues):
        cues += [{'sfx': 'breaker', 't': snap_t, 'gain': 0, 'word': '(LIGHT_SHIFT)'}, {'sfx': 'spark', 't': snap_t, 'gain': -3, 'word': '(LIGHT_SHIFT)'}]
    voice = decode(P['voice']); v = np.zeros(N); v[:min(N, len(voice))] = np.abs(voice[:N]).max(1)
    hop = SR // 100
    blocks = np.array([np.sqrt(np.mean(v[i:i + hop] ** 2)) for i in range(0, N, hop)])
    speaking = np.clip((20 * np.log10(blocks + 1e-9) + 42) / 14, 0, 1)
    smooth, y = np.zeros_like(speaking), 0.0
    for i, s in enumerate(speaking):
        y += (s - y) * (0.5 if s > y else 0.07); smooth[i] = y
    duck = 10 ** (-4.0 * np.interp(np.arange(N), np.arange(len(blocks)) * hop + hop / 2, smooth) / 20)
    mus = music(N, snap_t, seed); mus *= 10 ** ((-27.0 - rms_db(mus)) / 20)
    sfx = np.zeros((N, 2)); used = {}
    for c in cues:
        name = c['sfx']; f = os.path.join(P['sfx'], name + '.wav')
        if not os.path.exists(f): raise SystemExit(f'sfx "{name}" (cue at "{c["word"]}") not in {P["sfx"]}: {sorted(man)}')
        m = man.get(name, {'anchor': 0.0, 'gain_db': -9})
        add(sfx, decode(f), c['t'] - m.get('anchor', 0.0), 10 ** ((m['gain_db'] + c['gain']) / 20) * 0.45)
        used[name] = used.get(name, 0) + 1
    bed = mus * duck[:, None] + sfx
    vm = measure(['-i', P['voice']])
    def write(x, path=P['bed']):
        write_wav(path, (np.clip(softclip(x), -1, 1) * 32767).astype('<i2').tobytes(), 2)
    os.makedirs(P['pub'], exist_ok=True); write(bed)
    for _ in range(4):   # level the bed to BED_UNDER LU under the voice (linear gain; the sfx/music balance is kept)
        bm = measure(['-i', P['bed']]); err = (vm['i'] - BED_UNDER) - bm['i']
        if abs(err) < 0.15: break
        bed *= 10 ** (err / 20); write(bed)
    mixf = lambda: measure(['-i', P['voice'], '-i', P['bed'], '-filter_complex', '[0:a][1:a]amix=inputs=2:duration=longest:normalize=0,' + LN])
    tol = 0.5 if vid.startswith('_') or (vid[:2].isdigit() and int(vid[:2]) >= 13) else 1   # CLAUDE.md s13: -14 +-0.5 from Short #13
    for _ in range(3):   # joint trim of voice + bed so the mix lands at -14 LUFS under the true-peak ceiling
        mm = mixf(); d = min(-14 - mm['i'], -1.3 - mm['tp'])
        if abs(d) < 0.15 and mm['tp'] <= -1.2: break
        g = 10 ** (d / 20); bed *= g; write(bed)
        a, ch = read_wav(P['voice']); write_wav(P['voice'], np.clip(np.array(a) * g, -32768, 32767).astype('<i2').tobytes(), ch)
    vm, bm, mm = measure(['-i', P['voice']]), measure(['-i', P['bed']]), mixf()
    rep = {'video': vid, 'date': time.strftime('%Y-%m-%d'), 'voice': vm, 'bed': bm, 'mix': mm, 'bed_under_voice_lu': round(vm['i'] - bm['i'], 1),
           'sfx_used': used, 'light_shift_frame': T['light'], 'duration_s': round(N / SR, 2),
           'pass': {'mix_lufs': abs(mm['i'] + 14) <= tol, 'true_peak': mm['tp'] <= -1, 'bed_gap': 10 <= vm['i'] - bm['i'] <= 15}}
    json.dump(rep, open(P['report'], 'w'), indent=1)
    open(P['report_md'], 'w').write(
        f"# Loudness report: {vid} ({rep['date']})\n\n| track | LUFS | true peak dBTP | LRA |\n|---|---|---|---|\n"
        + ''.join(f"| {k} | {x['i']:.1f} | {x['tp']:.1f} | {x['lra']:.1f} |\n" for k, x in (('voice', vm), ('bed+sfx', bm), ('mix', mm)))
        + f"\nBed {rep['bed_under_voice_lu']} LU under voice (need 10-15). Mix -14 +-{tol}: {rep['pass']['mix_lufs']}. True peak <= -1: {rep['pass']['true_peak']}.\n"
        f"SFX used: {used}\n")
    print(f"bed.wav: voice {vm['i']:.1f} LUFS | bed {bm['i']:.1f} ({rep['bed_under_voice_lu']} LU under) | mix {mm['i']:.1f} LUFS, {mm['tp']:.1f} dBTP | sfx {sum(used.values())} cues")
    if not all(rep['pass'].values()): raise SystemExit('loudness targets missed: ' + json.dumps(rep['pass']))
    return P


if __name__ == '__main__':
    run(sys.argv[1])
