# Nexora AI

Nexora AI is a modular, multi-service AI platform designed to bring chat, document intelligence, research, coding, media generation, agents, and workflow automation into one workspace.

The system separates its responsibilities across a React frontend, a Django REST API, and a FastAPI AI orchestration service. This architecture enables provider-independent routing, specialized agents, and independent scaling of each application layer.

<img width="1917" height="975" alt="image" src="https://github.com/user-attachments/assets/1e093397-71c5-4f71-bf21-1d99871bbf6f" />


## Key Features

- AI chat workspace with conversation history
- Document ingestion, retrieval, and question answering
- Research and coding assistance
- Image, audio, and video generation integrations
- Multi-provider model routing and fallback support
- Specialized agent and workflow foundations
- JWT-based authentication
- Projects, organizations, billing, usage, notifications, and audit modules
- REST API documented by Django and FastAPI

<img width="1917" height="965" alt="image" src="https://github.com/user-attachments/assets/7fe42598-3cc7-4cdc-a727-5bda783999a9" />

<img width="1917" height="981" alt="image" src="https://github.com/user-attachments/assets/b442c339-fb00-4637-bd80-f57bbd7291d6" />

<img width="1917" height="968" alt="image" src="https://github.com/user-attachments/assets/30486011-2c9b-4708-aab7-963b3474209d" />

## Architecture

```text
React/Vite Frontend
        |
        | HTTP / JWT
        v
Django REST API
        |
        | Internal API
        v
FastAPI AI Service
        |
        v
AI, Search, Media, and Embedding Providers
```

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS | User interface and API integration |
| Backend | Django, Django REST Framework, JWT | Authentication, persistence, authorization, and AI-service proxy |
| AI Service | FastAPI, Pydantic, HTTPX | Routing, orchestration, RAG, agents, and provider execution |
| Data | PostgreSQL or SQLite | Application data and document metadata |
| Cache and Jobs | Redis, Celery | Caching, background tasks, and scheduled work |

## Project Structure

```text
Nexora_AI/
├── frontend/       # React and TypeScript web application
├── backend/        # Django REST API and application services
├── ai-service/     # FastAPI orchestration and provider integrations
└── report.md       # Detailed project implementation report
```

## Prerequisites

- Python 3.10 or newer
- Node.js 18 or newer
- npm
- Redis for optional caching and Celery features
- PostgreSQL for a production database

## Local Development

### 1. Clone the Repository

```bash
git clone https://github.com/Shivam-123-yadav/Nexora_AI.git
cd Nexora_AI
```

### 2. Start the AI Service

```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Create `ai-service/.env` and add the provider credentials you intend to use:

```dotenv
ENV=development
DEBUG=true
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:8000
INTERNAL_API_KEY=replace-with-a-secure-key
DEFAULT_LLM_PROVIDER=gemini
DEFAULT_LLM_MODEL=gemini-2.0-flash

OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
STABILITY_API_KEY=
REPLICATE_API_KEY=
FAL_API_KEY=
RUNWAY_API_KEY=
TAVILY_API_KEY=
```

Start the service:

```bash
uvicorn app.main:app --reload --port 8001
```

The health endpoint will be available at `http://localhost:8001/health`.

### 3. Start the Django Backend

Open a new terminal:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env`:

```dotenv
SECRET_KEY=replace-with-a-secure-secret
DEBUG=true
ALLOWED_HOSTS=localhost,127.0.0.1
FRONTEND_ORIGIN=http://localhost:5173

AI_SERVICE_BASE_URL=http://localhost:8001
AI_SERVICE_API_KEY=replace-with-a-secure-key

# Optional PostgreSQL configuration
DB_NAME=nexora_ai
DB_USER=nexora
DB_PASSWORD=nexora
DB_HOST=localhost
DB_PORT=5432
```

Development settings use SQLite unless the PostgreSQL override is enabled. Initialize and start Django:

```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The API and Django admin will be available at:

- API: `http://localhost:8000/api/`
- Admin: `http://localhost:8000/admin/`

### 4. Start the Frontend

Open a third terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:5173`.

To explicitly configure the backend URL, create `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api
```

## Optional Celery Workers

Document processing and workflow tasks can be processed with Celery:

```bash
cd backend
celery -A config worker -l info
celery -A config beat -l info
```

Redis must be running and `CELERY_BROKER_URL` and `CELERY_RESULT_BACKEND` must be configured.

## Verification

Build the frontend:

```bash
cd frontend
npm run build
```

Compile the AI service:

```bash
cd ai-service
python -m compileall app
```

Run Django checks and tests:

```bash
cd backend
python manage.py check
python manage.py test
pytest
```

## Current Status

The repository contains a functional frontend foundation, a structured Django application, and a modular FastAPI AI orchestration layer.

Current areas include:

- React pages and application shell
- Django authentication and core product data models
- FastAPI provider, router, orchestrator, agent, RAG, and service modules
- Frontend, backend, and AI-service integration interfaces

End-to-end production readiness still depends on environment configuration, live provider credentials, database setup, and integration testing across all services.

## API Documentation

With `DEBUG=true`, the FastAPI service exposes interactive API documentation at:

- Swagger UI: `http://localhost:8001/docs`
- OpenAPI schema: `http://localhost:8001/openapi.json`
- Health check: `http://localhost:8001/health`
