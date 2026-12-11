"""Step 1: script.txt -> public/<id>/voice.wav.
One edge-tts take per voice-marker segment ({rate=..} / {pitch=..}), each decoded and trimmed with silence caps, stitched with the
Remotion ffmpeg (concat) and loudnormed to -14 LUFS. No quiet run >= 0.35 s survives (inner pauses capped, joins fixed at JOIN s).
usage: python tts.py <video_id> [--rate +11%] [--pitch +0Hz] [--voice en-US-ChristopherNeural]"""
import argparse, array, asyncio, json, os, re, ssl, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _audio_common import *

THR = 180                  # 10 ms peak below this (about -45 dBFS) is quiet
LIMIT, KEEP = 0.28, 0.24   # quiet runs longer than LIMIT are cut to KEEP
JOIN = 0.08                # silence between stitched takes
LEAD, TAIL = 0.02, 0.10    # kept quiet at a take's edges


def trim_and_cap(a, lead=LEAD, tail=TAIL):
    n = SR // 100
    q = [max(map(abs, a[i:i + n]), default=0) < THR for i in range(0, len(a), n)]
    loud = [i for i, x in enumerate(q) if not x]
    first, last = max(0, loud[0] - round(lead * 100)), min(len(q), loud[-1] + 1 + round(tail * 100))
    out, i, seg = array.array('h'), first, []
    keep = round(KEEP * 100)
    def take(x, y):
        seg.append((x / 100, y / 100, len(out) / SR)); out.extend(a[x * n:y * n])
    while i < last:
        j = i
        while j < last and q[j] == q[i]: j += 1
        if q[i] and j - i > round(LIMIT * 100):
            h = keep // 2
            take(i, i + h); take(j - (keep - h), j)
        else:
            take(i, j)
        i = j
    f = SR // 200   # 5 ms fades so the stitched joins never click
    for k in range(min(f, len(out))):
        out[k] = int(out[k] * k / f); out[-1 - k] = int(out[-1 - k] * k / f)
    return out, seg


