"""Shared helpers for the audio pipeline (audio.py, tts.py, words.py, build_timeline.py, mix.py, sfxlib.py).

script.txt syntax (everything the old timeline.py understood still works):
  [s01]                      shot marker before the first word of a shot (timeline.py reads these)
  {rate=+14% pitch=+2Hz}     per-beat voice marker: applies from the next word until the next voice marker
  {voice=en-US-AndrewNeural} another speaker from the next word on (full edge-tts name, or andrew / ryan / christopher); {reset} = run voice
  {gap=0.2}                  silence before this take (s, default 0.08, max 0.2: a speaker change stays under the 0.35 s pause limit)
  {reset}                    back to the run default (--rate, default +11%, pitch +0Hz)
  {sfx=stamp}                SFX cue on the next word.  Options: at=-0.10 (seconds), gain=-3 (dB). Several: sfx=whoosh,thud
Voice markers split the narration into takes that are synthesised separately and stitched with ffmpeg; shot markers do not.
Spell numbers out ("two hundred fifty thousand"): edge-tts word boundaries must match the script words."""
import json, os, re, subprocess, sys, wave

HERE = os.path.dirname(os.path.abspath(__file__))
CODE = os.path.abspath(os.path.join(HERE, '..', '..', '..'))               # .../animated-shorts-kit/code
YT = os.path.abspath(os.path.join(CODE, '..', '..', '..', '..'))           # youtube-shorts root
FF = os.path.join(CODE, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe')
SR, FPS = 48000, 30
DEFAULT_RATE, DEFAULT_PITCH = '+11%', '+0Hz'
VOICES = {'ryan': 'en-GB-RyanNeural', 'christopher': 'en-US-ChristopherNeural', 'andrew': 'en-US-AndrewNeural'}   # short names for --voice
GAP_MAX = 0.2                      # + the quiet take edges (0.02 + 0.10 s) = 0.32 s
RATE_WARN, RATE_MAX = 12, 15       # percent: above RATE_WARN prints a warning, above RATE_MAX is refused (never +20%)


def paths(vid):
    v = os.path.join(CODE, 'src', 'videos', vid)
    pub = os.path.join(CODE, 'public', vid)
    vo = os.path.join(YT, 'voiceover', vid)
    return dict(id=vid, vdir=v, script=os.path.join(v, 'script.txt'), words=os.path.join(v, 'words.json'),
                timeline=os.path.join(v, 'timeline.ts'), set=os.path.join(v, 'set.tsx'), pub=pub,
                voice=os.path.join(pub, 'voice.wav'), bed=os.path.join(pub, 'bed.wav'), sfx=os.path.join(CODE, 'public', '_sfx'),
                vo=vo, work=os.path.join(vo, 'work'), raw=os.path.join(vo, 'words_raw.json'),
                report=os.path.join(vo, 'loudness.json'), report_md=os.path.join(vo, 'loudness.md'))


def ff(*args, check=True):
    """Remotion's bundled ffmpeg; returns stderr (loudnorm JSON etc.)."""
    r = subprocess.run([FF, '-y', '-hide_banner', '-nostats', *map(str, args)], capture_output=True, text=True, encoding='utf-8', errors='replace')
    if check and r.returncode:
        raise RuntimeError('ffmpeg failed: ' + ' '.join(map(str, args)) + '\n' + r.stderr[-1500:])
    return r.stderr


def probe_duration(path):
    t = ff('-i', path, '-f', 'null', '-', check=False)
    m = re.findall(r'time=(\d+):(\d+):([\d.]+)', t)[-1]
    return int(m[0]) * 3600 + int(m[1]) * 60 + float(m[2])


def read_wav(path):
    """-> (int16 interleaved array.array, channels)"""
    import array
    with wave.open(path, 'rb') as w:
        a = array.array('h'); a.frombytes(w.readframes(w.getnframes()))
        assert w.getframerate() == SR, f'{path}: expected {SR} Hz'
        return a, w.getnchannels()


def write_wav(path, samples_bytes, channels):
    with wave.open(path, 'wb') as w:
        w.setnchannels(channels); w.setsampwidth(2); w.setframerate(SR); w.writeframes(samples_bytes)


LN = 'loudnorm=I=-14:TP=-1:print_format=json'


def measure(args, af=LN):
    """loudnorm measurement pass (Remotion's ffmpeg has no ebur128): {'i': LUFS, 'tp': dBTP, 'lra': LU}"""
    t = ff(*args, '-af', af, '-f', 'null', '-', check=False) if '-filter_complex' not in args else ff(*args, '-f', 'null', '-', check=False)
    g = lambda k: float(re.search(r'"%s"\s*:\s*"(-?[\d.]+)"' % k, t).group(1))
    return {'i': g('input_i'), 'tp': g('input_tp'), 'lra': g('input_lra')}


# ------------------------------------------------------------------ script parsing
TOKEN = re.compile(r'\{[^}]*\}|\[\w+\]|\S+')


def parse_rate(r):
    m = re.fullmatch(r'([+-])(\d{1,2})%', r.strip())
    if not m:
        raise SystemExit(f'bad rate "{r}" (use +11% style)')
    v = int(m.group(2)) * (1 if m.group(1) == '+' else -1)
    if v > RATE_MAX:
        raise SystemExit(f'rate {r} refused: more than +{RATE_MAX}% (never +20%; default {DEFAULT_RATE}, hooks/jokes up to +{RATE_WARN}%)')
    if v > RATE_WARN:
        print(f'  warning: rate {r} is above +{RATE_WARN}%')
    return f'{v:+d}%'


def parse_pitch(p):
    m = re.fullmatch(r'([+-]\d{1,2})Hz', p.strip())
    if not m:
        raise SystemExit(f'bad pitch "{p}" (use +2Hz style)')
    return f'{int(m.group(1)):+d}Hz'


def parse_script(path, rate=DEFAULT_RATE, pitch=DEFAULT_PITCH):
    """-> dict(toks, shots {tok_idx: name}, segs [{a, b, rate, pitch, voice (None = run voice), gap (None = default join)}], cues [{tok, sfx, at, gain}], clean (shot markers only))"""
    rate, pitch = parse_rate(rate), parse_pitch(pitch)
    toks, shots, cues, segs = [], {}, [], [{'a': 0, 'rate': rate, 'pitch': pitch, 'voice': None, 'gap': None}]
    for t in TOKEN.findall(open(path, encoding='utf-8-sig').read().replace('\ufeff', '')):   # BOM (PowerShell writes) would be spoken as a ghost word
        if t.startswith('{'):
            kv = dict(re.findall(r'(\w+)=(\S+)', t[1:-1]))
            bare = set(re.sub(r'\w+=\S+', '', t[1:-1]).split())
            if 'reset' in bare or 'rate' in kv or 'pitch' in kv or 'voice' in kv or 'gap' in kv:
                cur = segs[-1]
                if cur['a'] != len(toks):
                    cur = {'a': len(toks), 'rate': segs[-1]['rate'], 'pitch': segs[-1]['pitch'], 'voice': segs[-1]['voice'], 'gap': None}; segs.append(cur)
                if 'reset' in bare: cur['rate'], cur['pitch'], cur['voice'] = rate, pitch, None
                if 'rate' in kv: cur['rate'] = parse_rate(kv['rate'])
                if 'pitch' in kv: cur['pitch'] = parse_pitch(kv['pitch'])
                if 'voice' in kv: cur['voice'] = VOICES.get(kv['voice'].lower(), kv['voice'])
                if 'gap' in kv:
                    cur['gap'] = float(kv['gap'])
                    if not 0 <= cur['gap'] <= GAP_MAX: raise SystemExit(f'gap {cur["gap"]} refused: 0 .. {GAP_MAX} s (no pause over 0.35 s)')
            if 'sfx' in kv:
                for name in kv['sfx'].split(','):
                    cues.append({'tok': len(toks), 'sfx': name, 'at': float(kv.get('at', 0)), 'gain': float(kv.get('gain', 0))})
        elif re.fullmatch(r'\[\w+\]', t):
            shots[len(toks)] = t[1:-1]
        else:
            toks.append(t)
    for i, s in enumerate(segs):
        s['b'] = segs[i + 1]['a'] if i + 1 < len(segs) else len(toks)
    segs = [s for s in segs if s['b'] > s['a']]
    bad = [c for c in cues if c['tok'] >= len(toks)]
    if bad: raise SystemExit(f'sfx cue after the last word: {bad}')
    out = []
    for i, t in enumerate(toks):
        if i in shots: out.append(f'[{shots[i]}]')
        out.append(t)
    return dict(toks=toks, shots=shots, segs=segs, cues=cues, clean=' '.join(out), narration=' '.join(toks))
