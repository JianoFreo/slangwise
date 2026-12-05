"""Local Filipino text-to-speech (Meta MMS-TTS, trained on native speakers). Runs offline.
   pip install -r tts/requirements.txt  then  python tts/server.py   -> http://localhost:5100
   POST /tts {"text": "...", "lang": "tgl"|"ceb"|"ilo"|"hil"|"pam"|"war"|"bik"} -> audio/wav
   Note: MMS models are CC-BY-NC 4.0 (fine for a hackathon/demo, not for commercial use).
   Env: HOST/PORT (default 127.0.0.1:5100; a Hugging Face Space uses 0.0.0.0:7860),
        TTS_TOKEN (optional shared secret: POST /tts then requires header X-TTS-Token)."""
import io, json, os, re, wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import numpy as np
import torch
from transformers import AutoTokenizer, VitsModel

MODELS = {"tgl": "facebook/mms-tts-tgl", "ceb": "facebook/mms-tts-ceb", "ilo": "facebook/mms-tts-ilo",
          "hil": "facebook/mms-tts-hil", "pam": "facebook/mms-tts-pam", "war": "facebook/mms-tts-war", "bik": "facebook/mms-tts-bcl"}
_cache = {}
HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "5100"))
TOKEN = os.environ.get("TTS_TOKEN", "")
device = "cuda" if torch.cuda.is_available() else "cpu"

def load(lang):
    if lang not in _cache:
        name = MODELS[lang]
        _cache[lang] = (AutoTokenizer.from_pretrained(name), VitsModel.from_pretrained(name).to(device).eval())
    return _cache[lang]

def synth(text, lang):
    tok, model = load(lang)
    # MMS was trained on lowercase text without emoji/symbols
    clean = re.sub(r"[^\w\s.,!?'-]", " ", text.lower()).strip() or "."
    with torch.no_grad():
        audio = model(**tok(clean, return_tensors="pt").to(device)).waveform[0].cpu().numpy()
    pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(model.config.sampling_rate); w.writeframes(pcm.tobytes())
    return buf.getvalue()

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self._send(200, b'{"ok":true}', "application/json")
    def do_POST(self):
        if TOKEN and self.headers.get("X-TTS-Token") != TOKEN:
            return self._send(401, b'{"message":"invalid or missing X-TTS-Token"}', "application/json")
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            text, lang = str(body.get("text", ""))[:400], body.get("lang", "tgl")
            if not text.strip() or lang not in MODELS:
                return self._send(400, b'{"message":"text and a supported lang are required"}', "application/json")
            self._send(200, synth(text, lang), "audio/wav")
        except Exception as e:  # keep the service up
            self._send(500, json.dumps({"message": str(e)[:200]}).encode(), "application/json")
    def _send(self, code, data, ctype):
        self.send_response(code); self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(data)))
        self.end_headers(); self.wfile.write(data)
    def log_message(self, *a): pass

if __name__ == "__main__":
    load("tgl")  # warm up the main voice
    print(f"Slangwise TTS on http://{HOST}:{PORT} ({device}){' with token' if TOKEN else ''}")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
