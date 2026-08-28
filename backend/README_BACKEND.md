# Nexora AI — Django Backend (Part 1)

Django + DRF service handling: Users/Auth, Organizations, Projects, Chat
history, Documents metadata, Agents/Workflows metadata, Billing, Credits,
Subscriptions, AI usage analytics, Notifications, Audit, Admin & the
primary Postgres database. The actual AI execution (orchestrator, model
routing, providers, RAG, agents runtime) lives in the separate FastAPI
`ai-service` (Part 2), which this backend calls over HTTP
(`AI_SERVICE_BASE_URL`, see apps/conversations/services.py,
apps/documents/services.py, apps/agents/services.py).

## Quick start

```bash
cd backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # then edit values

# Development uses SQLite out of the box (see config/settings/development.py)
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

API root: `http://localhost:8000/api/` · Admin: `http://localhost:8000/admin/`

Frontend expects `VITE_API_BASE_URL=http://localhost:8000/api` (default `/api`
in `frontend/src/services/api.ts`), and calls e.g. `/auth/login`, `/chats`,
`/documents`, `/agents`, `/billing/balance` — all wired up here.

## Switching to Postgres

Comment out the SQLite override block in `config/settings/development.py`
(it falls back to the Postgres config already defined in `base.py`), then
set `DB_*` values in `.env` and run `python manage.py migrate` again.

## Background workers (Celery)

Document processing (`apps/documents/tasks.py`) and workflow execution
(`apps/workflows/tasks.py`) run via Celery:

```bash
celery -A config worker -l info
celery -A config beat -l info   # if using scheduled tasks via django-celery-beat
```

## Running tests

```bash
python manage.py test            # Django's own runner (apps/*/tests.py + tests/)
pytest                           # or via pytest-django (see pytest.ini)
```

## App responsibilities (matches the agreed Django/FastAPI split)

| App | Responsibility |
|---|---|
| `users` | Custom email-based User model, plan/credits fields, profile directory |
| `authentication` | Register / login / logout / me (JWT via SimpleJWT) |
| `organizations` | Teams, memberships, roles |
| `projects` | Project tracking (matches frontend `ProjectSummary`) |
| `conversations` | Chat threads & messages, delegates generation to ai-service |
| `documents` | Upload, metadata, status, delegates Q&A to ai-service RAG |
| `agents` | Agent directory (8 seeded defaults) + custom org agents, delegates `run` to ai-service |
| `workflows` | Saved multi-step agent workflows + async runs (Celery) |
| `billing` | Plans, balance, transactions, plan changes, payment webhook |
| `subscriptions` | Recurring subscription state behind a plan |
| `credits` | Append-only internal credit ledger (spend/refill) |
| `ai_usage` | Per-call usage logs + cost analytics |
| `notifications` | In-app notifications |
| `audit` | Immutable security/action audit trail |

## Notes

* All endpoints are namespaced under `/api/` (see `config/urls.py`).
* DRF auth is JWT (`Authorization: Bearer <token>`) via
  `djangorestframework-simplejwt`; `/api/auth/login` and `/api/auth/register`
  return `{ user, token, refresh }` to match `frontend/src/services/auth.ts`.
* Every serializer that faces the frontend uses the exact camelCase field
  names from `frontend/src/types/index.ts` (e.g. `creditLimit`, `avatarColor`,
  `tasksDone`, `updatedAt`) so no field-mapping is needed on the frontend.
* `common/` holds cross-app building blocks: pagination, permissions,
  a consistent DRF exception envelope, middleware, validators and constants.
