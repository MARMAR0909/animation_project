"""05_fake_suburb audio bed: a quiet synthesized music / ambience bed plus micro-SFX on the visual beats, all generated here
(no downloaded audio). The bed's loudness is set relative to the voice; the effects are placed from words.json / timeline.ts.
usage: python bed.py <code dir>
 -> <code>/public/_sfx/*.wav (each effect, reusable) and <code>/public/05_fake_suburb/bed.wav (bed + effects, full length)"""
import json, os, re, subprocess, sys, wave
import numpy as np

SR = 48000
code = sys.argv[1]
vid = os.path.join(code, 'src', 'videos', '05_fake_suburb')
tl = open(os.path.join(vid, 'timeline.ts'), encoding='utf-8').read()
SHOT = json.loads(re.search(r'SHOT_REAL[^=]*= (\{.*?\});', tl).group(1))
END = float(re.search(r'END_REAL = ([\d.]+)', tl).group(1))
WORDS = json.load(open(os.path.join(vid, 'words.json'), encoding='utf-8'))
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())


def T(shot, word, n=1):
    """start time of the n-th `word` spoken from the start of `shot`"""
    for w in WORDS:
        if w['s'] >= SHOT[shot] - 0.02 and norm(w['w']) == norm(word):
            n -= 1
            if n == 0:
                return w['s']
    raise KeyError((shot, word))


rng = np.random.default_rng(1942)
t_of = lambda d: np.arange(int(d * SR)) / SR


def env(t, attack, decay):
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)


def tone(f, d, attack=0.004, decay=0.1, f1=None):
    t = t_of(d)
    ph = 2 * np.pi * np.cumsum(np.linspace(f, f1 or f, len(t))) / SR
    return np.sin(ph) * env(t, attack, decay)


def noise(d, lo, hi):
    n = int(d * SR)
    spec = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    spec *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    x = np.fft.irfft(spec, n)
    return x / (np.abs(x).max() + 1e-9)


def mix(*parts):
    """parts = (offset seconds, signal)"""
    out = np.zeros(max(int(o * SR) + len(x) for o, x in parts))
    for o, x in parts:
        i = int(o * SR)
        out[i:i + len(x)] += x
    return out


