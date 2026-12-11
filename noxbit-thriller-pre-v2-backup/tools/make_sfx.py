"""Generate the Noxbit sound kit into public/sfx/ (44.1 kHz, 16-bit WAV).

Everything is synthesised from scratch, so you own it outright: no licensing,
no Content ID claims. Run:  python3 tools/make_sfx.py
Tweak the numbers below and re-run to change any sound.
"""
import os
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sfx')
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(SR * sec)) / SR


def bp(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)


def lp(x, f, order=4):
    return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)


def hp(x, f, order=4):
    return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)


def env(n, a, d, curve=4.0):
    """attack seconds, then exponential-ish decay over d seconds."""
    e = np.zeros(n)
    na = max(1, int(a * SR))
    e[:na] = np.linspace(0, 1, na)
    rest = n - na
    e[na:] = np.exp(-curve * np.arange(rest) / max(1, d * SR))
    return e


def fade(x, fin=0.01, fout=0.05):
    x = x.copy()
    a, b = int(fin * SR), int(fout * SR)
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b)
    return x


def loopable(x, xfade=1.0):
    """Crossfade the tail into the head so the file loops seamlessly."""
    n = int(xfade * SR)
    head, body, tail = x[:n], x[n:-n], x[-n:]
    w = np.linspace(0, 1, n)
    return np.concatenate([tail * (1 - w) + head * w, body])


def save(name, x, peak=0.89):
    x = np.asarray(x, dtype=float)
    m = np.max(np.abs(x)) or 1
    x = x / m * peak
    wavfile.write(os.path.join(OUT, name), SR, (x * 32767).astype(np.int16))
    print(f'{name:22s} {len(x) / SR:5.2f}s')


def thump(sec, f0=90, f1=40, decay=0.25):
    tt = t(sec)
    f = f1 + (f0 - f1) * np.exp(-tt / 0.06)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(len(tt), 0.002, decay, 5)


def noise(sec):
    return rng.standard_normal(int(SR * sec))


# 1. Archive ambience: low pads + air, slow breathing, loops (20 s)
def archive_drone():
    tt = t(22)
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * tt / 11)
    pad = (np.sin(2 * np.pi * 55 * tt) * 0.5 + np.sin(2 * np.pi * 82.4 * tt + 1) * 0.3
           + np.sin(2 * np.pi * 110.3 * tt + 2) * 0.12 + np.sin(2 * np.pi * 164.8 * tt) * 0.05)
    air = lp(noise(22), 600) * 0.35 * (0.7 + 0.3 * np.sin(2 * np.pi * tt / 7))
    creak = np.zeros_like(tt)
    for c in [4.3, 13.8]:
        i = int(c * SR)
        n = int(0.7 * SR)
        ct = np.arange(n) / SR
        creak[i:i + n] += bp(noise(0.7), 180, 420) * np.sin(np.pi * ct / 0.7) ** 2 * 0.25
    return loopable(pad * lfo * 0.6 + air + creak, 2.0)


# 2. Lamp hum: mains hum with harmonics and a faint buzz, loops (10 s)
def lamp_hum():
    tt = t(11)
    x = (np.sin(2 * np.pi * 60 * tt) + 0.5 * np.sin(2 * np.pi * 120 * tt)
         + 0.25 * np.sin(2 * np.pi * 180 * tt) + 0.1 * np.sin(2 * np.pi * 240 * tt))
    buzz = bp(noise(11), 2000, 4000) * 0.04
    wobble = 1 + 0.05 * np.sin(2 * np.pi * 0.3 * tt)
    return loopable(x * wobble * 0.5 + buzz, 1.0)


# 3. Lamp flicker: crackles as the bulb stutters (1.2 s)
def lamp_flicker():
    tt = t(1.2)
    gate = np.zeros_like(tt)
    for s, e in [(0, .12), (.18, .22), (.3, .5), (.62, .66), (.75, 1.2)]:
        gate[(tt >= s) & (tt < e)] = 1
    hum = (np.sin(2 * np.pi * 60 * tt) + .5 * np.sin(2 * np.pi * 120 * tt)) * gate * 0.4
    crack = np.zeros_like(tt)
    for c in [.12, .18, .22, .3, .5, .62, .66, .75]:
        i = int(c * SR)
        n = int(.03 * SR)
        crack[i:i + n] += hp(noise(.03), 1500) * env(n, .0005, .015, 6)
    return fade(hum + crack * 0.8)


