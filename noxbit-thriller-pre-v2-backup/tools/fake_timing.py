"""Rough word timings from plain text, for animatics before the voice exists.

    python3 tools/fake_timing.py script.txt public/voice/my-short.json --wps 2.6

Pacing: --wps words per second (2.4–2.8 suits a calm narrator). Punctuation
adds a pause (comma 0.25 s, full stop 0.45 s, ellipsis 0.7 s). Replace the file
with real timings from tools/transcribe.py once the voiceover is recorded.
"""
import argparse
import json
import re

p = argparse.ArgumentParser()
p.add_argument('src')
p.add_argument('out')
p.add_argument('--wps', type=float, default=2.6)
p.add_argument('--start', type=float, default=0.3)
a = p.parse_args()

text = open(a.src, encoding='utf-8').read()
words = re.findall(r"\S+", text)
t = a.start
out = []
for w in words:
    letters = len(re.sub(r'[^A-Za-z0-9]', '', w)) or 1
    dur = max(0.16, (1 / a.wps) * (0.55 + letters / 9))
    out.append({'word': w, 'start': round(t, 3), 'end': round(t + dur, 3)})
    t += dur
    if w.endswith('...') or w.endswith('…'):
        t += 0.7
    elif w[-1] in '.!?':
        t += 0.45
    elif w[-1] in ',;:':
        t += 0.25
    else:
        t += 0.04

json.dump({'words': out}, open(a.out, 'w'), indent=1)
print(f'{len(out)} words, {t:.1f} s -> {a.out}')
