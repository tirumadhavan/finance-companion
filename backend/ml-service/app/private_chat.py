"""Loopback-only local intent model. The service never loads a finance database."""

import json
import os
from pathlib import Path
from threading import Lock

import onnxruntime_genai as og
from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field

from app.main import verify_internal_secret

model_path = Path(os.environ["FC_LOCAL_CHAT_MODEL_DIR"]).resolve()
config = og.Config(str(model_path))
config.overlay(json.dumps({
    "model": {"decoder": {"session_options": {
        "intra_op_num_threads": 4,
        "inter_op_num_threads": 1,
    }}}
}))
model = og.Model(config)
tokenizer = og.Tokenizer(model)
generation_lock = Lock()
app = FastAPI(title="Finance Companion private chat", docs_url=None, redoc_url=None, openapi_url=None)


class LookupRequest(BaseModel):
    instructions: str = Field(max_length=4000)
    turn: str = Field(max_length=1800)


@app.get("/health")
def health():
    return {"status": "ready"}


@app.post("/plan", dependencies=[Depends(verify_internal_secret)])
def plan(request: LookupRequest):
    if not generation_lock.acquire(blocking=False):
        raise HTTPException(429, 'The local model is busy.')
    try:
        return generate_lookup(request)
    finally:
        generation_lock.release()


def generate_lookup(request: LookupRequest):
    # ChatML template for the local Qwen instruction model. Decode only newly
    # generated tokens, then validate the resulting plan again in Express.
    turn = request.turn.replace("<|", "< |")
    prompt = (
        f"<|im_start|>system\n{request.instructions}<|im_end|>\n"
        f"<|im_start|>user\n{turn}<|im_end|>\n"
        "<|im_start|>assistant\n"
    )
    ids = tokenizer.encode(prompt)
    params = og.GeneratorParams(model)
    params.set_search_options(max_length=len(ids) + 115, do_sample=False)
    generator = og.Generator(model, params)
    generator.append_tokens(ids)
    stream = tokenizer.create_stream()
    output = ""
    while not generator.is_done():
        generator.generate_next_token()
        output += stream.decode(generator.get_next_tokens()[0])
        start = output.find("{")
        if start != -1 and "}" in output[start:]:
            try:
                result, _ = json.JSONDecoder().raw_decode(output[start:])
                return result
            except json.JSONDecodeError:
                pass
    raise HTTPException(422, "Local model did not produce a structured lookup.")
