"""src/timeline.ts: the kit's engine/tools/timeline.py (same exports as earlier shorts) plus thumbnail, scenes, shot
ranges and visual cues, all taken from words in public/audio/words.json.   usage: python tools/build_timeline.py"""
import json, math, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
KIT = os.path.join(ROOT, '..', '.claude', 'skills', 'animated-shorts-kit', 'code', 'src', 'engine', 'tools', 'timeline.py')
os.makedirs('src', exist_ok=True)
subprocess.run([sys.executable, KIT, 'script.txt', 'public/audio/words.json', 'public/audio/voiceover.mp3', 'src/timeline.ts'],
               check=True, env={**os.environ, 'PYTHONUTF8': '1'})

W = json.load(open('public/audio/words.json', encoding='utf-8'))
src = open('src/timeline.ts', encoding='utf-8').read()
start = json.loads(re.search(r'SHOT_START: Record<string, number> = (\{.*?\});', src).group(1))
end = math.ceil(float(re.search(r'VOICE_END = ([\d.]+);', src).group(1)) * 30)
ids = list(start)

# picture-only cut frames that sit inside a words.json phrase gap instead of on the marked word's onset
CUT_IN_GAP = {'s07': 812}   # between "strangers" (ends 26.90 s) and "at" (27.19 s)
real = json.loads(re.search(r'SHOT_REAL: Record<string, number> = (\{.*?\});', src).group(1))
for i, f in CUT_IN_GAP.items():
    assert any(a['e'] * 30 <= f <= b['s'] * 30 for a, b in zip(W, W[1:])), ('cut is inside a word', i, f)
    start[i], real[i] = f, f / 30
src = re.sub(r'(SHOT_START: Record<string, number> = )\{.*?\};', lambda m: m.group(1) + json.dumps(start) + ';', src)
src = re.sub(r'(SHOT_REAL: Record<string, number> = )\{.*?\};', lambda m: m.group(1) + json.dumps(real) + ';', src)

SCENES = [('hook', 's01', 's01'), ('the1987Sale', 's02', 's04'), ('cabinSpree', 's05', 's07'),
          ('analogy', 's08', 's08'), ('theBill', 's09', 's10'), ('ambush', 's11', 's11'), ('closer', 's12', 's12')]
SHOTS = {  # id: (set, light, picture)
    's01': ('cabin', 'vipGold', 'HOOK: fast 45 deg whip-zoom to the golden AAirpass, boarding passes bursting around Steve in first class'),
    's02': ('airlineHQ1987', 'vipGold', 'bank reskinned as 1987 airline HQ: BANNED stamp, 1987 card, empty cash drawer'),
    's03': ('airlineHQ1987', 'vipGold', 'executive slides the golden pass across the desk; LIFETIME / UNLIMITED, AAirpass reveal'),
    's04': ('airlineCounter', 'vipGold', 'Steve at the counter: $250,000 pass, then a second companion pass tagged $150,000'),
    's05': ('cabin', 'vipGold', 'cabin as a personal ride-hail, Paris in the window; HIDDEN BLUE CAT on the window ledge'),
    's06': ('cabin', 'vipGold', 'one sandwich in Ontario; Steve waves a random stranger into a first-class seat'),
    's07': ('gateCounter', 'vipGold', 'gate counter: free seats handed out; the pass gets punched like a bus pass'),
    's08': ('fxBuffet', 'buffetGold', 'ANALOGY CUTAWAY: buffet conveyor belt, a guy in a bed parked beside the shrimp'),
    's09': ('cabin', 'corpBlue', 'LIGHT SNAP to cold fluorescent blue: mileage odometer to 10,000,000'),
    's10': ('airlineHQ1987', 'corpBlue', 'HQ war room: $21,000,000 board, calendar flips to 2008, executives realize'),
    's11': ('gateCounter', 'corpBlue', 'golden goose on the ledger; executives ambush Steve at the gate, pass stamped VOID'),
    's12': ('gateCounter', 'corpBlue', 'closer: UNLIMITED circled on the contract; Steve, still holding the voided pass, smirks'),
}
assert list(SHOTS) == ids

key = lambda s: re.sub(r'[^a-z0-9-]', '', s.lower())
def frame(word, shot):
    """frame of the first occurrence of `word` at or after the start of `shot`, inside that shot"""
    f = next(round(w['s'] * 30) for w in W if key(w['w']) == key(word) and round(w['s'] * 30) >= start[shot])
    k = ids.index(shot); assert f < (start[ids[k + 1]] if k + 1 < len(ids) else end), (word, shot, f)
    return f

