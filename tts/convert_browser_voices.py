"""Converts Meta's MMS-TTS Filipino voices into browser voices for the frontend (Transformers.js).

The result goes to frontend/public/voices/<language>/ and is served by the static site, so the
Filipino voice runs on the learner's own device: no server, no Python, nothing extra to host.

Run once (only needed again to add a language or refresh a voice):
    tts/.venv/Scripts/pip install "optimum[exporters]" optimum-onnx onnx onnxruntime
    tts/.venv/Scripts/python tts/convert_browser_voices.py

Each voice: ~33 MB (8-bit). Voices are CC-BY-NC 4.0 (Meta MMS): non-commercial use only.
"""
import json
import logging
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "frontend", "public", "voices")
VOICES = {"tgl": "facebook/mms-tts-tgl", "ceb": "facebook/mms-tts-ceb"}


def fold_weight_norm(model):
    """Bake weight-norm into plain weights so more layers can be 8-bit quantized."""
    import torch
    from torch.nn.utils import parametrize

    for mod in model.modules():
        if parametrize.is_parametrized(mod):
            for p in list(mod.parametrizations.keys()):
                parametrize.remove_parametrizations(mod, p, leave_parametrized=True)
        elif hasattr(mod, "weight_g"):
            torch.nn.utils.remove_weight_norm(mod)


def export_onnx(repo, work):
    from optimum.exporters.onnx import onnx_export_from_model
    from transformers import AutoTokenizer, VitsModel

    folded = os.path.join(work, "tokenizer")
    AutoTokenizer.from_pretrained(repo).save_pretrained(folded)
    model = VitsModel.from_pretrained(repo).eval()
    fold_weight_norm(model)
    onnx_dir = os.path.join(work, "onnx")
    # export straight from memory: saving and reloading the folded model re-adds weight norm with
    # random weights (the result is all-NaN audio).
    # validation is skipped on purpose: VITS draws random noise, so every run's audio length differs slightly
    onnx_export_from_model(model, output=onnx_dir, task="text-to-audio", do_validation=False)
    return folded, onnx_dir


def quantize(src, dst):
    """8-bit weights, except convolutions whose weights are computed at runtime (they can't be quantized)."""
    import onnx
    from onnxruntime.quantization import QuantType, quantize_dynamic

    graph = onnx.load(src).graph
    inits = {i.name for i in graph.initializer}
    skip = [n.name for n in graph.node if n.op_type in ("Conv", "ConvTranspose") and n.input[1] not in inits]
    quantize_dynamic(src, dst, weight_type=QuantType.QUInt8, nodes_to_exclude=skip)


def tokenizer_json(folded):
    """Transformers.js needs tokenizer.json, which transformers doesn't write for VITS: build it like Xenova/mms-tts-*."""
    vocab = json.load(open(os.path.join(folded, "vocab.json"), encoding="utf8"))
    config = json.load(open(os.path.join(folded, "tokenizer_config.json"), encoding="utf8"))
    pad = next(k for k, v in vocab.items() if v == 0)  # MMS inserts the id-0 symbol as the blank between letters
    unk_id = next(int(i) for i, t in config["added_tokens_decoder"].items() if t["content"] == "<unk>")
    allowed = "".join(re.escape(c) if c in "\\]^-[" else c for c in vocab)
    return {
        "version": "1.0", "truncation": None, "padding": None,
        "added_tokens": [{"id": unk_id, "content": "<unk>", "single_word": False, "lstrip": False, "rstrip": False, "normalized": False, "special": True}],
        "normalizer": {"type": "Sequence", "normalizers": [
            {"type": "Lowercase"},
            {"type": "Replace", "pattern": {"Regex": f"[^{allowed}]"}, "content": ""},
            {"type": "Strip", "strip_left": True, "strip_right": True},
            {"type": "Replace", "pattern": {"Regex": "(?=.)|(?<!^)$"}, "content": pad},
        ]},
        "pre_tokenizer": {"type": "Split", "pattern": {"Regex": ""}, "behavior": "Isolated", "invert": False},
        "post_processor": None, "decoder": None,
        "model": {"vocab": vocab},
    }


def convert(lang, repo):
    dest = os.path.join(OUT, lang)
    with tempfile.TemporaryDirectory() as work:
        print(f"[{lang}] exporting {repo} ...")
        folded, onnx_dir = export_onnx(repo, work)
        os.makedirs(os.path.join(dest, "onnx"), exist_ok=True)
        print(f"[{lang}] quantizing ...")
        quantize(os.path.join(onnx_dir, "model.onnx"), os.path.join(dest, "onnx", "model_quantized.onnx"))
        shutil.copy(os.path.join(onnx_dir, "config.json"), os.path.join(dest, "config.json"))
        cfg = json.load(open(os.path.join(folded, "tokenizer_config.json"), encoding="utf8"))
        cfg["model_max_length"] = 4096  # the exported value is a 31-digit number that JSON readers choke on
        json.dump(cfg, open(os.path.join(dest, "tokenizer_config.json"), "w", encoding="utf8"), ensure_ascii=False, indent=2)
        json.dump(tokenizer_json(folded), open(os.path.join(dest, "tokenizer.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    size = os.path.getsize(os.path.join(dest, "onnx", "model_quantized.onnx")) / 1e6
    print(f"[{lang}] done: {dest} ({size:.1f} MB)")


if __name__ == "__main__":
    logging.disable(logging.WARNING)  # the quantizer prints hundreds of harmless shape warnings
    for lang in sys.argv[1:] or VOICES:
        convert(lang, VOICES[lang])
