"""05_fake_suburb voice: edge-tts per beat (own rate / pitch), trimmed and stitched with FFmpeg, long pauses capped,
loudnorm -14 LUFS. Uses the Windows certificate store (Avast HTTPS scanning); verification stays ON.
usage: python tts.py <path to ffmpeg.exe>"""
import array, asyncio, os, re, ssl, subprocess, sys, wave

_orig = ssl.create_default_context
ssl.create_default_context = lambda *a, **k: _orig()  # drop certifi cafile -> system trust store
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
FF = sys.argv[1]
VOICE = 'en-US-AndrewNeural'
SR = 48000
# (first shot, last shot, rate, pitch, gap after in seconds)
BEATS = [
    (1, 1, '+10%', '+0Hz', 0.22),    # hook: calm tease
    (2, 4, '+11%', '+0Hz', 0.18),    # setup
    (5, 6, '+11%', '+1Hz', 0.16),    # build
    (7, 8, '+12%', '+3Hz', 0.26),    # jokes
    (9, 9, '+10%', '-3Hz', 0.26),    # the turn / reveal
    (10, 12, '+12%', '+1Hz', 0.20),  # analogy
    (13, 13, '+10%', '-2Hz', 0.26),  # takeaway
    (14, 14, '+11%', '-1Hz', 0.26),  # bombers
    (15, 15, '+11%', '+2Hz', 0.0),   # closer
]

parts = re.split(r'\[s(\d+)\]', open(os.path.join(HERE, 'script.txt'), encoding='utf-8').read())
SHOTS = {int(parts[i]): parts[i + 1].strip() for i in range(1, len(parts), 2)}

def ff(*args):
    subprocess.run([FF, '-y', '-v', 'error', *args], check=True)

def samples(path):
    with wave.open(path, 'rb') as w:
        a = array.array('h'); a.frombytes(w.readframes(w.getnframes()))
    return a

def quiet_blocks(a, n, thr):
    return [max(map(abs, a[i:i + n]), default=0) < thr for i in range(0, len(a), n)]

def trim(a, pad=0.03):
    n = SR // 100
    q = quiet_blocks(a, n, 180)
    loud = [i for i, x in enumerate(q) if not x]
    p = int(pad * SR)
    return a[max(0, loud[0] * n - p): min(len(a), (loud[-1] + 1) * n + p)]

def cap_pauses(a, longest=0.30):
    """shorten any internal quiet run longer than `longest` s by removing its middle"""
    n = SR // 100
    q = quiet_blocks(a, n, 180)
    out, i, keep = array.array('h'), 0, int(round(longest * 100))
    while i < len(q):
        j = i
        while j < len(q) and q[j] == q[i]: j += 1
        if q[i] and j - i > keep:
            h = keep // 2
            out += a[i * n:(i + h) * n]; out += a[(j - (keep - h)) * n:j * n]
        else:
            out += a[i * n:j * n]
        i = j
    return out

async def main():
    voice = array.array('h')
    os.makedirs(os.path.join(HERE, 'beats'), exist_ok=True)
    for k, (a, b, rate, pitch, gap) in enumerate(BEATS, 1):
        text = ' '.join(SHOTS[i] for i in range(a, b + 1))
        mp3 = os.path.join(HERE, 'beats', f'b{k:02d}.mp3'); wav = mp3[:-3] + 'wav'
        await edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch).save(mp3)
        ff('-i', mp3, '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', wav)
        s = cap_pauses(trim(samples(wav)))
        print(f'beat {k} s{a:02d}-s{b:02d} {rate} {pitch} start {len(voice) / SR:.2f} len {len(s) / SR:.2f}')
        voice += s; voice.extend([0] * int(gap * SR))
    voice.extend([0] * int(0.25 * SR))
    raw = os.path.join(HERE, 'voice_raw.wav')
    with wave.open(raw, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(voice.tobytes())
    # the Remotion-bundled ffmpeg has no acompressor: the master step uses the system ffmpeg
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', 'acompressor=threshold=-20dB:ratio=2.5:attack=5:release=80,loudnorm=I=-14:TP=-1.0:LRA=11', '-ac', '2', '-ar', str(SR), '-c:a', 'pcm_s16le', os.path.join(HERE, 'voice.wav')], check=True)
    print('words', sum(len(t.split()) for t in SHOTS.values()), 'duration', round(len(voice) / SR, 2))

asyncio.run(main())