CUE_WORDS = [  # (name, word, shot)
    ('hookWhipZoom', 'paid', 's01'), ('goldenPassLand', 'airline', 's01'), ('boardingPassBurst', 'two', 's01'), ('hookSettle', 'then', 's01'),
    ('bannedStamp', 'banned', 's02'), ('year1987', '1987,', 's02'), ('cashDrawerEmpty', 'cash,', 's02'),
    ('unlimitedStamp', 'unlimited', 's03'), ('aairpassReveal', 'AAirpass.', 's03'),
    ('companionPass', 'companion', 's04'), ('companionPrice', 'hundred', 's04'),
    ('skyUber', 'Uber.', 's05'), ('parisWindow', 'Paris', 's05'),
    ('sandwich', 'sandwich,', 's06'), ('freeSeats', 'free', 's06'),
    ('perk', 'perk;', 's07'), ('busPass', 'bus', 's07'),
    ('analogyIn', 'It', 's08'), ('buffetBelt', 'buffet', 's08'), ('bedRollsIn', 'bed', 's08'), ('shrimp', 'shrimp.', 's08'),
    ('lightSnapBlue', 'Over', 's09'), ('tenMillionMiles', 'ten', 's09'), ('costCounter', 'cost', 's09'),
    ('bill21M', 'twenty-one', 's10'), ('year2008', '2008,', 's10'),
    ('goldenGoose', 'golden', 's11'), ('ambush', 'ambushed', 's11'), ('passVoided', 'terminated', 's11'),
    ('neverWrite', 'Never', 's12'), ('unlimitedCircle', 'unlimited', 's12'), ('smirk', 'believes', 's12'),
]
CUES = {n: (frame(w, s), w) for n, w, s in CUE_WORDS}
assert W[0]['s'] * 30 > 1, 'a caption would be up on the thumbnail frame'
for k, i in enumerate(ids):
    sec = ((start[ids[k + 1]] if k + 1 < len(ids) else end) - start[i]) / 30
    assert 3.5 <= sec <= 5.0, (i, sec)
assert CUES['analogyIn'][0] == start['s08'] and CUES['lightSnapBlue'][0] == start['s09']

J = lambda o: json.dumps(o, ensure_ascii=False)
out = ['', '// Added by tools/build_timeline.py. Frames @30fps; `to` is exclusive.', f'export const DURATION_FRAMES = {end};',
       '// Frame 0 only: dedicated Shorts thumbnail, drawn over s01. No caption (word 0 starts after frame 1).',
       "export const THUMBNAIL = {frame: 0, durationFrames: 1, captions: false, set: 'cabin', headline: '10,000 FLIGHTS', stamp: 'BANNED', "
       "picture: 'Steve grinning in a first-class seat, huge golden AAirpass in front, boarding passes frozen mid-burst'} as const;",
       'export const SHOTS: {id: string; from: number; to: number; set: string; light: string; picture: string}[] = [']
for k, i in enumerate(ids):
    to = start[ids[k + 1]] if k + 1 < len(ids) else end
    s, l, p = SHOTS[i]
    out.append(f'  {{id: {J(i)}, from: {start[i]}, to: {to}, set: {J(s)}, light: {J(l)}, picture: {J(p)}}},')
    print(i, start[i], to, f'{(to - start[i]) / 30:.2f}s', s)
out.append('];')
out.append('export const SCENES: {id: string; from: number; to: number; shots: [string, string]}[] = [')
for name, a, b in SCENES:
    k = ids.index(b); to = start[ids[k + 1]] if k + 1 < len(ids) else end
    out.append(f'  {{id: {J(name)}, from: {start[a]}, to: {to}, shots: [{J(a)}, {J(b)}]}},')
out.append('];')
out.append('export const CUES = {')
for name, (f, word) in CUES.items():
    out.append(f'  {name}: {f}, // "{word}" {f / 30:.2f} s'); print(name, f, word)
out.append('} as const;')
out.append("export const HOOK = {from: 1, to: CUES.hookSettle, move: 'whipZoom', angleDeg: 45, target: 'goldenAAirpass', fx: 'boardingPassBurst'} as const;")
out.append("export const LIGHT_SHIFT = {frame: CUES.lightSnapBlue, from: 'vipGold', to: 'corpBlue', style: 'snap'} as const;")
out.append("export const BLUE_CAT = {color: '#0A1128', rim: true, shot: 's05', from: SHOT_START.s05, to: SHOT_START.s06, where: 'first-class window ledge / armrest'} as const;")
out.append("export const ANALOGY = {shot: 's08', from: CUES.analogyIn, to: CUES.lightSnapBlue, fx: ['buffetConveyorBelt', 'bedBesideShrimp']} as const;")
open('src/timeline.ts', 'w', encoding='utf-8').write(src + '\n'.join(out) + '\n')
print('duration frames', end)
