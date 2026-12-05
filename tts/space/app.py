"""Slangwise voice service as a free Hugging Face Space (Gradio SDK, CPU basic).

Serves the same API the backend uses locally (backed by ../server.py, uploaded next to this file):
  POST /tts  {"text": "...", "lang": "tgl"|"ceb"|...}  -> audio/wav   (header X-TTS-Token when TTS_TOKEN is set)
  GET  /health                                         -> {"ok": true}
plus a small test page at / for trying voices in the browser.
"""
import os

import gradio as gr
import uvicorn
from fastapi import FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse, Response

import server  # synth() and the MMS model list

TOKEN = os.environ.get("TTS_TOKEN", "")
app = FastAPI()


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/tts")
async def tts(request: Request):
    if TOKEN and request.headers.get("X-TTS-Token") != TOKEN:
        return JSONResponse({"message": "invalid or missing X-TTS-Token"}, status_code=401)
    try:
        body = await request.json()
    except Exception:
        body = {}
    text, lang = str(body.get("text", ""))[:400], body.get("lang", "tgl")
    if not text.strip() or lang not in server.MODELS:
        return JSONResponse({"message": "text and a supported lang are required"}, status_code=400)
    try:
        audio = await run_in_threadpool(server.synth, text, lang)  # model inference blocks: keep it off the event loop
    except Exception as e:  # keep the service up
        return JSONResponse({"message": str(e)[:200]}, status_code=500)
    return Response(audio, media_type="audio/wav")


def try_voice(text, lang):
    path = "/tmp/slangwise-test.wav"
    with open(path, "wb") as f:
        f.write(server.synth(text[:200], lang))
    return path


demo = gr.Interface(
    fn=try_voice,
    inputs=[gr.Textbox(label="Text", value="Kumain ka na ba? Tara, kain tayo."), gr.Dropdown(list(server.MODELS), value="tgl", label="Language")],
    outputs=gr.Audio(label="Voice", type="filepath"),
    title="Slangwise TTS",
    description="Filipino voices (Meta MMS-TTS, CC-BY-NC 4.0). The app calls POST /tts.",
    flagging_mode="never",
)
app = gr.mount_gradio_app(app, demo, path="/")

if __name__ == "__main__":
    import threading

    server.load("tgl")  # warm up the main voice before taking traffic
    threading.Thread(target=server.load, args=("ceb",), daemon=True).start()  # Bisaya loads in the background
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", "7860")))
