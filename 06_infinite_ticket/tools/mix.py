"""Music bed + SFX for Short #5, synthesised from scratch (plus the kit's stamp.wav) and levelled under the voice.

Writes bed.wav (48 kHz stereo, full video length) to this project and to the kit's public folder; the engine plays it
at unity gain beside voiceover.mp3. Cue frames are read from src/timeline.ts. Deterministic (seeded noise).
Run: python tools/mix.py        (needs numpy and ffmpeg on PATH)
"""
import os, re, shutil, subprocess, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIT = os.path.join(ROOT, '..', '.claude', 'skills', 'animated-shorts-kit', 'code', 'public')
VOICE = os.path.join(ROOT, 'public', 'audio', 'voiceover.mp3')
OUT = os.path.join(ROOT, 'public', 'audio', 'bed.wav')
KIT_OUT = os.path.join(KIT, '06_infinite_ticket', 'bed.wav')
SR, FPS = 48000, 30

tl = open(os.path.join(ROOT, 'src', 'timeline.ts'), encoding='utf-8').read()
N_FRAMES = int(re.search(r'DURATION_FRAMES = (\d+)', tl).group(1))
CUES = {k: int(v) for k, v in re.findall(r'^\s+(\w+): (\d+), //', tl, re.M)}
SHOT = {m: int(v) for m, v in re.findall(r'"(s\d\d)": (\d+)[,}]', re.search(r'SHOT_START[^=]*= (\{.*?\});', tl).group(1))}
# mirrors src/videos/06_infinite_ticket/timing4.ts
SNAP = CUES['lightSnapBlue'] + 4
MILES = (SNAP + 6, CUES['tenMillionMiles'] + 12)
COST = (CUES['costCounter'], SHOT['s10'] - 12)
TOTAL_HIT = CUES['bill21M'] + 17

N = int(round(N_FRAMES / FPS * SR))
rng = np.random.default_rng(6)


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def t_(d):
    return np.arange(int(d * SR)) / SR


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def env(n, a, r):
    e = np.ones(n)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na:
        e[:na] *= np.linspace(0, 1, na)
    if nr:
        e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def band(x, lo, hi):
    """zero-phase brick band-pass with soft edges"""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 6) / (1 + (f / hi) ** 6)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))


def noise(d, lo, hi):
    x = band(rng.standard_normal(int(d * SR)), lo, hi)
    return x / (np.max(np.abs(x)) + 1e-9)


def sweep(d, f0, f1):
    f = f0 * (f1 / f0) ** (t_(d) / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def add(bus, x, at, gain=1.0, pan=0.0):
    i = int(round(at * SR))
    if i >= len(bus):
        return
    x = x[:len(bus) - i]
    if x.ndim == 1:
        x = np.stack([x * min(1, 1 - pan), x * min(1, 1 + pan)], 1)
    bus[i:i + len(x)] += x * gain


# ---------------------------------------------------------------- music
def pad(notes, d, bright):
    t = t_(d)
    out = np.zeros((len(t), 2))
    for k, m in enumerate(notes):
        for ch, det in ((0, -0.0022), (1, 0.0022)):
            w = 2 * np.pi * hz(m) * (1 + det) * t
            out[:, ch] += np.sin(w + k) + bright * np.sin(2 * w) + bright * 0.5 * np.sin(3 * w)
    return out / len(notes) * env(len(t), 0.35, 0.45)[:, None]


def pluck(m, d=0.5):
    t = t_(d)
    w = 2 * np.pi * hz(m) * t
    return (np.sin(w) + 0.35 * np.sin(2 * w) * np.exp(-t * 14)) * np.exp(-t * 9) * env(len(t), 0.004, 0.05)


def kick():
    return sweep(0.18, 110, 42) * np.exp(-t_(0.18) * 22)


music = np.zeros((N, 2))
snap_t = SNAP / FPS
closer_t = SHOT['s12'] / FPS
end_t = N / SR
BEAT = 0.6  # 100 bpm

# warm half: C - Am - F - G, soft pad, plucked eighths, a light heartbeat
warm = np.zeros((int(snap_t * SR), 2))
chords = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]]
bar, i = 4 * BEAT, 0
while i * bar < snap_t:
    c = chords[i % 4]
    add(warm, pad(c, bar + 0.4, 0.12), i * bar, 0.55)
    for s in range(8):
        m = c[[1, 2, 3, 2, 1, 3, 2, 3][s]] + 12
        add(warm, pluck(m), i * bar + s * BEAT / 2, 0.2 if s % 2 == 0 else 0.13, 0.35 if s % 2 else -0.35)
    for b in range(4):
        add(warm, kick(), i * bar + b * BEAT, 0.34 if b % 2 == 0 else 0.18)
        add(warm, noise(0.05, 5000, 11000) * np.exp(-t_(0.05) * 90), i * bar + (b + 0.5) * BEAT, 0.07)
    i += 1
