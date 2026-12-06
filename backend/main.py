"""FastAPI backend: a streaming /ask endpoint backed by OpenAI."""

import os
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from openai import AsyncOpenAI
from pydantic import BaseModel, Field

# Read OPENAI_API_KEY (and optional settings) from backend/.env.
# override=True means edits to .env win over values loaded earlier.
load_dotenv(override=True)

DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
PLACEHOLDER_KEY = "paste-your-key-here"

app = FastAPI(title="Week 1 Chat API")

# Allow the Next.js app (a different port = a different "origin") to call us.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN],
    allow_methods=["*"],
    allow_headers=["*"],
)


class Message(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str


class AskRequest(BaseModel):
    # The whole conversation so far, so the model remembers context.
    messages: list[Message] = Field(min_length=1)
    model: str | None = None


def get_client() -> AsyncOpenAI:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key or api_key == PLACEHOLDER_KEY:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY is missing. Add it to backend/.env and restart the server.",
        )
    return AsyncOpenAI(api_key=api_key)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/ask")
async def ask(body: AskRequest):
    """Stream the model's reply back as plain text, chunk by chunk."""
    client = get_client()
    model = body.model or DEFAULT_MODEL

    try:
        stream = await client.chat.completions.create(
            model=model,
            messages=[m.model_dump() for m in body.messages],
            stream=True,
        )
    except Exception as e:
        # Fails before any text is sent (bad key, no credits, bad model...).
        raise HTTPException(status_code=502, detail=f"OpenAI request failed: {e}")

    async def token_stream():
        try:
            async for chunk in stream:
                if chunk.choices and chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
        except Exception as e:
            yield f"\n\n[Error while streaming: {e}]"

    return StreamingResponse(
        token_stream(),
        media_type="text/plain; charset=utf-8",
        headers={"X-Model": model, "Cache-Control": "no-cache"},
    )