# 4. Reveal stinger: reverse swell into a low hit + dissonant cluster (2.6 s)
def reveal_stinger():
    hit_at = 0.45
    total = 2.6
    x = np.zeros(int(SR * total))
    sw = t(hit_at)
    swell = bp(noise(hit_at), 300, 3000) * (sw / hit_at) ** 3 * 0.5
    x[:len(swell)] += swell
    i = int(hit_at * SR)
    boom = thump(total - hit_at, 110, 38, 1.2)
    tt = t(total - hit_at)
    cluster = sum(np.sign(np.sin(2 * np.pi * f * tt)) * 0.12 for f in [233.1, 246.9, 349.2, 370.0])
    cluster = lp(cluster, 2200) * env(len(tt), .005, 1.4, 3)
    ring = np.sin(2 * np.pi * 1760 * tt) * env(len(tt), .001, .6, 4) * 0.08
    x[i:] += boom * 1.0 + cluster + ring
    return fade(x, 0.0, 0.3)


# 5. File open: paper swish + soft thud (0.8 s)
def file_open():
    tt = t(.8)
    swish = bp(noise(.8), 1200, 7000) * np.sin(np.pi * np.clip(tt / .45, 0, 1)) ** 2 * 0.5
    x = swish.copy()
    i = int(.42 * SR)
    th = thump(.38, 140, 70, .08) * 0.6
    x[i:i + len(th)] += th
    return fade(x)


# 6. File close: quicker swish + firmer slap (0.6 s)
def file_close():
    tt = t(.6)
    swish = bp(noise(.6), 900, 6000) * np.sin(np.pi * np.clip(tt / .25, 0, 1)) ** 2 * 0.45
    x = swish.copy()
    i = int(.24 * SR)
    slap = (hp(noise(.05), 800) * env(int(.05 * SR), .0005, .02, 5) * 0.8)
    x[i:i + len(slap)] += slap
    th = thump(.3, 160, 80, .07) * 0.8
    x[i:i + len(th)] += th
    return fade(x)


# 7. Drawer close: metal slide + clunk + ring (0.9 s)
def drawer_close():
    total = .9
    x = np.zeros(int(SR * total))
    slide_n = int(.4 * SR)
    st = np.arange(slide_n) / SR
    slide = bp(noise(.4), 700, 2500) * (0.3 + 0.7 * st / .4) * 0.35
    x[:slide_n] += slide
    i = slide_n
    tt = t(total - .4)
    clunk = thump(total - .4, 120, 55, .1) * 0.9
    ring = (np.sin(2 * np.pi * 410 * tt) * 0.25 + np.sin(2 * np.pi * 957 * tt) * 0.15) * env(len(tt), .001, .25, 4)
    x[i:] += clunk + ring
    return fade(x, 0.005, 0.05)


# 8. Lamp click (0.2 s)
def lamp_click():
    n = int(.2 * SR)
    x = np.zeros(n)
    k = hp(noise(.012), 2000) * env(int(.012 * SR), .0002, .006, 6)
    x[:len(k)] += k
    k2 = hp(noise(.01), 1200) * env(int(.01 * SR), .0002, .005, 6) * 0.6
    x[int(.035 * SR):int(.035 * SR) + len(k2)] += k2
    return x


# 9. Cut whoosh: rising airy sweep for hard cuts (0.5 s)
def whoosh():
    tt = t(.5)
    x = noise(.5)
    lo = bp(x, 200, 900) * (tt / .5)
    hi = bp(x, 2000, 6000) * (tt / .5) ** 3
    return fade((lo * .6 + hi * .5) * np.sin(np.pi * tt / .5) ** 0.5, .01, .03)


# 10. Typewriter tick for title cards (0.08 s)
def type_tick():
    n = int(.08 * SR)
    x = np.zeros(n)
    k = bp(noise(.02), 1500, 6000) * env(int(.02 * SR), .0002, .008, 6)
    x[:len(k)] += k
    th = thump(.06, 220, 120, .02) * 0.4
    x[:len(th)] += th
    return x