warm *= env(len(warm), 0.02, 0.012)[:, None]  # hard stop on the snap
add(music, warm, 0)

# cold half: A minor drone, clock tick, ballast hum, sparse low notes
cold = np.zeros((int((closer_t - snap_t) * SR), 2))
d = len(cold) / SR
for k, c in enumerate([[45, 52, 59, 60], [41, 48, 55, 56], [40, 47, 55, 59]]):
    add(cold, pad(c, d / 3 + 0.5, 0.05), k * d / 3, 0.6)
t = t_(d)
drone = np.sin(2 * np.pi * hz(33) * t) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.5 * t))
add(cold, drone, 0, 0.34)
hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((120, 1.0), (240, 0.5), (360, 0.3), (4800, 0.05)))
add(cold, hum, 0, 0.045)
k = 0
while k * BEAT / 2 < d:
    add(cold, noise(0.025, 2200, 5200) * np.exp(-t_(0.025) * 200), k * BEAT / 2, 0.2 if k % 2 == 0 else 0.1, 0.25 if k % 2 else -0.25)
    if k % 4 == 0:
        add(cold, pluck(45 if (k // 4) % 2 == 0 else 44, 1.0), k * BEAT / 2, 0.3)
    if k % 2 == 0 and k * BEAT / 2 + snap_t > CUES['ambush'] / FPS - 0.6:  # the pulse quickens for the ambush
        add(cold, kick(), k * BEAT / 2, 0.45)
    k += 1
cold *= env(len(cold), 0.006, 0.08)[:, None]
add(music, cold, snap_t)

# closer: one quiet suspended chord and three bell notes under the lone spotlight
tail = pad([45, 52, 60, 64, 71], end_t - closer_t, 0.06) * 0.6
add(music, tail, closer_t)
for at, m in ((closer_t + 0.25, 76), (CUES['unlimitedCircle'] / FPS + 0.1, 72), (CUES['smirk'] / FPS, 81)):
    add(music, pluck(m, 1.2), at, 0.24)
music[-int(0.35 * SR):] *= np.linspace(1, 0, int(0.35 * SR))[:, None]

# ---------------------------------------------------------------- SFX
sfx = np.zeros((N, 2))
stamp_wav = decode(os.path.join(KIT, '_sfx', 'stamp.wav'))
stamp_wav /= np.max(np.abs(stamp_wav)) + 1e-9


def at_f(x, frame, gain, pan=0.0):
    add(sfx, x, frame / FPS, gain, pan)


def whoosh(d, lo=300, hi=5000):
    x = noise(d, lo, hi)
    u = t_(d) / d
    return x * np.sin(np.pi * u ** 0.7) ** 2 + 0.25 * sweep(d, lo, hi * 0.5) * np.sin(np.pi * u) ** 3


def thud(f0=130, d=0.4):
    t = t_(d)
    y = sweep(d, f0, 34) * np.exp(-t * 11)
    y[:int(0.04 * SR)] += 0.7 * noise(0.04, 200, 3000) * np.exp(-t_(0.04) * 80)
    return y


def bell(m, d=1.1):
    t = t_(d)
    w = 2 * np.pi * hz(m) * t
    return (np.sin(w) + 0.4 * np.sin(2.76 * w) * np.exp(-t * 7) + 0.2 * np.sin(2 * w)) * np.exp(-t * 3.6) * env(len(t), 0.003, 0.1)


def tick(f=3200, d=0.03):
    return np.sin(2 * np.pi * f * t_(d)) * np.exp(-t_(d) * 160)


def flick(d=0.06):
    return noise(d, 1500, 8000) * np.exp(-t_(d) * 55)


def slam(frame, gain):
    at_f(stamp_wav, frame, gain)
    at_f(thud(150, 0.5), frame, gain * 0.9)


def chime(frame, gain):
    at_f(bell(76), frame, gain, -0.15)
    at_f(bell(72, 1.3), frame + 9, gain, 0.15)


# hook
at_f(whoosh(0.5, 250, 6500), CUES['hookWhipZoom'] - 1, 0.30)
at_f(thud(), CUES['goldenPassLand'], 0.34)
at_f(bell(88, 0.8), CUES['goldenPassLand'], 0.10)
for k in range(46):
    at_f(flick(), CUES['boardingPassBurst'] + 27 * (k / 46) ** 1.5, 0.17 * (1 - 0.65 * k / 46), float(rng.uniform(-0.8, 0.8)))
at_f(whoosh(0.4, 400, 4000), CUES['boardingPassBurst'] - 2, 0.16)
# 1987
slam(CUES['bannedStamp'], 0.36)
at_f(thud(90, 0.25), CUES['cashDrawerEmpty'] - 5, 0.16)
at_f(tick(900, 0.08), CUES['cashDrawerEmpty'], 0.14)
slam(CUES['unlimitedStamp'], 0.30)
for k, m in enumerate((79, 83, 86, 91)):
    at_f(bell(m, 0.9), CUES['aairpassReveal'] - 3 + k * 2, 0.07, (k - 1.5) * 0.3)
at_f(flick(0.12), CUES['companionPass'], 0.22)
at_f(bell(84, 0.6), CUES['companionPrice'], 0.08)
# cabin and gate
chime(SHOT['s05'] + 2, 0.12)
at_f(whoosh(0.9, 150, 2200), CUES['skyUber'] - 18, 0.15, -0.2)
at_f(whoosh(0.35, 700, 5000), CUES['parisWindow'] - 8, 0.10)
at_f(bell(91, 0.5), CUES['sandwich'] - 6, 0.08)
chime(CUES['freeSeats'], 0.10)
at_f(flick(0.1), CUES['freeSeats'] + 4, 0.18)
beep = np.sin(2 * np.pi * 1760 * t_(0.14)) * env(int(0.14 * SR), 0.004, 0.02)
at_f(thud(180, 0.2), CUES['busPass'], 0.28)
at_f(beep, CUES['busPass'] + 1, 0.13)
# cabin -> gate transition: a soft whoosh peaking on the cut, over an equal-power crossfade from cabin air to terminal air
cut = SHOT['s07']
at_f(whoosh(0.6, 220, 4200), cut - 0.37 * 0.6 * FPS, 0.17)
XF = 0.4                                                               # seconds of overlap, centred on the cut
n_in, n_out = int(0.9 * SR), int(1.1 * SR)
cabin = noise((n_in + 0.5) / SR, 60, 380)[:n_in]
gate = noise((n_out + 0.5) / SR, 250, 1600)[:n_out]
e_in, e_out = env(n_in, 0.7, 0), env(n_out, 0, 0.7)
k = int(XF * SR)
e_in[-k // 2:] *= np.cos(np.linspace(0, np.pi / 4, k // 2))
tail = noise((k // 2 + 0.5) / SR, 60, 380)[:k // 2] * np.cos(np.linspace(np.pi / 4, np.pi / 2, k // 2))
head = noise((k // 2 + 0.5) / SR, 250, 1600)[:k // 2] * np.sin(np.linspace(0, np.pi / 4, k // 2))
e_out[:k // 2] *= np.sin(np.linspace(np.pi / 4, np.pi / 2, k // 2))
add(sfx, cabin * e_in, cut / FPS - n_in / SR, 0.06)
add(sfx, tail, cut / FPS, 0.06)
add(sfx, head, cut / FPS - k / 2 / SR, 0.06)
add(sfx, gate * e_out, cut / FPS, 0.06)
# analogy: conveyor motor hum with the belt's slats clacking past
d = (SHOT['s09'] - SHOT['s08']) / FPS
t = t_(d)
motor = 0.6 * np.sin(2 * np.pi * 74 * t) + 0.3 * np.sin(2 * np.pi * 148 * t + 0.4 * np.sin(2 * np.pi * 7 * t)) + 0.5 * noise(d, 90, 480)
at_f(motor * env(len(t), 0.25, 0.08), SHOT['s08'], 0.075, -0.15)
for k in range(int(d / 0.21)):
    at_f(tick(620, 0.05), SHOT['s08'] + k * 0.21 * FPS, 0.045, -0.25)
at_f(whoosh(0.55, 150, 1500), CUES['bedRollsIn'] - 17, 0.13, 0.35)
at_f(bell(86, 0.6), CUES['shrimp'], 0.11, 0.2)
# the light snap: breaker clunk, ballast strike, sub drop
at_f(thud(220, 0.18), SNAP, 0.44)
at_f(tick(1500, 0.06), SNAP, 0.30)
buzz = np.sign(np.sin(2 * np.pi * 120 * t_(0.35))) * noise(0.35, 800, 6000) * np.exp(-t_(0.35) * 9)
at_f(buzz, SNAP, 0.20)
at_f(sweep(0.8, 90, 30) * np.exp(-t_(0.8) * 4), SNAP, 0.26)
# odometer and cost meter
for a, b, f, g in ((MILES[0], MILES[1], 3400, 0.075), (COST[0], COST[1], 2300, 0.085)):
    x = float(a)
    while x < b:
        at_f(tick(f), x, g, 0.25)
        x += 1.6 + 2.6 * ((x - a) / (b - a)) ** 3
    at_f(bell(81 if f > 3000 else 69, 0.7), b, 0.10, 0.2)
# war room
at_f(whoosh(0.5, 900, 7000), CUES['bill21M'], 0.19)
slam(TOTAL_HIT, 0.34)
at_f(flick(0.18), CUES['year2008'] - 3, 0.28, 0.3)
at_f(thud(110, 0.2), CUES['year2008'] + 8, 0.14, 0.3)


def honk(d=0.22, base=330):
    t = t_(d)
    f = base * (1 + 0.28 * np.sin(np.pi * t / d))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return band(np.tanh(3 * np.sin(ph)), 400, 2600) * env(len(t), 0.02, 0.06)


# golden goose: honk, five gulps as the notes go down its beak
at_f(honk(), CUES['goldenGoose'] + 1, 0.16, -0.3)
at_f(honk(0.18, 370), CUES['goldenGoose'] + 8, 0.12, -0.3)
for k in range(6):
    at_f(sweep(0.09, 420, 150) * env(int(0.09 * SR), 0.005, 0.03), CUES['goldenGoose'] + k * 9 + 15, 0.13, -0.3)
# ambush and termination
for k in range(7):
    at_f(thud(95, 0.14), CUES['ambush'] - 18 + k * 4, 0.12 + 0.012 * k, -0.4 + 0.1 * k)
at_f(whoosh(0.45, 120, 1800), CUES['ambush'] - 6, 0.22)
at_f(whoosh(0.3, 500, 6000), CUES['passVoided'] - 9, 0.24)
slam(CUES['passVoided'], 0.52)
at_f(sweep(1.0, 75, 28) * np.exp(-t_(1.0) * 3.2), CUES['passVoided'], 0.32)
# closer: the spotlight switches on, the red pen, the smirk
at_f(thud(200, 0.22), SHOT['s12'], 0.28)
at_f(tick(1100, 0.07), SHOT['s12'], 0.20)
at_f(noise(0.4, 1800, 6500) * np.sin(np.pi * t_(0.4) / 0.4) * (0.7 + 0.3 * np.sin(2 * np.pi * 13 * t_(0.4))), CUES['unlimitedCircle'] / 1, 0.13)
at_f(bell(93, 0.7), CUES['smirk'] + 3, 0.08, 0.15)

# ---------------------------------------------------------------- levels: sit under the -14 LUFS voice
voice = decode(VOICE)
v = np.zeros(N)
v[:min(N, len(voice))] = np.abs(voice[:N]).max(1)
hop = SR // 100
blocks = np.array([np.sqrt(np.mean(v[i:i + hop] ** 2)) for i in range(0, N, hop)])
speaking = np.clip((20 * np.log10(blocks + 1e-9) + 42) / 14, 0, 1)
smooth, y = np.zeros_like(speaking), 0.0
for i, s in enumerate(speaking):
    y += (s - y) * (0.5 if s > y else 0.07)  # fast attack, slow release
    smooth[i] = y
duck = 10 ** (-4.0 * np.interp(np.arange(N), np.arange(len(blocks)) * hop + hop / 2, smooth) / 20)


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


# music before ducking: warm half at -27 dBFS RMS, cold half and closer a touch lower
cut_i = int(snap_t * SR)
music[:cut_i] *= 10 ** ((-27.0 - rms_db(music[:cut_i])) / 20)
music[cut_i:] *= 10 ** ((-28.0 - rms_db(music[cut_i:])) / 20)
bed = music * duck[:, None] + sfx * 0.8
peak = np.max(np.abs(bed))
if peak > 0.6:  # soft-limit only what pokes above -4.4 dBFS
    a = np.abs(bed)
    bed = np.where(a > 0.45, np.sign(bed) * (0.45 + 0.15 * np.tanh((a - 0.45) / 0.15)), bed)

with wave.open(OUT, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(bed, -1, 1) * 32767).astype('<i2').tobytes())
os.makedirs(os.path.dirname(KIT_OUT), exist_ok=True)
shutil.copyfile(OUT, KIT_OUT)


def loud(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', *args, '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    s = r[r.rindex('Summary:'):]
    return 'I %s LUFS, true peak %s dBFS' % (re.search(r'I:\s+(-?[\d.]+)', s).group(1), re.search(r'Peak:\s+(-?[\d.]+)', s).group(1))


print('cues', len(CUES), 'snap frame', SNAP, 'length %.3f s' % (N / SR))
print('voice     ', loud(['-i', VOICE, '-af', 'ebur128=peak=true']))
print('bed + sfx ', loud(['-i', OUT, '-af', 'ebur128=peak=true']))
print('full mix  ', loud(['-i', VOICE, '-i', OUT, '-filter_complex', '[0:a]aresample=48000,aformat=channel_layouts=stereo[v];[v][1:a]amix=inputs=2:duration=longest:normalize=0,ebur128=peak=true']))
gap = rms_db(voice[:N][np.repeat(speaking > 0.9, hop)[:len(voice[:N])]]) - rms_db((music * duck[:, None])[:len(voice[:N])][np.repeat(speaking > 0.9, hop)[:len(voice[:N])]])
print('music sits %.1f dB under the voice while it speaks' % gap)
