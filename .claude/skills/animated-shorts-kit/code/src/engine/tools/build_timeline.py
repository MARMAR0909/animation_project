"""Step 3: words.json + script.txt -> src/videos/<id>/timeline.ts.
Runs the kit's timeline.py on the marker-free script (voice/sfx markers stripped), adds `SFX_CUES` (one per {sfx=..} marker, time = that
word's start + at) and keeps the Noxbit cue block (everything from "// ---- Noxbit retention slots" on) from the existing timeline.ts,
or from _template when the video has none. mix.py reads this file, so SFX/light-shift timing is never mirrored by hand.
usage: python build_timeline.py <video_id>"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _audio_common import *

MARK = '// ---- Noxbit retention slots'


def clamp_cues(tail, shots, end_frame):
    """Cue block refs to shots the script does not have (template: s14/s16) -> nearest real shot; a missing `to:` -> end of video.
    `shots` = script order. Refs to existing shots (hand edits) are left alone. -> (tail, [changes])"""
    done = []
    def near(n): return shots[min(max(int(n[1:]), 1), len(shots)) - 1]
    def sub(m):
        pre, name = m.group(1) or '', m.group(2)
        if name in shots: return m.group(0)
        new = str(end_frame) if pre else 'SHOT_START.' + near(name)
        done.append(f'{name} -> {new}'); return pre + new
    def quoted(m):
        if m.group(1) in shots: return m.group(0)
        done.append(f"'{m.group(1)}' -> '{near(m.group(1))}'"); return f"'{near(m.group(1))}'"
    tail = re.sub(r'(\bto: )?SHOT_START\.(s\d+)\b', sub, tail)
    tail = re.sub(r"'(s\d+)'", quoted, tail)
    tail = re.sub(r"shots: \[([^\]]*)\]", lambda m: 'shots: [' + ', '.join(dict.fromkeys(x.strip() for x in m.group(1).split(',') if x.strip())) + ']', tail)
    return tail, done


def run(vid):
    P = paths(vid)
    S = parse_script(P['script'])
    W = json.load(open(P['words'], encoding='utf-8'))
    assert len(W) == len(S['toks']), f'words.json has {len(W)} words, script has {len(S["toks"])}'
    gen = os.path.join(P['work'], 'timeline_gen.ts')
    subprocess.run([sys.executable, os.path.join(HERE, 'timeline.py'), os.path.join(P['work'], 'script_clean.txt'), P['words'], P['voice'], gen],
                   check=True, env={**os.environ, 'PYTHONUTF8': '1'}, capture_output=True)
    head = open(gen, encoding='utf-8').read()
    cues = [{'sfx': c['sfx'], 't': round(W[c['tok']]['s'] + c['at'], 3), 'frame': max(0, round((W[c['tok']]['s'] + c['at']) * FPS)),
             'gain': c['gain'], 'word': W[c['tok']]['w']} for c in S['cues']]
    old = open(P['timeline'], encoding='utf-8').read() if os.path.exists(P['timeline']) else ''
    if MARK not in old:
        old = open(os.path.join(CODE, 'src', 'videos', '_template', 'timeline.ts'), encoding='utf-8').read()
    tail = old[old.index(MARK):]
    if S['shots']:
        tail, clamped = clamp_cues(tail, [S['shots'][i] for i in sorted(S['shots'])], int(re.search(r'OLD_TOTAL = (\d+)', head).group(1)))
        if clamped: print('  warning: cue block clamped to the script\'s shots (retime by hand): ' + ', '.join(dict.fromkeys(clamped)))
    sfx = ('// SFX cues from script.txt {sfx=..} markers (mix.py reads these; frames @30fps, t in seconds)\n'
           'export const SFX_CUES: {sfx: string; t: number; frame: number; gain: number; word: string}[] = ' + json.dumps(cues, ensure_ascii=False) + ';\n\n')
    open(P['timeline'], 'w', encoding='utf-8').write(head + sfx + tail)
    print(f'timeline.ts: {len(W)} words, {len(S["shots"])} shots, {len(cues)} sfx cues, cue block kept')
    return P


if __name__ == '__main__':
    run(sys.argv[1])
