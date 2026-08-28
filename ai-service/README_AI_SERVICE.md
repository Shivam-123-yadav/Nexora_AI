# Nexora AI — FastAPI AI Engine (Part 2)

Multi-provider AI orchestration engine. Owns model routing, provider
integrations (12 LLMs, 7 image, 6 audio, 6 video, 4 search, 5 embeddings),
the 8-agent runtime, the AI Council, RAG over uploaded documents, and
short-term conversation memory. **Not exposed to the frontend directly** —
the Django backend (Part 1) calls it internally over HTTP using a shared
secret (`INTERNAL_API_KEY` / `AI_SERVICE_API_KEY`).

## Quick start

```bash
cd ai-service
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # then add your provider API keys

uvicorn app.main:app --reload --port 8001
```

Docs: `http://localhost:8001/docs` (only in `DEBUG=True`)
Health check: `http://localhost:8001/health`

Set `INTERNAL_API_KEY` here to the **same value** as `AI_SERVICE_API_KEY`
in `backend/.env` — every route except `/health` requires
`Authorization: Bearer <INTERNAL_API_KEY>`.

## How a request flows

```
Frontend -> Django (/api/chats/{id}/messages)
         -> apps.conversations.services.request_ai_reply()
         -> POST ai-service /api/v1/chat  {thread_id, message}
         -> app.orchestrator.orchestrator.run()
              1. task_analyzer  — classify task type + complexity
              2. planner        — break complex goals into steps
              3. task_executor  — run the matched specialist agent
                                   (app.agents.manager) or a plain
                                   routed chat turn (app.router)
              4. validator      — reject empty/garbage output
              5. critic         — self-critique pass (complex tasks)
              6. synthesizer    — fold critique into a final answer
         <- {reply, task_type, complexity, agent_used, plan, critique}
```

Model/provider selection itself goes through `app/router/`:
`model_router.py` picks provider+model for the task's complexity,
`provider_router.py` walks a fallback chain (`fallback.py`) skipping
unhealthy providers (`health.py`), and `cost_optimizer.py` prefers the
cheapest adequate option when nothing is pinned.

For high-stakes tasks, `app/council/council.py` can ask several LLMs the
same question in parallel and have a judge model pick the best answer —
this backs the "AI Council on complex tasks" Pro/Team plan feature.

## Adding a new provider

1. Implement the relevant `Base*Provider` interface from
   `app/providers/base/` in a new file under `providers/llm|image|audio|video`
   (or `app/search/`, `app/embeddings/` for those categories).
2. Register it in `app/providers/registry.py`.
3. Add it to the relevant fallback chain in `app/router/fallback.py` if it
   should be tried automatically.
4. Add its API key to `Settings` in `app/core/config.py` and `.env.example`.

## Running tests

```bash
pytest
```

## Notes

* All routes are versioned under `/api/v1/` (see `app/main.py`).
* `app/tools/code_executor.py` runs snippets in a subprocess with a
  timeout as a **baseline** safeguard only — swap in a locked-down
  container/microVM sandbox before handling untrusted code in production.
* `app/rag/retrieval.py` uses an in-memory vector index for simplicity;
  swap in pgvector/Pinecone/Qdrant for persistence across restarts.
* `app/services/usage_service.py` posts usage back to the Django
  backend's `ai_usage` app — update the URL/auth once the calling
  request's end-user identity is threaded through from Django.
