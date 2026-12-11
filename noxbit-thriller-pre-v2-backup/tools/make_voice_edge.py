"""Text file -> edge-tts voiceover in public/voice/ -> Whisper word timestamps (tools/transcribe.py).

  python tools/make_voice_edge.py public/voice/case-001.txt
  python tools/make_voice_edge.py story.txt --name case-002

Thriller house voice: Ryan (en-GB-RyanNeural) at +5%. Override with --voice / --rate=+3%.
Outputs public/voice/<name>.wav and public/voice/<name>.words.json (kit format: word/start/end).
[s01] shot markers and {...} notes in the text file are removed, not spoken."""
import argparse
import asyncio
import os
import re
import shutil
import ssl
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent                  # noxbit-thriller/
TRANSCRIBE = ROOT / 'tools' / 'transcribe.py'
REMOTION_FF = ROOT / 'node_modules' / '@remotion' / 'compositor-win32-x64-msvc' / 'ffmpeg.exe'
VOICES = {'ryan': 'en-GB-RyanNeural', 'christopher': 'en-US-ChristopherNeural', 'andrew': 'en-US-AndrewNeural'}


def read_text(path):
    text = path.read_text(encoding='utf-8-sig')
    text = re.sub(r'\{[^}]*\}|\[\w+\]', ' ', text)
    return ' '.join(text.split())


async def synth(text, voice, rate, mp3):
    original = ssl.create_default_context
    ssl.create_default_context = lambda *a, **k: original()    # system trust store (HTTPS-scanning AVs); verification stays on
    import edge_tts
    await edge_tts.Communicate(text, voice, rate=rate).save(str(mp3))


def find_ffmpeg():
    exe = shutil.which('ffmpeg') or (str(REMOTION_FF) if REMOTION_FF.exists() else None)
    if not exe:
        sys.exit('ffmpeg not found (install it, or run npm install)')
    return exe


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('textfile', type=Path)
    ap.add_argument('--voice', default='ryan', help='ryan (default), christopher, andrew, or any full edge-tts voice name')
    ap.add_argument('--rate', default='+5%', help='default +5%%; write negative values as --rate=-3%%')
    ap.add_argument('--name', help='output file name without extension (default: text file name)')
    ap.add_argument('--out-dir', type=Path, default=ROOT / 'public' / 'voice')
    ap.add_argument('--model', default='base.en', help='Whisper model')
    a = ap.parse_args()

    if not a.textfile.is_file():
        sys.exit(f'text file not found: {a.textfile}')
    text = read_text(a.textfile)
    if not text:
        sys.exit(f'nothing to speak in {a.textfile}')
    ffmpeg = find_ffmpeg()

    voice = VOICES.get(a.voice.lower(), a.voice)
    name = a.name or a.textfile.stem
    a.out_dir.mkdir(parents=True, exist_ok=True)
    audio = a.out_dir / f'{name}.wav'
    words = a.out_dir / f'{name}.words.json'
    words.unlink(missing_ok=True)                              # never leave old timings beside new audio
    mp3 = a.out_dir / f'{name}.tts.mp3'

    print(f'edge-tts: {voice} at {a.rate}, {len(text.split())} words')
    asyncio.run(synth(text, voice, a.rate, mp3))
    subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-i', str(mp3), '-ar', '48000', '-c:a', 'pcm_s16le', str(audio)], check=True)
    mp3.unlink()
    print(f'audio: {audio}')

    # Whisper calls "ffmpeg" by name, so its folder has to be on PATH
    env = {**os.environ, 'PYTHONUTF8': '1', 'PATH': str(Path(ffmpeg).parent) + os.pathsep + os.environ.get('PATH', '')}
    r = subprocess.run([sys.executable, str(TRANSCRIBE), str(audio), str(words), '--model', a.model, '--script', str(a.textfile)], env=env)
    if r.returncode:
        sys.exit(f'transcribe.py failed (exit {r.returncode}); the audio was saved, the timestamps were not')
    print(f'words: {words}')


if __name__ == '__main__':
    main()
