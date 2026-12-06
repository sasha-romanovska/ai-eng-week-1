# Week 1 Chat

A ChatGPT-style chat app with streaming answers.

- **backend/**: FastAPI. `POST /ask` streams the OpenAI model's reply as it's written.
- **frontend/**: Next.js chat interface with a sidebar, message list and input box.

```
Browser (Next.js, port 3000)  ──POST /ask──►  FastAPI (port 8000)  ──►  OpenAI
                              ◄─ streamed text ─                   ◄─ streamed tokens
```

## One-time setup

Add your OpenAI key to `backend/.env`:

```
OPENAI_API_KEY=sk-...
```

No spaces around `=` and no quotes. `.env` is git-ignored; `.env.example` shows the format.

## Run it (two Terminal windows)

**Window 1: backend**
```bash
cd ~/ai-eng-bootcamp/ai-eng-week-1/backend
source .venv/bin/activate
uvicorn main:app --reload
```

**Window 2: frontend**
```bash
cd ~/ai-eng-bootcamp/ai-eng-week-1/frontend
npm run dev
```

Open http://localhost:3000. Stop either one with Ctrl + C.

## Test the API on its own

```bash
curl -N -X POST http://127.0.0.1:8000/ask \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "Write a haiku about APIs"}]}'
```

`-N` turns off buffering, so you see the words arrive one by one. Interactive docs: http://127.0.0.1:8000/docs

## The /ask endpoint

Request:
```json
{
  "messages": [
    {"role": "user", "content": "Hi!"},
    {"role": "assistant", "content": "Hello! How can I help?"},
    {"role": "user", "content": "What's an API?"}
  ],
  "model": "gpt-4o-mini"
}
```
`messages` is the whole conversation, so the model remembers context. `model` is optional; the default comes from `OPENAI_MODEL` in `backend/.env`.

Response: plain text, streamed in chunks as the model writes it.

## Settings

| File | Variable | Purpose |
|---|---|---|
| `backend/.env` | `OPENAI_API_KEY` | Your OpenAI key (required) |
| `backend/.env` | `OPENAI_MODEL` | Default model (`gpt-4o-mini`) |
| `backend/.env` | `FRONTEND_ORIGIN` | Frontend address allowed to call the API (default `http://localhost:3000`) |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | Where the frontend finds the backend (`http://localhost:8000`) |
