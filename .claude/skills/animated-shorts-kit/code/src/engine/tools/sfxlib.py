"""Reusable studio SFX library -> public/_sfx/ (48 kHz stereo 16-bit, peak -3 dBFS, deterministic) + MANIFEST.json.
Core: whoosh, pop, cash, coin, stamp, spark, breaker, riser, thud.  Existing files are kept unless --force (stamp.wav is the kit's original).
MANIFEST.json: per sound `anchor` (seconds into the file where the hit lands: mix.py aligns that moment to the cue) and `gain_db` (default level).
usage: python sfxlib.py [--force]"""
import json, os, sys, wave, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _audio_common import SR, CODE

OUT = os.path.join(CODE, 'public', '_sfx')


def t_(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a, r):
    e = np.ones(n); na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na: e[:na] *= np.linspace(0, 1, na)
    if nr: e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def noise(rng, d, lo, hi):
    x = rng.standard_normal(int(d * SR)); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 6) / (1 + (f / hi) ** 6)
    x = np.fft.irfft(np.fft.rfft(x) * g, len(x)); return x / (np.max(np.abs(x)) + 1e-9)


def sweep(d, f0, f1):
    return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t_(d) / d)) / SR)


def bell(m, d, ratio=2.76):
    t = t_(d); w = 2 * np.pi * hz(m) * t
    return (np.sin(w) + 0.4 * np.sin(ratio * w) * np.exp(-t * 7) + 0.2 * np.sin(2 * w)) * np.exp(-t * 4) * env(len(t), 0.002, 0.05)


def mix_at(n, parts):
    y = np.zeros(n)
    for x, at, g in parts:
        i = int(at * SR); x = x[:max(0, n - i)]; y[i:i + len(x)] += x * g
    return y


def whoosh(rng):
    d = 0.6; u = t_(d) / d
    return noise(rng, d, 300, 6000) * np.sin(np.pi * u ** 0.7) ** 2 + 0.25 * sweep(d, 300, 2800) * np.sin(np.pi * u) ** 3, 0.22 * 1.0 + 0.1


def pop(rng):
    d = 0.2; t = t_(d)
    return sweep(d, 900, 220) * np.exp(-t * 28) + 0.3 * noise(rng, d, 1500, 6000) * np.exp(-t * 90), 0.0


def coin(rng):
    return mix_at(int(0.7 * SR), [(bell(88, 0.6, 3.1), 0, 0.7), (bell(95, 0.55, 3.1), 0.075, 0.8)]), 0.0


def cash(rng):   # register: drawer clack, then two bell strikes
    n = int(1.1 * SR)
    clack = noise(rng, 0.09, 600, 5000) * np.exp(-t_(0.09) * 55)
    return mix_at(n, [(clack, 0, 0.8), (sweep(0.12, 240, 90) * np.exp(-t_(0.12) * 25), 0, 0.6), (bell(91, 0.9, 2.4), 0.07, 0.7), (bell(96, 0.8, 2.4), 0.20, 0.6)]), 0.0


def stamp(rng):  # fallback only: kit has the original stamp.wav
    d = 0.45; t = t_(d)
    return sweep(d, 160, 55) * np.exp(-t * 14) + 0.9 * noise(rng, d, 300, 4000) * np.exp(-t * 60), 0.0


def spark(rng):  # electrical crackle: random zaps
    d = 0.45; y = np.zeros(int(d * SR))
    for at in sorted(rng.uniform(0, 0.3, 9)):
        z = noise(rng, 0.03, 2500, 12000) * np.exp(-t_(0.03) * 120); i = int(at * SR); y[i:i + len(z)] += z * rng.uniform(0.4, 1)
    return y + 0.25 * noise(rng, d, 3000, 9000) * np.exp(-t_(d) * 12), 0.0


def breaker(rng):  # breaker trip: clunk, arc buzz, drop
    d = 0.8; t = t_(d)
    clunk = mix_at(int(0.2 * SR), [(sweep(0.2, 220, 60) * np.exp(-t_(0.2) * 18), 0, 1.0),
                                   (noise(rng, 0.05, 300, 4000) * np.exp(-t_(0.05) * 80), 0, 0.6)])
    buzz = np.sign(np.sin(2 * np.pi * 120 * t_(0.35))) * noise(rng, 0.35, 800, 6000) * np.exp(-t_(0.35) * 9)
    return mix_at(int(d * SR), [(clunk, 0, 1.0), (buzz, 0.01, 0.35), (sweep(0.6, 90, 30) * np.exp(-t_(0.6) * 4), 0.02, 0.5)]), 0.0


def riser(rng):  # builds up to the cue (anchor = end of file)
    d = 1.6; u = t_(d) / d
    y = noise(rng, d, 400, 9000) * u ** 2.2 + 0.5 * sweep(d, 120, 1800) * u ** 2
    return y * env(len(u), 0.05, 0.0), d


def thud(rng):
    d = 0.5; t = t_(d); y = sweep(d, 130, 34) * np.exp(-t * 11)
    y[:int(0.04 * SR)] += 0.7 * noise(rng, 0.04, 200, 3000) * np.exp(-t_(0.04) * 80); return y, 0.0


# ---- Studio v3 auto-sync cartoon set (engine/audio/sfxSync.ts) ----
def crash_hit(rng):  # short 0.18 s air riser sucking into a low punchy thud (anchor = the hit)
    pre = 0.18; u = t_(pre) / pre
    swell = noise(rng, pre, 500, 8000) * u ** 3 + 0.4 * sweep(pre, 200, 1400) * u ** 3
    d = 0.55; t = t_(d); body = sweep(d, 150, 38) * np.exp(-t * 9)
    body[:int(0.03 * SR)] += 0.8 * noise(rng, 0.03, 300, 5000) * np.exp(-t_(0.03) * 90)
    return mix_at(int((pre + d) * SR), [(swell, 0, 0.55), (body, pre, 1.0)]), pre


