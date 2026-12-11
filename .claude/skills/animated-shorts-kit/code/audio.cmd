@echo off
rem audio.cmd <video_id> [--rate +11%] [--pitch +0Hz] [--voice ryan|christopher] [--name public-voice-name] [--from tts|words|timeline|lipsync|mix] [--dry-run]
rem TTS -> silence trim -> Whisper words.json -> timeline.ts -> mouth.ts (Rhubarb lip sync) -> cue-driven mix + loudness report + voiceover\ID\ID.srt (YouTube Studio captions). Run from code\.
setlocal
rem temp files on D: (C: is tight)
set "TEMP=D:\youtube-shorts\.tmp"
set "TMP=D:\youtube-shorts\.tmp"
if not exist "%TEMP%" mkdir "%TEMP%"
set PYTHONUTF8=1
python "%~dp0src\engine\tools\audio.py" %*
exit /b %ERRORLEVEL%
