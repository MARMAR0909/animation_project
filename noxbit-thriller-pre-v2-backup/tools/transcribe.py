"""Word timings from a recorded voiceover, for captions and mouth shapes.

    python tools/transcribe.py public/voice/case-001.wav public/voice/case-001.words.json --script public/voice/case-001.txt

Uses openai-whisper (pip install openai-whisper) with word timestamps on CPU;
the first run downloads the model. With --script the recognised words are
swapped for your exact words when the counts match, so captions never show
transcription mistakes. Zero-length words get a minimum duration (60 ms) so
captions and mouths never skip them.

Output: {"words": [{"word", "start", "end"}, ...]} in seconds (kit format).
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path

# Whisper's word timing runs a numba kernel; keep numba off OpenMP (avoids a second libomp next to torch's).
os.environ.setdefault('NUMBA_THREADING_LAYER', 'workqueue')

MIN_DUR = 0.06


def script_words(path):
    text = Path(path).read_text(encoding='utf-8-sig')
    text = re.sub(r'\{[^}]*\}|\[\w+\]', ' ', text)        # [s01] shot markers, {sfx} notes
    text = text.replace('’', "'").replace('‘', "'")
    return re.findall(r'\S+', text)


def fix_durations(words):
    for i, w in enumerate(words):
        if w['end'] - w['start'] < MIN_DUR:
            nxt = words[i + 1]['start'] if i + 1 < len(words) else w['start'] + MIN_DUR
            w['end'] = round(max(w['start'] + MIN_DUR, min(nxt, w['start'] + MIN_DUR)), 3)
    return words


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('audio')
    p.add_argument('out')
    p.add_argument('--model', default='base.en')
    p.add_argument('--script', help='text file with the exact narration')
    a = p.parse_args()
    try:
        import whisper
        whisper.load_model  # another package is also called whisper
    except (ImportError, AttributeError):
        sys.exit('openai-whisper is not installed (pip install openai-whisper)')

    r = whisper.load_model(a.model).transcribe(str(a.audio), word_timestamps=True, language='en', fp16=False)
    words = [{'word': w['word'].strip(), 'start': round(w['start'], 3), 'end': round(w['end'], 3)}
             for seg in r['segments'] for w in seg.get('words', [])]

    if a.script:
        exact = script_words(a.script)
        if len(exact) == len(words):
            for w, e in zip(words, exact):
                w['word'] = e
            print('Replaced recognised words with the script text.')
        else:
            print(f'Word counts differ (heard {len(words)}, script {len(exact)}); kept recognised words. Fix by hand.')

    fix_durations(words)
    Path(a.out).write_text(json.dumps({'words': words}, indent=1, ensure_ascii=False), encoding='utf-8')
    print(f'{len(words)} words -> {a.out}')


if __name__ == '__main__':
    main()