def sting(rng):  # dramatic brass-ish stab: detuned minor chord (sawtooth-ish partials) + cymbal splash, fast attack, 0.9 s tail
    d = 0.9; t = t_(d); y = np.zeros(len(t))
    for m, det in ((50, 0), (53, 0.3), (57, -0.2), (62, 0.15)):
        w = 2 * np.pi * hz(m + det * 0.1) * t
        y += sum(np.sin(k * w) / k for k in range(1, 7)) * (0.9 if m == 50 else 0.6)
    y *= np.exp(-t * 3.2) * env(len(t), 0.006, 0.08)
    return y + 0.5 * noise(rng, d, 3000, 12000) * np.exp(-t * 6), 0.0


def zip_(rng):  # cartoon zip: rising pitch sweep through zipper teeth (AM noise at a rising tooth rate), 0.32 s
    d = 0.32; t = t_(d); u = t / d
    teeth = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(60 + 340 * u) / SR))
    y = noise(rng, d, 1200, 9000) * teeth * 0.8 + 0.35 * sweep(d, 500, 3200)
    return y * env(len(t), 0.01, 0.06), 0.0


# ---- Studio v3.5 cartoon accents ----
def stampSlam(rng):  # heavy comedic stamp: saturated low drop + paper slap, then a small rubber re-bounce
    d = 0.6; t = t_(d)
    body = np.tanh(2.2 * sweep(d, 115, 32) * np.exp(-t * 8))
    slap = noise(rng, 0.06, 350, 5000) * np.exp(-t_(0.06) * 65)
    bounce = sweep(0.16, 90, 45) * np.exp(-t_(0.16) * 24)
    return mix_at(len(t), [(body, 0, 1.0), (slap, 0, 0.8), (bounce, 0.12, 0.35)]) * env(len(t), 0.001, 0.08), 0.0


def slideWhistle(rng):  # comedic fail: whistle sliding down almost two octaves, vibrato + breath
    d = 0.55; t = t_(d); u = t / d
    f = 1500 * (420 / 1500) ** (u ** 1.3) * (1 + 0.025 * np.sin(2 * np.pi * 11 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph) + 0.07 * noise(rng, d, 1500, 6000)
    return y * env(len(t), 0.025, 0.09), 0.0


def recordScratch(rng):  # needle drag: one fast forward stroke, one slower pull back; loudness follows platter speed
    def stroke(d, f0, f1, f2):
        u = t_(d) / d
        ph = 2 * np.pi * np.cumsum(np.interp(u, [0, 0.45, 1], [f0, f1, f2])) / SR
        tone = sum(np.sin(k * ph) / k for k in range(1, 6))
        return (0.55 * tone + noise(rng, d, 700, 5500) * (0.6 + 0.4 * np.sin(ph))) * np.sin(np.pi * u) ** 0.6
    return mix_at(int(0.4 * SR), [(stroke(0.13, 250, 1900, 700), 0, 1.0), (stroke(0.24, 1200, 650, 110), 0.14, 0.85)]), 0.0


LIB = {'whoosh': (whoosh, -9), 'pop': (pop, -9), 'cash': (cash, -8), 'coin': (coin, -9), 'stamp': (stamp, -5),
       'spark': (spark, -8), 'breaker': (breaker, -6), 'riser': (riser, -11), 'thud': (thud, -6),
       'crash_hit': (crash_hit, -7), 'sting': (sting, -10), 'zip': (zip_, -9),
       'stampSlam': (stampSlam, -11), 'slideWhistle': (slideWhistle, -16), 'recordScratch': (recordScratch, -14)}
EXISTING = {'tick': -14, 'flash_whoosh': -9, 'house_pop': -9, 'hud_fail': -9, 'hud_pass': -9, 'hud_pop': -9, 'panic_blip': -10,
            'reticle_lock': -9, 'tag_reveal': -9, 'toy_thunk': -8, 'xray_reveal': -9, 'feather': -10}


def build(force=False):
    os.makedirs(OUT, exist_ok=True); man = {}
    for name, (fn, gain) in LIB.items():
        p = os.path.join(OUT, name + '.wav')
        rng = np.random.default_rng(zlib.crc32(name.encode()))
        if force or not os.path.exists(p):
            y, anchor = fn(rng); y = y / (np.max(np.abs(y)) + 1e-9) * 10 ** (-3 / 20)
            st = np.stack([y, np.roll(y, 23)], 1) if name in ('whoosh', 'spark', 'riser', 'sting', 'zip', 'recordScratch') else np.stack([y, y], 1)   # slight width on noisy sounds
            with wave.open(p, 'wb') as w:
                w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
            man[name] = {'anchor': round(anchor, 3), 'gain_db': gain, 'dur': round(len(y) / SR, 3)}
        else:
            old = json.load(open(os.path.join(OUT, 'MANIFEST.json')))['sounds'].get(name) if os.path.exists(os.path.join(OUT, 'MANIFEST.json')) else None
            man[name] = old or {'anchor': 0.0, 'gain_db': gain, 'dur': None}
    for name, g in EXISTING.items():
        if os.path.exists(os.path.join(OUT, name + '.wav')): man[name] = {'anchor': 0.0, 'gain_db': g, 'dur': None}
    json.dump({'about': 'anchor = seconds into the file where the hit lands (mix.py aligns it to the cue); gain_db = default level before the cue gain',
               'sounds': man}, open(os.path.join(OUT, 'MANIFEST.json'), 'w'), indent=1)
    return man


if __name__ == '__main__':
    m = build('--force' in sys.argv); print('sfx library:', ', '.join(m))
