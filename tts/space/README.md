---
title: Slangwise TTS
sdk: gradio
app_file: app.py
pinned: false
license: cc-by-nc-4.0
---

# Slangwise TTS

Filipino text-to-speech for Slangwise, using Meta's MMS-TTS voices (Tagalog, Cebuano, and other
Philippine languages that download on first use). The voices are CC-BY-NC 4.0, so non-commercial use only.

- `POST /tts` with `{"text": "...", "lang": "tgl" | "ceb" | "ilo" | "hil" | "pam" | "war" | "bik"}` returns `audio/wav`
- `GET /health` returns `{"ok": true}`
- The page at `/` lets you try the voices in the browser.

Set the `TTS_TOKEN` secret in the Space settings. Requests to `/tts` then need the header `X-TTS-Token: <secret>`.

Upload these files to the Space: `app.py`, `requirements.txt`, `README.md` (all from `tts/space/`) and `server.py` (from `tts/`).
