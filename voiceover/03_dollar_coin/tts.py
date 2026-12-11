"""edge-tts wrapper: use the Windows certificate store (Avast HTTPS scanning). Verification stays ON.
usage: python tts.py <edge-tts arguments>"""
import ssl

_orig = ssl.create_default_context
ssl.create_default_context = lambda *a, **k: _orig()  # drop certifi cafile -> system trust store

from edge_tts.__main__ import main

main()