def peak(x, db):
    x = x * 10 ** (db / 20) / (np.abs(x).max() + 1e-9)
    k = min(240, len(x) // 4)
    x[-k:] *= np.linspace(1, 0, k)
    return x


def whoosh(d, lo, hi):
    t = t_of(d)
    return noise(d, lo, hi) * np.sin(np.pi * t / d) ** 2


SFX = {  # name: (signal, peak dBFS)
    'hud_pop': (mix((0, tone(740, 0.09, decay=0.025, f1=1180)), (0, 0.25 * noise(0.012, 1500, 7000))), -19),
    'hud_pass': (mix((0, tone(880, 0.1, decay=0.04)), (0.075, tone(1318, 0.2, decay=0.07))), -19),
    'hud_fail': (mix((0, tone(330, 0.12, decay=0.05)), (0.09, tone(233, 0.22, decay=0.09))), -18),
    'reticle_lock': (mix((0, tone(1560, 0.06, decay=0.03)), (0.09, tone(1560, 0.06, decay=0.03)), (0.18, tone(2090, 0.34, decay=0.14)), (0, 0.5 * tone(180, 0.3, decay=0.1, f1=70))), -14),
    'panic_blip': (mix(*[(i * 0.085, tone(520 + 90 * i, 0.11, decay=0.045, f1=900 + 120 * i)) for i in range(3)]), -22),
    'xray_reveal': (mix((0, whoosh(0.9, 500, 5000)), *[(0.12 + i * 0.07, 0.35 * tone(f, 0.8, attack=0.02, decay=0.28)) for i, f in enumerate((523, 784, 1047, 1568))], (0, 0.8 * tone(55, 0.9, attack=0.1, decay=0.4, f1=90))), -13),
    'flash_whoosh': (whoosh(0.34, 700, 6000), -22),
    'toy_thunk': (mix((0, tone(170, 0.2, decay=0.05, f1=80)), (0, 0.5 * noise(0.03, 300, 2500) * np.exp(-t_of(0.03) / 0.008))), -14),
    'house_pop': (tone(260, 0.14, decay=0.045, f1=520), -22),
    'feather': (mix(*[(i * 0.09, 0.8 ** i * tone(f, 0.3, decay=0.09)) for i, f in enumerate((1760, 1480, 1320, 1109, 988))]), -25),
    'stamp': (mix((0, tone(120, 0.24, decay=0.06, f1=60)), (0, 0.7 * noise(0.06, 200, 1800) * np.exp(-t_of(0.06) / 0.016))), -13),
    'tag_reveal': (mix((0, whoosh(0.16, 900, 5000) * 0.6), (0.12, tone(1245, 0.5, decay=0.16)), (0.12, 0.5 * tone(1865, 0.5, decay=0.1))), -16),
    'tick': (mix((0, tone(2100, 0.02, decay=0.005)), (0, 0.4 * noise(0.01, 2000, 8000))), -25),
}

# ---- the music / ambience bed: slow warm chords, a soft low pulse, roof wind / factory air -----------------------------------
N = int(END * SR)
t = np.arange(N) / SR
note = lambda m: 440 * 2 ** ((m - 69) / 12)
CHORDS = [(0.0, (45, 57, 60, 64)), (7.2, (41, 57, 60, 65)), (11.48, (48, 55, 60, 64)), (17.01, (43, 55, 59, 62)), (24.8, (38, 53, 57, 62)),
          (32.14, (41, 57, 60, 65)), (39.66, (48, 55, 60, 64)), (43.85, (45, 57, 60, 64)), (49.4, (48, 55, 60, 67))]
pad = np.zeros(N)
for i, (s, ch) in enumerate(CHORDS):
    e = CHORDS[i + 1][0] if i + 1 < len(CHORDS) else END
    w = np.clip((t - s + 0.45) / 0.9, 0, 1) * np.clip((e + 0.45 - t) / 0.9, 0, 1)
    for k, m in enumerate(ch):
        f = note(m)
        for det in (-0.35, 0.4):
            ph = 2 * np.pi * (f + det) * t + k
            pad += w * (np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.07 * np.sin(3 * ph)) * (0.5 if k == 0 else 0.3)
pad *= 1 + 0.08 * np.sin(2 * np.pi * 0.21 * t)
pulse = np.zeros(N)
beat, s = 60 / 96, 0.0
step = 0
while s < END - 0.4:
    ch = [c for c in CHORDS if c[0] <= s + 0.01][-1][1]
    m = ch[0] if step % 2 == 0 else ch[1 + (step // 2) % 3] + 12
    x = tone(note(m), 0.38, attack=0.008, decay=0.11) * (1.0 if step % 2 == 0 else 0.42)
    i = int(s * SR)
    pulse[i:i + len(x)] += x[:N - i]
    s += beat
    step += 1
air = noise(END, 120, 900)[:N] * (0.8 + 0.2 * np.sin(2 * np.pi * 0.13 * t + 1))
hum = (np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t)) * np.clip((t - SHOT['s09']) / 0.6, 0, 1) * np.clip((SHOT['s10'] - t) / 0.6, 0, 1)
bed = 0.30 * pad / np.abs(pad).max() + 0.20 * pulse / np.abs(pulse).max() + 0.085 * air + 0.07 * hum
bed *= np.clip(t / 0.06, 0, 1) * np.clip((END - t) / 0.7, 0, 1)
bed *= 1 + 0.22 * np.clip((t - T('s09', 'underneath')) / 0.5, 0, 1) * np.clip((SHOT['s10'] - t) / 0.8, 0, 1)      # lift on the turn


def save(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr)[-1])


pub = os.path.join(code, 'public')
voice = lufs(os.path.join(pub, '05_fake_suburb', 'voice.wav'))
UNDER = 13.5                                      # LU below the voice
out = os.path.join(pub, '05_fake_suburb', 'bed.wav')
bed *= 0.1
save(out, bed)
bed *= 10 ** ((voice - UNDER - lufs(out)) / 20)
save(out, bed)
bed_lufs = lufs(out)

SFX = {k: peak(x, db) for k, (x, db) in SFX.items()}
for k, x in SFX.items():
    save(os.path.join(pub, '_sfx', k + '.wav'), x)

# ---- cue sheet (seconds): the same words the picture cues on (set.tsx pillAt, stage.ts, takes.ts) -----------------------------
S = SHOT
CUES = [('hud_pop', T('s01', 'sitting')), ('hud_pop', T('s02', '1942')),
        ('reticle_lock', S['s03'] + 13 / 30), ('panic_blip', S['s03'] + 16 / 30), ('hud_fail', T('s03', 'see')),
        ('flash_whoosh', S['s04'] - 0.15), ('hud_pop', T('s04', 'plan')), ('hud_fail', T('s04', 'erase')), ('toy_thunk', T('s04', 'Recast') + 11 / 30), ('hud_pass', T('s04', 'Recast')),
        ('hud_pop', S['s05'] + 0.2), ('house_pop', S['s05'] + 0.35), ('house_pop', S['s05'] + 0.72), ('house_pop', S['s05'] + 1.1),
        ('hud_pop', S['s06']), ('hud_pop', S['s07']), ('hud_pass', T('s07', 'feathers')), ('feather', T('s07', 'molt') - 0.2),
        ('hud_pop', T('s08', 'laundry')), ('hud_pass', T('s08', 'fake')),
        ('xray_reveal', T('s09', 'underneath') - 0.1), ('hud_pop', T('s09', '30,000')),
        *[('tick', T('s09', '6,981') + i * 0.11) for i in range(12)], ('hud_pass', T('s09', '6,981') + 40 / 30),
        ('hud_pop', T('s10', 'burlap')), ('flash_whoosh', S['s11'] - 0.15), ('hud_pop', T('s11', 'brain')), ('stamp', T('s11', 'plant', 2)),
        ('hud_fail', T('s11', 'quits')), ('tag_reveal', T('s11', 'quits')),
        ('flash_whoosh', S['s12'] - 0.15), ('hud_pop', T('s12', 'roofs')), ('hud_pop', T('s12', 'lawns')), ('hud_pop', T('s12', 'streets')),
        ('reticle_lock', T('s12', 'Neighborhood')), ('hud_pass', T('s12', 'Neighborhood') + 0.4),
        ('xray_reveal', S['s13']), ('hud_pass', T('s13', 'boring')),
        ('hud_pop', T('s14', 'enemy')), ('hud_pass', T('s14', 'Never')), ('hud_fail', T('s15', 'Zero'))]
full = bed.copy()
for name, at in CUES:
    i, x = int(at * SR), SFX[name]
    full[i:i + len(x)] += x[:max(0, N - i)]
save(out, full)
print(f'voice {voice:.1f} LUFS, bed {bed_lufs:.1f} LUFS ({voice - bed_lufs:.1f} LU under), {len(CUES)} cues, bed+sfx peak {20 * np.log10(np.abs(full).max()):.1f} dBFS')
