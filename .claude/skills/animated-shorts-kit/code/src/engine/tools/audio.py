"""One entry point for a Short's audio:  audio.cmd <video_id> [--rate +11%] [--pitch +0Hz] [--voice V] [--model base.en]
                                                          [--from tts|words|timeline|mix] [--dry-run]
tts (edge-tts takes, silence-trim, stitch, loudnorm) -> words (Whisper -> words.json) -> timeline (timeline.ts + SFX_CUES) -> lipsync (Rhubarb -> mouth.ts) -> mix (bed + loudness report) -> always writes voiceover/<id>/<id>.srt.
--dry-run parses script.txt, checks rates/cues/tools/SFX library and prints the plan; it writes nothing and makes no network call."""
import argparse, json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _audio_common import *

STEPS = ['tts', 'words', 'timeline', 'lipsync', 'mix']


def patch_audio(P):
    """point AUDIO in set.tsx at this video's voice/bed when it is still null"""
    s = open(P['set'], encoding='utf-8').read()
    n = re.sub(r"(export const AUDIO[^=\r\n]*=\s*)\{[^}]*\}", lambda m: f"{m.group(1)}{{voice: '{P['id']}/voice.wav', bed: '{P['id']}/bed.wav'}}", s, count=1) if re.search(r'AUDIO[^=\r\n]*=\s*\{\s*voice:\s*null', s) else s
    if n != s:
        open(P['set'], 'w', encoding='utf-8').write(n); print('set.tsx: AUDIO now points at the new voice/bed')


def export_voice(P, name):
    """copy of the finished voice + word times in public/voice/ ({"words": [{word, start, end}]}); the kit keeps reading words.json"""
    out = os.path.join(CODE, 'public', 'voice'); os.makedirs(out, exist_ok=True)
    wav, js = os.path.join(out, name + '.wav'), os.path.join(out, name + '.words.json')
    W = json.load(open(P['words'], encoding='utf-8'))
    shutil.copyfile(P['voice'], wav)
    json.dump({'words': [{'word': w['w'], 'start': w['s'], 'end': w['e']} for w in W]}, open(js, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(f'export: {wav}, {js}')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('id'); ap.add_argument('--rate', default=DEFAULT_RATE); ap.add_argument('--pitch', default=DEFAULT_PITCH)
    ap.add_argument('--voice', default='christopher', help='ryan, christopher, or a full edge-tts voice name'); ap.add_argument('--model', default='base.en')
    ap.add_argument('--name', help='file name in public/voice/ (default: the video id)')
    ap.add_argument('--lead', type=float, default=0.0, help='lab clips: silence before the first word (s)'); ap.add_argument('--length', type=float, default=0.0, help='lab clips: pad the voice to this length (s)')
    ap.add_argument('--from', dest='start', default='tts', choices=STEPS); ap.add_argument('--dry-run', action='store_true')
    argv = sys.argv[1:]
    for i in range(len(argv) - 1, 0, -1):   # "--rate -2%": argparse would read -2% as an option
        if argv[i - 1] in ('--rate', '--pitch'): argv[i - 1:i + 1] = [argv[i - 1] + '=' + argv[i]]
    x = ap.parse_args(argv); P = paths(x.id)
    x.voice = VOICES.get(x.voice.lower(), x.voice)
    if not os.path.exists(P['script']): raise SystemExit(f'{P["script"]} not found')
    S = parse_script(P['script'], x.rate, x.pitch)
    print(f'{x.id}: {len(S["toks"])} words, {len(S["shots"])} shots, {len(S["segs"])} voice takes, {len(S["cues"])} sfx cues, default rate {x.rate}, voice {x.voice}')
    for s in S['segs']: print(f'  take words {s["a"]}-{s["b"] - 1}: rate {s["rate"]} pitch {s["pitch"]}' + (f' voice {s["voice"]}' if s["voice"] else ''))
    if x.dry_run:
        import sfxlib
        man = sfxlib.build(); missing = sorted({c['sfx'] for c in S['cues'] if not os.path.exists(os.path.join(P['sfx'], c['sfx'] + '.wav'))})
        tools = {'ffmpeg(remotion)': os.path.exists(FF)}
        for mod in ('numpy', 'edge_tts', 'whisper'):
            try: __import__(mod); tools[mod] = True
            except ImportError: tools[mod] = False
        import lipsync; print('lipsync:', lipsync.find() or 'Rhubarb not installed (lip sync step will be skipped): python src/engine/tools/lipsync.py --install')
        print('tools:', tools, '| sfx library:', ', '.join(sorted(man)), '| missing cues:', missing or 'none')
        if missing or not all(tools.values()): raise SystemExit('dry run: NOT ready')
        print('dry run OK (nothing written)'); return
    for step in STEPS[STEPS.index(x.start):]:
        print(f'== {step}')
        if step == 'tts': import tts; tts.run(x.id, x.rate, x.pitch, x.voice, x.lead, x.length)
        elif step == 'words': import words; words.run(x.id, x.model)
        elif step == 'timeline': import build_timeline; build_timeline.run(x.id)
        elif step == 'lipsync': import lipsync; lipsync.run(x.id)   # STUDIO V5: mouth.ts from the voice (skips if Rhubarb is missing)
        else: import mix; mix.run(x.id)
    patch_audio(P)
    export_voice(P, x.name or x.id)
    import srt; srt_path = srt.run(x.id)   # YouTube Studio English captions from words.json
    print(f'audio done: {P["voice"]}, {P["bed"]}, {P["words"]}, {P["timeline"]}, {srt_path}; report {P["report_md"]}\nnext: npm.cmd run gates -- {x.id}')


if __name__ == '__main__':
    main()