# 11. Sound logo: click → hum swell → drawer close (2.3 s)
def sound_logo():
    total = 2.3
    x = np.zeros(int(SR * total))
    c = lamp_click()
    x[:len(c)] += c
    tt = t(1.2)
    hum = (np.sin(2 * np.pi * 60 * tt) + .5 * np.sin(2 * np.pi * 120 * tt) + .25 * np.sin(2 * np.pi * 180 * tt))
    hum *= np.sin(np.pi * tt / 1.2) * 0.35
    i = int(.1 * SR)
    x[i:i + len(hum)] += hum
    d = drawer_close()
    j = int(1.35 * SR)
    x[j:j + len(d)] += d[: len(x) - j]
    return fade(x, 0, .1)


# ---- Thriller additions (generated after the kit sounds, so those stay identical) ----

# 12. Rain bed: steady hiss + sparse drops on a roof, loops (20 s)
def rain_bed():
    tt = t(21)
    hiss = bp(noise(21), 900, 7000) * (0.8 + 0.2 * np.sin(2 * np.pi * tt / 9))
    body = lp(noise(21), 400) * 0.5
    drops = np.zeros_like(tt)
    for i in range(420):
        at = int(rng.uniform(0, 20.9) * SR)
        n = int(.025 * SR)
        drops[at:at + n] += bp(noise(.025), 2500, 8000) * env(n, .0003, .01, 6) * rng.uniform(.2, .6)
    return loopable(hiss * 0.35 + body + drops, 1.5)


# 13. Wind rush: the open aft stairs / the fall (2.6 s)
def wind_rush():
    tt = t(2.6)
    x = noise(2.6)
    sweep = np.sin(np.pi * np.clip(tt / 2.6, 0, 1)) ** 1.5
    lo = lp(x, 500) * 0.9
    mid = bp(x, 600, 2400) * (0.3 + 0.7 * (tt / 2.6))
    flutter = 1 + 0.35 * np.sin(2 * np.pi * 7 * tt)
    return fade((lo + mid * 0.6) * sweep * flutter, .05, .3)


# 14. Distant thunder: low roll with a crack at the front (3.2 s)
def thunder():
    tt = t(3.2)
    crack = hp(noise(3.2), 1500) * env(len(tt), .002, .12, 5) * 0.5
    roll = lp(noise(3.2), 180) * env(len(tt), .08, 2.4, 2.5) * (1 + 0.5 * np.sin(2 * np.pi * 1.3 * tt))
    return fade(crack + roll * 1.6, 0.0, 0.4)


# ---- Kit v2 additions (after the thriller sounds, so the rng sequence above stays identical) ----

# 15. Paper fold: a card flipping up in a pop-up book (0.35 s) — pairs with <Assemble>/<Fold>
def paper_fold():
    tt = t(.35)
    flap = bp(noise(.35), 1500, 8000) * np.sin(np.pi * np.clip(tt / .16, 0, 1)) ** 2 * 0.5
    x = flap.copy()
    i = int(.15 * SR)
    tap = (hp(noise(.02), 1200) * env(int(.02 * SR), .0003, .01, 6)) * 0.7
    x[i:i + len(tap)] += tap
    th = thump(.15, 200, 110, .03) * 0.35
    x[i:i + len(th)] += th
    return fade(x, .005, .05)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    save('archive-drone.wav', archive_drone(), 0.5)
    save('lamp-hum.wav', lamp_hum(), 0.35)
    save('lamp-flicker.wav', lamp_flicker(), 0.6)
    save('reveal-stinger.wav', reveal_stinger(), 0.95)
    save('file-open.wav', file_open(), 0.7)
    save('file-close.wav', file_close(), 0.8)
    save('drawer-close.wav', drawer_close(), 0.8)
    save('lamp-click.wav', lamp_click(), 0.6)
    save('whoosh.wav', whoosh(), 0.6)
    save('type-tick.wav', type_tick(), 0.5)
    save('sound-logo.wav', sound_logo(), 0.85)
    save('rain-bed.wav', rain_bed(), 0.5)
    save('wind-rush.wav', wind_rush(), 0.7)
    save('thunder.wav', thunder(), 0.8)
    save('paper-fold.wav', paper_fold(), 0.55)
