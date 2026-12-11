"""Build words.json from Whisper (wh/voice.json): merge split numbers, restore script spelling / punctuation for captions,
and give zero-duration words their real onset (end of the quiet run measured in voice.wav). Writes words_raw.json too."""
import array, json, os, wave

os.chdir(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open('wh/voice.json', encoding='utf-8'))
W = [{'w': w['word'].strip(), 's': round(float(w['start']), 2), 'e': round(float(w['end']), 2)} for s in d['segments'] for w in s['words']]
json.dump(W, open('words_raw.json', 'w', encoding='utf-8'), indent=0)

M = []
for w in W:
    if M and (w['w'].startswith(',') or w['w'].startswith('-')):
        M[-1] = {'w': M[-1]['w'] + w['w'], 's': M[-1]['s'], 'e': w['e']}
    else:
        M.append(dict(w))

def fix(seq, new):
    """replace the text of one consecutive run of heard words (must occur exactly once)"""
    hits = [i for i in range(len(M) - len(seq) + 1) if [x['w'] for x in M[i:i + len(seq)]] == seq]
    if len(hits) != 1:
        print('NOT FIXED', seq, len(hits)); return
    for k, t in enumerate(new): M[hits[0] + k]['w'] = t

fix(['suburb.', '26'], ['suburb,', '26'])
fix(['bombers', 'never'], ['bombers?', 'Never'])
fix(['underneath,', 'up'], ['underneath?', 'Up'])
fix(['and', 'a', 'pot?'], ['in', 'a', 'pot?'])
fix(['Next,', 'great'], ['Next.', 'Great'])
fix(['says', 'plant', 'and'], ['says', '"plant"', 'and'])
fix(['high,', 'roofs,', 'lawns,', 'streets,', 'neighborhood.'], ['high:', 'roofs,', 'lawns,', 'streets?', '"Neighborhood."'])

with wave.open('voice.wav', 'rb') as f:
    sr, ch = f.getframerate(), f.getnchannels()
    a = array.array('h'); a.frombytes(f.readframes(f.getnframes()))
a = a[::ch]
n = sr // 100
quiet = [max(map(abs, a[i:i + n]), default=0) < 300 for i in range(0, len(a), n)]

for i, w in enumerate(M):
    if w['e'] > w['s']: continue
    lo = M[i - 1]['e'] if i else 0.0
    # onset = end of the last quiet run between the previous word and this one
    on = [k for k in range(int(lo * 100), int(w['s'] * 100) + 1) if k > 0 and quiet[k - 1] and not quiet[k]]
    s = on[-1] / 100 if on else w['s'] - 0.15
    s = max(lo, min(s, w['s'] - 0.08))
    print('zero fix', w['w'], w['s'], '->', round(s, 2), w['e'])
    w['s'] = round(s, 2)

bad = [w for i, w in enumerate(M) if w['e'] <= w['s'] or (i and w['s'] < M[i - 1]['e'] - 1e-6)]
print('words', len(M), 'bad', bad)
json.dump(M, open('words.json', 'w', encoding='utf-8'), indent=0)
