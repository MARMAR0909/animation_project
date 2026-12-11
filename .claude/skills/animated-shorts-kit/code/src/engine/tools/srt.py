"""Export YouTube Studio captions: src/videos/<id>/words.json -> voiceover/<id>/<id>.srt (English, UTF-8, no BOM).
Cues break at sentence/clause punctuation or at <= 7 words / <= 3.0 s; each cue is held until the next one starts (max +0.25 s).
usage: python srt.py <video_id>"""
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _audio_common import *

MAX_WORDS, MAX_SEC, MAX_HOLD = 7, 3.0, 0.25


def stamp(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'


def cues(words):
    out, cur = [], []
    for w in words:
        cur.append(w)
        end = w['w'][-1:] in '.!?' or (w['w'][-1:] in ',;:' and len(cur) >= 3 and cur[-1]['e'] - cur[0]['s'] >= 1.0)
        if end or len(cur) >= MAX_WORDS or cur[-1]['e'] - cur[0]['s'] >= MAX_SEC: out.append(cur); cur = []
    if cur: out.append(cur)
    return out


def run(vid):
    P = paths(vid)
    words = json.load(open(P['words'], encoding='utf-8'))
    C = cues(words); lines = []
    for i, c in enumerate(C):
        s = c[0]['s']; e = c[-1]['e']
        if i + 1 < len(C): e = min(C[i + 1][0]['s'], e + MAX_HOLD)
        lines += [str(i + 1), f'{stamp(s)} --> {stamp(max(e, s + 0.04))}', ' '.join(w['w'] for w in c), '']
    os.makedirs(P['vo'], exist_ok=True)
    out = os.path.join(P['vo'], f'{vid}.srt')
    with open(out, 'w', encoding='utf-8', newline='\n') as f: f.write('\n'.join(lines))
    print(f'srt: {len(C)} cues -> {out}')
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('id'); run(ap.parse_args().id)