def limit(a, ch, gain_db=3.5, ceil=0.5):
    """look-ahead peak limiter (Remotion's ffmpeg has no compressor): +gain_db, peaks held under ceil with 5 ms attack / 60 ms release"""
    import numpy as np
    x = np.array(a, np.float64).reshape(-1, ch) / 32768 * 10 ** (gain_db / 20); h = SR // 1000
    n = -(-len(x) // h); env = np.array([np.abs(x[k * h:(k + 1) * h]).max() for k in range(n)])
    g = np.minimum(1, ceil / np.maximum(env, 1e-9)); g = np.array([g[max(0, k - 2):k + 6].min() for k in range(n)])
    out, y = np.empty(n), 1.0
    for k in range(n): y = g[k] if g[k] < y else y + (g[k] - y) / 60; out[k] = y
    out = np.array([out[k:k + 5].mean() for k in range(n)])
    x *= np.interp(np.arange(len(x)), np.arange(n) * h + h / 2, out)[:, None]
    return array.array('h', (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


async def synth(text, voice, rate, pitch, mp3):
    _orig = ssl.create_default_context
    ssl.create_default_context = lambda *a, **k: _orig()   # system trust store (HTTPS scanning AVs); verification stays ON
    import edge_tts
    bounds = []
    with open(mp3, 'wb') as f:
        async for c in edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary='WordBoundary').stream():
            if c['type'] == 'audio': f.write(c['data'])
            elif c['type'] == 'WordBoundary': bounds.append((c['text'], c['offset'] / 1e7, (c['offset'] + c['duration']) / 1e7))
    return bounds


def run(vid, rate=DEFAULT_RATE, pitch=DEFAULT_PITCH, voice='en-US-ChristopherNeural', lead=0.0, length=0.0):
    """lead / length (s): one-shot lab clips only (default 0 = off): silence before the first word / pad the finished voice to this length"""
    P = paths(vid); os.makedirs(P['work'], exist_ok=True); os.makedirs(P['pub'], exist_ok=True)
    S = parse_script(P['script'], rate, pitch)
    open(os.path.join(P['work'], 'narration.txt'), 'w', encoding='utf-8').write(S['narration'])
    open(os.path.join(P['work'], 'script_clean.txt'), 'w', encoding='utf-8').write(S['clean'])
    def join(d):
        p = os.path.join(P['work'], 'join.wav' if d == JOIN else f'join_{round(d * 1000)}.wav')
        ff('-f', 'lavfi', '-i', f'anullsrc=r={SR}:cl=mono', '-t', d, '-c:a', 'pcm_s16le', p); return p
    listing, bounds_all, offset, cuts = [], [], float(lead), []
    for k, s in enumerate(S['segs']):
        text = ' '.join(S['toks'][s['a']:s['b']])
        mp3, wav, tw = (os.path.join(P['work'], f'seg{k:02d}.{e}') for e in ('mp3', 'wav', 'trim.wav'))
        who = s['voice'] or voice; gap = JOIN if s['gap'] is None else s['gap']
        if listing and gap > 0: offset += gap
        bounds = asyncio.run(synth(text, who, s['rate'], s['pitch'], mp3))
        ff('-i', mp3, '-ac', '1', '-ar', SR, '-c:a', 'pcm_s16le', wav)
        a, _ = read_wav(wav)
        out, seg = trim_and_cap(a)
        def moved(t):
            for x, y, d in seg:
                if t < y: return d + max(0.0, t - x)
            return len(out) / SR
        bounds_all += [{'w': w, 's': round(offset + moved(b0), 3), 'e': round(offset + moved(b1), 3)} for w, b0, b1 in bounds]
        write_wav(tw, out.tobytes(), 1)
        if listing and gap > 0: listing.append(join(gap))
        listing.append(tw)
        offset += len(out) / SR
        print(f'  take {k}: {who} {s["rate"]} {s["pitch"]} words {s["b"] - s["a"]} -> {len(out) / SR:.2f} s (raw {len(a) / SR:.2f} s)')
    lst = os.path.join(P['work'], 'concat.txt')
    open(lst, 'w').write(''.join("file '%s'\n" % p.replace('\\', '/') for p in listing))
    stitched = os.path.join(P['work'], 'voice_stitched.wav')
    ff('-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', stitched)
    json.dump(bounds_all, open(os.path.join(P['work'], 'tts_bounds.json'), 'w', encoding='utf-8'), indent=0)
    # by construction: no quiet run >= 0.35 s in the stitched voice
    a, _ = read_wav(stitched); n = SR // 100
    run_, worst = 0, 0
    for i in range(0, len(a), n):
        run_ = run_ + 1 if max(map(abs, a[i:i + n])) < THR else 0
        worst = max(worst, run_)
    assert worst / 100 < 0.35, f'quiet run {worst / 100:.2f} s survived the trim'
    # two-pass loudnorm to -14 LUFS; plain gain correction if a short mono take lands low
    target = 'loudnorm=I=-14:TP=-1.5:LRA=11'
    m = json.loads((lambda t: t[t.rindex('{'):t.rindex('}') + 1])(ff('-i', stitched, '-af', target + ':print_format=json', '-f', 'null', '-')))
    second = (f"{target}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
              f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    gain = 0.0
    for _ in range(3):
        ff('-i', stitched, '-af', f'{second},volume={gain:.2f}dB', '-ac', 2, '-ar', SR, '-c:a', 'pcm_s16le', P['voice'])
        r = measure(['-i', P['voice']])
        if abs(r['i'] + 14) <= 0.3 or r['tp'] > -1.2: break
        gain += min(-14 - r['i'], -1.2 - r['tp'])
    if lead or length:   # a clip with long speech-free ends measures quieter once the bed is in: tame the voice peaks so the mix can still reach -14 LUFS
        a, ch = read_wav(P['voice']); a = limit(a, ch)
        pad = array.array('h', bytes(2 * ch * round(lead * SR))); pad.extend(a)
        need = round(length * SR) * ch - len(pad)
        if length: assert need >= 0, f'--length {length} is shorter than the voice ({len(pad) / SR / ch:.2f} s)'
        if need > 0: pad.extend(array.array('h', bytes(2 * need)))
        write_wav(P['voice'], pad.tobytes(), ch)
    print(f'voice.wav: {r["i"]:.1f} LUFS, {r["tp"]:.1f} dBTP, longest quiet run {worst / 100:.2f} s, {probe_duration(P["voice"]):.2f} s')
    return P


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('id'); ap.add_argument('--rate', default=DEFAULT_RATE)
    ap.add_argument('--pitch', default=DEFAULT_PITCH); ap.add_argument('--voice', default='en-US-ChristopherNeural')
    x = ap.parse_args(); run(x.id, x.rate, x.pitch, x.voice)
