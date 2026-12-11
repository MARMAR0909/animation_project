"""06_infinite_ticket voice: edge-tts (one take, fixed rate), edges trimmed, pauses >= 0.35 s shortened,
two-pass loudnorm to -14 LUFS, MP3. Uses the Windows certificate store (Avast HTTPS scanning); verification stays ON.
usage: python tools/tts.py"""
import array, asyncio, json, os, re, ssl, subprocess, wave

_orig = ssl.create_default_context
ssl.create_default_context = lambda *a, **k: _orig()  # drop certifi cafile -> system trust store
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, 'work'); AUDIO = os.path.join(ROOT, 'public', 'audio')
VOICE, RATE, SR = 'en-US-ChristopherNeural', '+11%', 48000
THR = 180          # peak below this (about -45 dBFS, before loudnorm) counts as quiet
LIMIT, KEEP = 0.28, 0.24   # quiet runs longer than LIMIT are cut to KEEP (final result must stay < 0.35 s)

def ff(*args):
    return subprocess.run(['ffmpeg', '-y', '-hide_banner', *args], check=True, capture_output=True, text=True).stderr

def trim_and_cap(a):
    n = SR // 100
    q = [max(map(abs, a[i:i + n]), default=0) < THR for i in range(0, len(a), n)]
    loud = [i for i, x in enumerate(q) if not x]
    first, last = max(0, loud[0] - 5), min(len(q), loud[-1] + 20)
    out, i, cuts, seg = array.array('h'), first, [], []
    def take(x, y):
        seg.append((x / 100, y / 100, len(out) / SR)); out.extend(a[x * n:y * n])
    keep = round(KEEP * 100)
    while i < last:
        j = i
        while j < last and q[j] == q[i]: j += 1
        if q[i] and j - i > round(LIMIT * 100):
            h = keep // 2
            take(i, i + h); take(j - (keep - h), j)
            cuts.append((j - i) / 100)
        else:
            take(i, j)
        i = j
    return out, cuts, seg

async def main():
    os.makedirs(WORK, exist_ok=True); os.makedirs(AUDIO, exist_ok=True)
    text = open(os.path.join(ROOT, 'narration.txt'), encoding='utf-8').read().strip()
    mp3 = os.path.join(WORK, 'tts_raw.mp3'); wav = os.path.join(WORK, 'tts_raw.wav')
    bounds = []
    with open(mp3, 'wb') as f:
        async for c in edge_tts.Communicate(text, VOICE, rate=RATE, boundary='WordBoundary').stream():
            if c['type'] == 'audio': f.write(c['data'])
            elif c['type'] == 'WordBoundary': bounds.append((c['text'], c['offset'] / 1e7, (c['offset'] + c['duration']) / 1e7))
    ff('-i', mp3, '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', wav)
    with wave.open(wav, 'rb') as w:
        a = array.array('h'); a.frombytes(w.readframes(w.getnframes()))
    out, cuts, seg = trim_and_cap(a)
    def moved(t):   # raw TTS time -> time in the trimmed voice
        for x, y, d in seg:
            if t < y: return round(d + max(0.0, t - x), 3)
        return round(len(out) / SR, 3)
    json.dump([{'w': w, 's': moved(s), 'e': moved(e)} for w, s, e in bounds], open(os.path.join(WORK, 'tts_bounds.json'), 'w', encoding='utf-8'), indent=0)
    trimmed = os.path.join(WORK, 'voice_trimmed.wav')
    with wave.open(trimmed, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
    print('words', len(text.split()), 'boundaries', len(bounds), 'raw', round(len(a) / SR, 2), 'trimmed', round(len(out) / SR, 2), 'pauses cut', cuts)
    comp = 'acompressor=threshold=-20dB:ratio=2.5:attack=5:release=80'
    target = 'loudnorm=I=-14:TP=-1.5:LRA=11'
    log = ff('-i', trimmed, '-af', f'{comp},{target}:print_format=json', '-f', 'null', '-')
    m = json.loads(log[log.rindex('{'):log.rindex('}') + 1])
    second = (f"{target}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
              f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    final = os.path.join(AUDIO, 'voiceover.mp3')
    gain = 0.0
    for _ in range(3):   # loudnorm can land low on a short mono take: correct with plain gain + limiter
        ff('-i', trimmed, '-af', f'{comp},{second},aformat=channel_layouts=stereo,volume={gain:.2f}dB,alimiter=limit=0.84:level=false',
           '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '192k', final)
        log = ff('-i', final, '-af', 'ebur128=peak=true', '-f', 'null', '-')
        summary = log[log.rindex('Summary:'):]
        got = float(re.search(r'I:\s+(-?[\d.]+) LUFS', summary).group(1))
        if abs(got + 14) <= 0.2: break
        gain += -14 - got
    print('LUFS', got, 'peak', re.search(r'Peak:\s+(-?[\d.]+) dBFS', summary).group(1))
    log = ff('-i', final, '-af', 'silencedetect=noise=-40dB:d=0.35', '-f', 'null', '-')
    print('silences >= 0.35 s at -40 dB:', re.findall(r'silence_duration: ([\d.]+)', log))
    print('duration', subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', final], text=True).strip())

asyncio.run(main())
