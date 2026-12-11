"""Step 2: Whisper word timings -> src/videos/<id>/words.json (one entry per script word, script spelling).
Raw Whisper output is kept untouched in voiceover/<id>/words_raw.json. Words Whisper spelled differently or timed > 0.25 s off take the
edge-tts boundary time; word edges at real pauses are snapped to the measured audio; zero-length/overlapping words are fixed; any gap
between words that the audio does not really contain (Whisper slop) is closed to <= 0.30 s. Word 0 starts >= 0.04 s (no caption on frame 0).
usage: python words.py <video_id> [--model base.en]"""
import argparse, difflib, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _audio_common import *

norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())


def whisper(P, model):
    wh = os.path.join(P['work'], 'wh'); os.makedirs(wh, exist_ok=True)
    env = {**os.environ, 'PYTHONUTF8': '1'}
    subprocess.run([sys.executable, '-m', 'whisper', P['voice'], '--model', model, '--language', 'en', '--word_timestamps', 'True',
                    '--output_format', 'json', '--output_dir', wh, '--fp16', 'False', '--condition_on_previous_text', 'False'],
                   check=True, env=env, capture_output=True, text=True)
    src = os.path.join(wh, 'voice.json')
    open(P['raw'], 'w', encoding='utf-8').write(open(src, encoding='utf-8').read())
    return json.load(open(src, encoding='utf-8'))


def run(vid, model='base.en'):
    P = paths(vid)
    toks = open(os.path.join(P['work'], 'narration.txt'), encoding='utf-8').read().split()
    d = whisper(P, model)
    H = [{'w': w['word'].strip(), 's': float(w['start']), 'e': float(w['end'])} for s in d['segments'] for w in s['words']]
    B = []
    for x in json.load(open(os.path.join(P['work'], 'tts_bounds.json'), encoding='utf-8')):
        parts = x['w'].split(); L = sum(map(len, parts)) or 1   # one boundary for several words ("In 1987"): split by length
        c, cut = x['s'], [x['s']]
        for p in parts: c += (x['e'] - x['s']) * len(p) / L; cut.append(c)
        B += [{'w': p, 's': round(cut[k], 3), 'e': round(cut[k + 1], 3)} for k, p in enumerate(parts)]

    def align(other):
        sm = difflib.SequenceMatcher(a=[norm(t) for t in toks], b=[norm(w['w']) for w in other], autojunk=False)
        return {b.a + k: b.b + k for b in sm.get_matching_blocks() for k in range(b.size)}
    h, b = align(H), align(B)
    missing = [toks[i] for i in range(len(toks)) if i not in b]
    assert not missing, f'edge-tts boundaries missing script words (spell numbers out): {missing}'
    M, source = [], []
    for i, t in enumerate(toks):
        ok = i in h and abs(H[h[i]]['s'] - B[b[i]]['s']) <= 0.25
        src = H[h[i]] if ok else B[b[i]]
        M.append({'w': t, 's': src['s'], 'e': src['e']}); source.append('whisper' if ok else 'tts')

    a, ch = read_wav(P['voice']); a = a[::ch]
    dur = len(a) / SR; n = SR // 100
    quiet = [max(map(abs, a[i:i + n]), default=0) < 330 for i in range(0, len(a), n)]   # about -40 dBFS
    i, snaps = 0, 0
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j] == quiet[i]: j += 1
        if quiet[i] and j - i >= 12 and i and j < len(quiet):
            q0, q1 = i / 100, j / 100
            k = next((k for k in range(1, len(M)) if B[b[k]]['s'] >= q0 - 0.05), None)
            if k is not None and abs(B[b[k]]['s'] - q1) <= 0.25:
                M[k]['s'] = q1; M[k]['e'] = max(M[k]['e'], q1 + 0.05); M[k - 1]['e'] = min(M[k - 1]['e'], q0); snaps += 1
        i = j

    def real_quiet(t0, t1):   # longest truly quiet run inside [t0, t1]
        best = cur = 0
        for c in quiet[int(t0 * 100):int(t1 * 100) + 1]:
            cur = cur + 1 if c else 0; best = max(best, cur)
        return best / 100
    M[0]['s'] = max(M[0]['s'], 0.04)
    for i, w in enumerate(M):
        if i:
            p = M[i - 1]
            w['s'] = max(w['s'], p['s'] + 0.04); p['e'] = min(p['e'], w['s'])
            if p['e'] <= p['s']: p['e'] = w['s']
    clamped = 0
    for i in range(1, len(M)):
        p, w = M[i - 1], M[i]
        if w['s'] - p['e'] >= 0.33 and real_quiet(p['e'], w['s']) < 0.30:   # slop, not a real pause
            p['e'] = max(p['s'] + 0.04, w['s'] - 0.25); clamped += 1
    for i, w in enumerate(M):
        nxt = M[i + 1]['s'] if i + 1 < len(M) else dur
        if w['e'] - w['s'] < 0.04: w['e'] = min(w['s'] + 0.04, nxt)
        w['s'], w['e'] = round(w['s'], 2), round(min(w['e'], dur), 2)
    bad = [w for i, w in enumerate(M) if w['e'] <= w['s'] or (i and w['s'] < M[i - 1]['e'] - 1e-6)]
    assert not bad, bad
    gaps = [(round(M[i]['s'] - M[i - 1]['e'], 2), M[i]['w']) for i in range(1, len(M))]
    big = [g for g in gaps if g[0] >= 0.35]
    assert not big, f'pauses >= 0.35 s survived: {big}'
    json.dump(M, open(P['words'], 'w', encoding='utf-8'), indent=0, ensure_ascii=False)
    print(f'words.json: {len(M)} words, whisper {source.count("whisper")} / tts {source.count("tts")}, snaps {snaps}, gap-clamps {clamped}, '
          f'largest gap {max(g[0] for g in gaps):.2f} s, {dur:.2f} s')
    return P


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('id'); ap.add_argument('--model', default='base.en')
    x = ap.parse_args(); run(x.id, x.model)
