"""public/audio/words.json: Whisper word timings (work/wh/voiceover.json) in script spelling.
Script words Whisper wrote differently (numbers, names), or timed more than 0.25 s off, take the edge-tts boundary
time (work/tts_bounds.json).
Word edges at real pauses are snapped to the measured audio; zero-length and overlapping words are fixed.
Word 0 never starts before 0.04 s, so no caption is up on the thumbnail frame (frame 0)."""
import array, difflib, json, os, re, statistics, subprocess

os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
toks = open('narration.txt', encoding='utf-8').read().split()
d = json.load(open('work/wh/voiceover.json', encoding='utf-8'))
H = [{'w': w['word'].strip(), 's': float(w['start']), 'e': float(w['end'])} for s in d['segments'] for w in s['words']]
B = []
for x in json.load(open('work/tts_bounds.json', encoding='utf-8')):
    parts = x['w'].split()   # edge-tts returns "In 1987" / "By 2008" as one boundary: give the short first word 0.15 s
    cut = [x['s']] + [round(x['s'] + 0.15 * k, 3) for k in range(1, len(parts))] + [x['e']]
    B += [{'w': p, 's': cut[k], 'e': cut[k + 1]} for k, p in enumerate(parts)]

def align(other):   # script token index -> index in `other` (exact normalized matches only)
    sm = difflib.SequenceMatcher(a=[norm(t) for t in toks], b=[norm(w['w']) for w in other], autojunk=False)
    return {b.a + k: b.b + k for b in sm.get_matching_blocks() for k in range(b.size)}

h, b = align(H), align(B)
missing_b = [toks[i] for i in range(len(toks)) if i not in b]
assert not missing_b, f'edge-tts boundaries missing script words: {missing_b}'
M, source = [], []
for i, t in enumerate(toks):
    ok = i in h and abs(H[h[i]]['s'] - B[b[i]]['s']) <= 0.25   # Whisper drifting > 0.25 s from the synth clock: use the latter
    src = H[h[i]] if ok else B[b[i]]
    M.append({'w': t, 's': src['s'], 'e': src['e']}); source.append('whisper' if ok else 'tts' if i not in h else 'drift')

sr = 16000
a = array.array('h', subprocess.check_output(['ffmpeg', '-v', 'error', '-i', 'public/audio/voiceover.mp3', '-ac', '1', '-ar', str(sr), '-f', 's16le', '-']))
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'public/audio/voiceover.mp3']))
n = sr // 100
quiet = [max(map(abs, a[i:i + n]), default=0) < 330 for i in range(0, len(a), n)]   # about -40 dBFS
i, snaps = 0, []
while i < len(quiet):
    j = i
    while j < len(quiet) and quiet[j] == quiet[i]: j += 1
    if quiet[i] and j - i >= 12 and i and j < len(quiet):
        q0, q1 = i / 100, j / 100
        # the word after this pause, found on the edge-tts clock (Whisper often starts it inside the pause)
        k = next((k for k in range(1, len(M)) if B[b[k]]['s'] >= q0 - 0.05), None)
        if k is not None and abs(B[b[k]]['s'] - q1) <= 0.25:
            snaps.append((round(q1 - M[k]['s'], 2), M[k]['w']))
            M[k]['s'] = q1; M[k]['e'] = max(M[k]['e'], q1 + 0.05)
            M[k - 1]['e'] = min(M[k - 1]['e'], q0)
    i = j

M[0]['s'] = max(M[0]['s'], 0.04)
for i, w in enumerate(M):
    if i:
        p = M[i - 1]
        w['s'] = max(w['s'], p['s'] + 0.04)
        p['e'] = min(p['e'], w['s'])
        if p['e'] <= p['s']: p['e'] = w['s']
for i, w in enumerate(M):
    nxt = M[i + 1]['s'] if i + 1 < len(M) else dur
    if w['e'] - w['s'] < 0.04: w['e'] = min(w['s'] + 0.04, nxt)
    w['s'], w['e'] = round(w['s'], 2), round(min(w['e'], dur), 2)
bad = [w for i, w in enumerate(M) if w['e'] <= w['s'] or (i and w['s'] < M[i - 1]['e'] - 1e-6)]
assert not bad, bad
json.dump(M, open('public/audio/words.json', 'w', encoding='utf-8'), indent=0, ensure_ascii=False)

print('words', len(M), 'from whisper', source.count('whisper'), 'from tts', [toks[i] for i, s in enumerate(source) if s == 'tts'], 'whisper drift replaced', [toks[i] for i, s in enumerate(source) if s == 'drift'])
print('pause snaps', len(snaps), 'largest', max(snaps, key=lambda x: abs(x[0])))
diffs = [(round(abs(w['s'] - B[b[i]]['s']), 2), w['w'], i) for i, w in enumerate(M)]
print('final vs edge-tts start diff: median', statistics.median(x for x, *_ in diffs), 'over 0.25 s', [x for x in diffs if x[0] > 0.25])
sm = difflib.SequenceMatcher(a=[norm(t) for t in toks], b=[norm(w['w']) for w in H], autojunk=False)
print('whisper heard differently:', [(' '.join(toks[i1:i2]), ' '.join(w['w'] for w in H[j1:j2])) for t, i1, i2, j1, j2 in sm.get_opcodes() if t != 'equal'])
print('duration', dur, 'first', M[0], 'last', M[-1])
